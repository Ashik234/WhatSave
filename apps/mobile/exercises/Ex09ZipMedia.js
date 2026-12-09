// Exercise 9: Zip exports with media — unzip, save to disk, show images
//
// Learn:
// - WhatsApp "Export chat → Include media" gives a .zip: one _chat.txt + photos,
//   videos, voice notes, docs. Lines reference them like
//   "IMG-20240512-WA0001.jpg (file attached)".
// - Web keeps media as Blob URLs in memory (URL.createObjectURL). RN has no
//   Blob URLs for this — media must be WRITTEN TO DISK and shown by file:// URI.
// - Steps here:
//     bytes = await new File(zipUri).bytes()              read zip as Uint8Array
//     zip   = await JSZip.loadAsync(bytes)                 same JSZip as the web app
//     data  = await zip.file(name).async('uint8array')     one entry
//     dir   = new Directory(Paths.document, 'ex9-media', id); dir.create({...})
//     out   = new File(dir, 'IMG-1.jpg'); out.create(); await out.write(data)
//     -> out.uri is a file:// path you can give to <Image source={{ uri }} />
// - Paths.document = permanent app storage (kept until uninstall / you delete).
//   Paths.cache    = OS may wipe it when space is low. Use for temp files.
// - mediaFiles { [filename]: { url, type, filename } } is exactly what
//   core's parseChatText(text, me, name, mediaFiles) expects -> it links
//   messages to media for us.
// - expo-image <Image>: fast, cached image component. contentFit = CSS object-fit.
// - <Modal>: full-screen overlay. onRequestClose = Android back button.
// - Limitation: JSZip loads the WHOLE zip into JS memory. Fine for a few
//   hundred MB at most. Real app with huge exports -> native unzip library
//   (needs a development build, not Expo Go).

import { memo, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import JSZip from 'jszip';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { getColor, parseChatText, THEME_SCHEMES } from '@whatsave/core';

const C = THEME_SCHEMES.whatsapp.dark;
const PRIMARY = THEME_SCHEMES.whatsapp.primary;
const MEDIA_ROOT = 'ex9-media';
const MAX_ZIP_BYTES = 300 * 1024 * 1024; // JSZip holds it all in memory

// 48x32 green checkerboard PNG for the sample zip.
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAAAR0lEQVR4nO3OMQ0AMAwDwfALhcIpmMAsgXisPPgljy/5qk7vm7vvdw8IEKA8kOtY9YAAAcoDuY5VDwgQoDyQ61j1gAABSgM9HRd5TBit+F0AAAAASUVORK5CYII=';

const TYPE_BY_EXT = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic', 'heif'],
  video: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v', '3gp'],
  audio: ['mp3', 'm4a', 'wav', 'aac', 'ogg', 'opus', 'flac'],
};

function mediaTypeOf(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  for (const [type, exts] of Object.entries(TYPE_BY_EXT)) if (exts.includes(ext)) return type;
  return 'file';
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

// ---------- the import pipeline (plain async function, no React) ----------

async function importZip(zipUri, zipName, onProgress) {
  onProgress(5, 'Reading zip…');
  const bytes = await new File(zipUri).bytes();
  if (bytes.length > MAX_ZIP_BYTES) {
    throw new Error(`Zip is ${formatBytes(bytes.length)} — too big for in-memory unzip.`);
  }

  onProgress(15, 'Opening zip…');
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).filter(
    (n) => !zip.files[n].dir && !n.startsWith('__MACOSX') && !n.split('/').pop().startsWith('.')
  );

  const txtName = names.find((n) => /_chat\.txt$|chat.*\.txt$/i.test(n)) ?? names.find((n) => n.toLowerCase().endsWith('.txt'));
  if (!txtName) throw new Error('No .txt chat file inside this zip.');
  const text = await zip.file(txtName).async('string');

  // One folder per import: Documents/ex9-media/<timestamp>/
  const dir = new Directory(Paths.document, MEDIA_ROOT, String(Date.now()));
  dir.create({ intermediates: true, idempotent: true });

  const mediaNames = names.filter((n) => n !== txtName);
  const mediaFiles = {};
  let bytesWritten = 0;

  for (let i = 0; i < mediaNames.length; i++) {
    const entryName = mediaNames[i];
    const basename = entryName.split('/').pop();
    onProgress(20 + Math.round((i / Math.max(mediaNames.length, 1)) * 70), `Saving media ${i + 1}/${mediaNames.length}…`);

    const data = await zip.file(entryName).async('uint8array');
    const out = new File(dir, basename);
    out.create({ overwrite: true });
    await out.write(data);
    bytesWritten += data.length;

    mediaFiles[basename] = { url: out.uri, type: mediaTypeOf(basename), filename: basename, size: data.length };
  }

  onProgress(95, 'Parsing messages…');
  const parsed = parseChatText(text, '', zipName, mediaFiles);
  onProgress(100, 'Done');

  return { parsed, mediaCount: mediaNames.length, bytesWritten, dirUri: dir.uri };
}

