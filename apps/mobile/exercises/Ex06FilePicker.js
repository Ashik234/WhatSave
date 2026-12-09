// Exercise 6: Pick a file + read it (expo-document-picker + expo-file-system)
//
// Learn:
// - No <input type="file"> in RN. Use expo-document-picker:
//     const res = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
//     if (res.canceled) return;
//     const asset = res.assets[0];   // { uri, name, size, mimeType }
// - The picker gives a URI (file:///... or content://...), NOT the content.
//   copyToCacheDirectory: true (default) copies it into the app's cache so
//   we are allowed to read it.
// - Read it with expo-file-system (new object API, SDK 54+):
//     import { File } from 'expo-file-system';
//     const text = await new File(asset.uri).text();
//   (There's also textSync() — avoid for big files, it blocks the UI thread.)
// - Async work in a component: set loading state, try/catch, finally.
//   <ActivityIndicator> = spinner. Alert.alert(title, msg) = native dialog.
// - Platform.select({ ios: ..., android: ... }) for per-platform values.
//
// Get a real file: WhatsApp → open a chat → ⋮ → More → Export chat →
// "Without media" → save to Files / Drive. Then pick it here.
// No file handy? Press "Load sample".

import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

const SAMPLE = `12/05/2024, 09:14 - Messages and calls are end-to-end encrypted.
12/05/2024, 09:15 - Mom: Good morning beta
12/05/2024, 09:16 - Me: Morning! 🙂
12/05/2024, 09:16 - Mom: Did you eat breakfast?
12/05/2024, 09:20 - Me: Yes, poha
and tea
12/05/2024, 09:21 - Mom: <Media omitted>
12/05/2024, 09:22 - Mom: Call me when free`;

// Rough check: a new message line starts with a date like 12/05/2024, or [12/05/24,
// Lines that don't match are continuation lines of a multi-line message.
// (Exercise 7 swaps this for the real parser in @whatsave/core.)
const MESSAGE_START = /^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s/;

function formatBytes(n) {
  if (n == null) return 'unknown';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export default function Ex06FilePicker() {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null); // { name, size, mimeType, uri }
  const [text, setText] = useState('');

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        // WhatsApp exports .txt (without media) or .zip (with media).
        type: ['text/plain', 'application/zip'],
        copyToCacheDirectory: true,
      });
      if (res.canceled) return; // user backed out — not an error

      const asset = res.assets[0];
      if (asset.name.toLowerCase().endsWith('.zip')) {
        Alert.alert('Zip export', 'Zip (with media) comes in a later exercise. Export "Without media" for now.');
        return;
      }

      setLoading(true);
      const content = await new File(asset.uri).text();
      setFile({ name: asset.name, size: asset.size, mimeType: asset.mimeType, uri: asset.uri });
      setText(content);
    } catch (err) {
      Alert.alert('Could not read file', String(err?.message ?? err));
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setFile({ name: 'sample.txt', size: SAMPLE.length, mimeType: 'text/plain', uri: '(built-in)' });
    setText(SAMPLE);
  }

  function clear() {
    setFile(null);
    setText('');
  }

  const lines = text ? text.split(/\r?\n/) : [];
  const messageCount = lines.filter((l) => MESSAGE_START.test(l)).length;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <Text style={styles.title}>Exercise 6: Import a chat file</Text>
      <Text style={styles.subtitle}>expo-document-picker + expo-file-system</Text>

      <View style={styles.buttons}>
        <Pressable
          onPress={pickFile}
          disabled={loading}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>📄 Pick .txt export</Text>
        </Pressable>
        <Pressable onPress={loadSample} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>Load sample</Text>
        </Pressable>
        {file && (
          <Pressable onPress={clear} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {loading && <ActivityIndicator size="large" color="#00a884" style={{ marginTop: 30 }} />}

      {!loading && !file && (
        <Text style={styles.empty}>
          No file yet.{'\n\n'}WhatsApp → chat → ⋮ → More → Export chat → Without media → save to Files.
        </Text>
      )}

      {!loading && file && (
        <>
          <View style={styles.card}>
            <InfoRow label="Name" value={file.name} />
            <InfoRow label="Size" value={formatBytes(file.size)} />
            <InfoRow label="Type" value={file.mimeType ?? 'unknown'} />
            <InfoRow label="Lines" value={String(lines.length)} />
            <InfoRow label="Messages (rough)" value={String(messageCount)} />
            <InfoRow label="URI" value={file.uri} small />
          </View>

          <Text style={styles.previewLabel}>Raw preview (first 200 lines)</Text>
          <FlatList
            style={styles.preview}
            contentContainerStyle={{ padding: 10 }}
            data={lines.slice(0, 200)}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <Text style={[styles.line, !MESSAGE_START.test(item) && styles.lineContinuation]}>
                {item || ' '}
              </Text>
            )}
          />
        </>
      )}
    </SafeAreaView>
  );
}

function InfoRow({ label, value, small }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, small && styles.infoValueSmall]} numberOfLines={small ? 2 : 1}>
        {value}
      </Text>
    </View>
  );
}

// Try:
// - Change type to '*/*' and pick an image — what does .text() give you?
// - Log res to the console (console.log) and look at the full picker result in the terminal.
// - Use textSync() instead of text() on a big export — feel the freeze.
// - Add multiple: true and import several chats at once (res.assets is an array).

const mono = Platform.select({ ios: 'Menlo', android: 'monospace' });

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0b141a',
    paddingHorizontal: 16,
  },
  title: {
    color: '#e9edef',
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
  },
  subtitle: {
    color: '#8696a0',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  primary: {
    backgroundColor: '#00a884',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  primaryText: {
    color: '#fff',
    fontWeight: '600',
  },
  secondary: {
    backgroundColor: '#202c33',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  secondaryText: {
    color: '#e9edef',
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
  empty: {
    color: '#8696a0',
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#111b21',
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  infoLabel: {
    color: '#8696a0',
    width: 120,
    fontSize: 13,
  },
  infoValue: {
    color: '#e9edef',
    flex: 1,
    fontSize: 13,
  },
  infoValueSmall: {
    fontSize: 11,
    fontFamily: mono,
  },
  previewLabel: {
    color: '#8696a0',
    fontSize: 12,
    marginTop: 16,
    marginBottom: 6,
  },
  preview: {
    flex: 1,
    backgroundColor: '#111b21',
    borderRadius: 10,
    marginBottom: 8,
  },
  line: {
    color: '#e9edef',
    fontSize: 11,
    fontFamily: mono,
    paddingVertical: 1,
  },
  lineContinuation: {
    color: '#f0b232', // yellow = continuation of previous message
  },
});
