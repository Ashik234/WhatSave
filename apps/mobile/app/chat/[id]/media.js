// "/chat/:id/media" — the chat's photos, videos and documents.
// Opened from Chat info. Tabs: Photos · Videos · Docs.
//
// Web: MediaGalleryDrawer renders every image of the chat at once from the
// in-memory array (fine for a few, heavy for thousands). Here:
//   - rows come from SQLite 60 at a time (listMedia, keyset paging by seq);
//   - the grid is a FlatList with numColumns={3}: still a virtualized list,
//     so only the rows near the screen exist;
//   - tiles are small, cached thumbnails (expo-image downsamples to the
//     tile size), never full-size images in a grid.
// See docs/mobile/notes/15-grids-and-viewers.md.
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getChat } from '../../../src/db/chats.js';
import { countMedia, listMedia } from '../../../src/db/media.js';
import { formatDay } from '../../../src/search/filters.js';
import { splitMediaContent } from '../../../src/chat/mediaContent.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import { shareFile } from '../../../src/components/media/FileAttachment.js';
import { getVideoThumb } from '../../../src/components/media/videoThumbs.js';
import MediaViewer from '../../../src/components/media/MediaViewer.js';

const PAGE = 60;
const COLUMNS = 3;
const GAP = 2;
const TABS = [
  { key: 'photos', label: 'Photos' },
  { key: 'videos', label: 'Videos' },
  { key: 'docs', label: 'Docs' },
];

// A video tile: dark square with a play badge, then the still frame once
// videoThumbs has made it.
function VideoTile({ uri, size }) {
  const [thumb, setThumb] = useState(null);
  useEffect(() => {
    let alive = true;
    getVideoThumb(uri, Math.round(size * 2)).then((t) => { if (alive) setThumb(t); });
    return () => { alive = false; };
  }, [uri, size]);
  return (
    <View style={{ width: size, height: size, backgroundColor: '#111' }}>
      {thumb && <Image source={thumb} style={StyleSheet.absoluteFill} contentFit="cover" />}
      <View style={styles.playBadge}><Ionicons name="play" size={18} color="#fff" /></View>
    </View>
  );
}

export default function MediaScreen() {
  const { id } = useLocalSearchParams();
  const chatId = Number(id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary } = useTheme();
  const { width } = useWindowDimensions();

  const [chatDir, setChatDir] = useState(null);
  const [counts, setCounts] = useState({ photos: 0, videos: 0, docs: 0 });
  const [tab, setTab] = useState('photos');
  const [items, setItems] = useState(null); // null = loading this tab
  const [hasMore, setHasMore] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const busy = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    getChat(db, chatId).then((c) => setChatDir(c?.chatDir ?? null));
    countMedia(db, chatId).then(setCounts);
  }, [db, chatId]);

  // New tab: first page.
  useEffect(() => {
    let alive = true;
    setItems(null);
    listMedia(db, chatId, tab, { limit: PAGE }).then((rows) => {
      if (!alive) return;
      setItems(rows);
      setHasMore(rows.length === PAGE);
    });
    return () => { alive = false; };
  }, [db, chatId, tab]);

  const loadMore = useCallback(async () => {
    const current = itemsRef.current;
    if (busy.current || !hasMore || !current || current.length === 0) return;
    busy.current = true;
    try {
      const rows = await listMedia(db, chatId, tab, { beforeSeq: current.at(-1).seq, limit: PAGE });
      setItems((prev) => [...(prev ?? []), ...rows]);
      setHasMore(rows.length === PAGE);
    } finally {
      busy.current = false;
    }
  }, [db, chatId, tab, hasMore]);

  // Back to the chat under Chat info, at this message (as bookmarks do).
  const showInChat = useCallback((item) => {
    setViewerIndex(null);
    router.dismissTo({
      pathname: '/chat/[id]',
      params: { id: String(chatId), seq: String(item.seq), jump: String(Date.now()) },
    });
  }, [router, chatId]);

  const tile = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);

  const renderTile = useCallback(({ item, index }) => (
    <Pressable onPress={() => setViewerIndex(index)}
      style={{ width: tile, height: tile, marginRight: index % COLUMNS === COLUMNS - 1 ? 0 : GAP, marginBottom: GAP }}
      accessibilityLabel={item.mediaType === 'video' ? 'Open video' : 'Open photo'}>
      {item.mediaType === 'video' ? (
        <VideoTile uri={`${chatDir}/${item.mediaPath}`} size={tile} />
      ) : (
        <Image source={{ uri: `${chatDir}/${item.mediaPath}` }} recyclingKey={item.mediaPath}
          style={{ width: tile, height: tile, backgroundColor: colors.bgInput }} contentFit="cover" />
      )}
    </Pressable>
  ), [tile, chatDir, colors]);

  const renderDoc = useCallback(({ item }) => {
    const name = splitMediaContent(item.content).fileName ?? item.mediaPath;
    const isAudio = item.mediaType === 'audio';
    return (
      <Pressable onPress={() => shareFile(`${chatDir}/${item.mediaPath}`, item.mediaPath)}
        android_ripple={{ color: colors.border }}
        style={[styles.docRow, { borderBottomColor: colors.border }]}>
        <Ionicons name={isAudio ? 'mic' : 'document-text'} size={28} color={colors.textSecondary} />
        <View style={styles.docBody}>
          <Text style={[styles.docName, { color: colors.textPrimary }]} numberOfLines={1}>
            {isAudio ? 'Voice note' : name}
          </Text>
          <Text style={[styles.docMeta, { color: colors.textSecondary }]} numberOfLines={1}>
            {[item.sender, item.ts ? formatDay(item.ts) : null].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
      </Pressable>
    );
  }, [chatDir, colors]);

  const isGrid = tab !== 'docs';
  const empty = items && items.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen options={{ title: 'Media' }} />
      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={[styles.tab, on && { borderBottomColor: primary }]}>
              <Text style={[styles.tabText, { color: on ? primary : colors.textSecondary }]}>
                {t.label} {counts[t.key] > 0 ? counts[t.key] : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {empty ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          {tab === 'docs' ? 'No documents or voice notes' : `No ${tab} in this chat`}
        </Text>
      ) : (
        <FlatList
          // numColumns can't change on a mounted list: a new key per tab
          // makes React build a fresh list instead.
          key={isGrid ? 'grid' : 'docs'}
          data={chatDir ? items ?? [] : []}
          keyExtractor={(m) => String(m.seq)}
          renderItem={isGrid ? renderTile : renderDoc}
          numColumns={isGrid ? COLUMNS : 1}
          // Every row of tiles has the same height, so FlatList can place
          // row N without measuring the rows before it. With numColumns, the
          // index here is the ROW index (FlatList packs 3 items per row).
          getItemLayout={isGrid
            ? (_d, row) => ({ length: tile + GAP, offset: (tile + GAP) * row, index: row })
            : undefined}
          onEndReached={loadMore}
          onEndReachedThreshold={1}
        />
      )}

      {viewerIndex != null && items && isGrid && (
        <MediaViewer
          items={items}
          startIndex={viewerIndex}
          chatDir={chatDir}
          onClose={() => setViewerIndex(null)}
          onShowInChat={showInChat}
          onEndReached={loadMore}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 14, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 48, fontSize: 15 },
  playBadge: {
    position: 'absolute', right: 6, bottom: 6, width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#0008', alignItems: 'center', justifyContent: 'center',
  },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  docBody: { flex: 1, gap: 2 },
  docName: { fontSize: 15 },
  docMeta: { fontSize: 12 },
});