// Builds a tiny WhatsApp-style zip in the cache folder (JSZip can WRITE zips too).
async function buildSampleZip() {
  const zip = new JSZip();
  zip.file(
    '_chat.txt',
    `01/06/2025, 18:00 - Alex: Look at this pattern
01/06/2025, 18:00 - Alex: IMG-20250601-WA0001.png (file attached)
01/06/2025, 18:01 - Me: Nice, a checkerboard!
01/06/2025, 18:02 - Alex: PTT-20250601-WA0002.opus (file attached)
01/06/2025, 18:03 - Me: Can't play voice notes yet 😅
01/06/2025, 18:04 - Alex: menu.pdf (file attached)`
  );
  zip.file('IMG-20250601-WA0001.png', SAMPLE_PNG_BASE64, { base64: true });
  zip.file('PTT-20250601-WA0002.opus', 'not really audio');
  zip.file('menu.pdf', 'not really a pdf');

  const bytes = await zip.generateAsync({ type: 'uint8array' });
  const out = new File(Paths.cache, 'WhatsApp Chat with Alex.zip');
  out.create({ overwrite: true });
  await out.write(bytes);
  return out;
}

function countSavedFiles() {
  const root = new Directory(Paths.document, MEDIA_ROOT);
  if (!root.exists) return { files: 0, bytes: 0 };
  let files = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const entry of d.list()) {
      if (entry instanceof Directory) walk(entry);
      else {
        files += 1;
        bytes += entry.size ?? 0;
      }
    }
  };
  walk(root);
  return { files, bytes };
}

// ---------- screen ----------

export default function Ex09ZipMedia() {
  const [progress, setProgress] = useState(null); // { pct, label } while importing
  const [result, setResult] = useState(null);
  const [myName, setMyName] = useState('Me');
  const [viewer, setViewer] = useState(null); // image uri shown full-screen
  const [disk, setDisk] = useState(() => countSavedFiles());

  async function run(zipUri, zipName) {
    try {
      setResult(null);
      const r = await importZip(zipUri, zipName, (pct, label) => setProgress({ pct, label }));
      setResult(r);
    } catch (err) {
      Alert.alert('Import failed', String(err?.message ?? err));
    } finally {
      setProgress(null);
      setDisk(countSavedFiles());
    }
  }

  async function pickZip() {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'application/x-zip-compressed'] });
    if (res.canceled) return;
    const asset = res.assets[0];
    await run(asset.uri, asset.name);
  }

  async function sample() {
    const zipFile = await buildSampleZip();
    await run(zipFile.uri, zipFile.name);
  }

  function clearMedia() {
    const root = new Directory(Paths.document, MEDIA_ROOT);
    if (root.exists) root.delete();
    setResult(null);
    setDisk(countSavedFiles());
  }

  // Re-run "who am I" on the already-parsed messages (cheap, no re-unzip).
  const messages = useMemo(() => {
    if (!result) return [];
    return [...result.parsed.messages]
      .map((m) => (m.type === 'msg' ? { ...m, isMe: m.sender === myName } : m))
      .reverse();
  }, [result, myName]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <Text style={styles.title}>{result ? result.parsed.chatName : 'Exercise 9: Zip + media'}</Text>
      <Text style={styles.meta}>
        {result
          ? `${result.parsed.stats.total} messages · ${result.mediaCount} media files · ${formatBytes(result.bytesWritten)} written`
          : 'Export chat → Include media → pick the .zip'}
      </Text>
      <Text style={styles.meta}>
        On disk (Documents/{MEDIA_ROOT}): {disk.files} files · {formatBytes(disk.bytes)}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Btn label="📦 Pick .zip" onPress={pickZip} filled disabled={!!progress} />
        <Btn label="Sample zip" onPress={sample} disabled={!!progress} />
        <Btn label="🗑 Clear media" onPress={clearMedia} disabled={!!progress} />
      </ScrollView>

      {progress && (
        <View style={styles.progressBox}>
          <Text style={styles.meta}>{progress.label}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress.pct}%` }]} />
          </View>
        </View>
      )}

      {result && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Text style={styles.meta}>I am:</Text>
          {Object.keys(result.parsed.stats.senders).map((name) => (
            <Btn key={name} label={name} onPress={() => setMyName(name)} filled={name === myName} small />
          ))}
        </ScrollView>
      )}

      <FlatList
        data={messages}
        inverted
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <Row item={item} onOpenImage={setViewer} />}
      />

      {/* Full-screen image viewer */}
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)}>
          {viewer && <Image source={{ uri: viewer }} style={styles.viewerImage} contentFit="contain" />}
          <Text style={styles.viewerHint}>Tap anywhere to close</Text>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const Row = memo(function Row({ item, onOpenImage }) {
  if (item.type === 'date') {
    return (
      <View style={styles.datePill}>
        <Text style={styles.meta}>{item.content}</Text>
      </View>
    );
  }

  const media = item.mediaFile; // set by parseChatText when the filename matched mediaFiles

  return (
    <View style={[styles.bubble, item.isMe ? styles.bubbleMine : styles.bubbleTheirs]}>
      {!item.isMe && <Text style={[styles.sender, { color: getColor(item.sender) }]}>{item.sender}</Text>}

      {media?.type === 'image' ? (
        <Pressable onPress={() => onOpenImage(media.url)}>
          <Image source={{ uri: media.url }} style={styles.thumb} contentFit="cover" transition={150} />
        </Pressable>
      ) : media ? (
        <View style={styles.attachment}>
          <Text style={styles.attachmentIcon}>{media.type === 'audio' ? '🎤' : media.type === 'video' ? '🎬' : '📎'}</Text>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.content} numberOfLines={1}>
              {media.filename}
            </Text>
            <Text style={styles.meta}>
              {media.type} · {formatBytes(media.size ?? 0)}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={styles.content}>{item.content}</Text>
      )}

      <Text style={styles.time}>{item.time}</Text>
    </View>
  );
});

function Btn({ label, onPress, filled, small, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: filled ? PRIMARY : C.msgIn },
        (pressed || disabled) && { opacity: 0.5 },
      ]}
    >
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

// Try:
// - console.log(result.dirUri) and open a media file uri in the Image directly.
// - Import the same zip twice, watch "On disk" grow. Why? (one folder per import)
//   Make re-imports reuse the folder instead (hint: name the folder after the zip).
// - Combine with Exercise 8: add a media_dir column to the chats table so the
//   chat + its media survive restarts together; delete the folder on chat delete.
// - Videos: npx expo install expo-video, then render <VideoView> for media.type === 'video'.

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.bgMain,
    paddingHorizontal: 14,
  },
  title: {
    color: C.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
  },
  meta: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  chips: {
    gap: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  btnSmall: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  btnText: {
    color: C.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  progressBox: {
    marginVertical: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: C.msgIn,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: PRIMARY,
  },
  list: {
    paddingVertical: 10,
    gap: 4,
  },
  datePill: {
    alignSelf: 'center',
    backgroundColor: C.systemMsg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginVertical: 8,
  },
  bubble: {
    maxWidth: '80%',
    padding: 6,
    paddingBottom: 4,
    borderRadius: 8,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: C.msgOut,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: C.msgIn,
  },
  sender: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
    marginHorizontal: 4,
  },
  content: {
    color: C.textPrimary,
    fontSize: 15,
    marginHorizontal: 4,
  },
  thumb: {
    width: 220,
    height: 160,
    borderRadius: 6,
    backgroundColor: '#000',
  },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 6,
    padding: 8,
  },
  attachmentIcon: {
    fontSize: 22,
  },
  time: {
    color: C.textSecondary,
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 2,
    marginHorizontal: 4,
  },
  viewer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerImage: {
    width: '100%',
    height: '80%',
  },
  viewerHint: {
    color: '#aaa',
    fontSize: 12,
    marginTop: 12,
  },
});
