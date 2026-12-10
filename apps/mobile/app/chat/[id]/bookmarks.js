// "/chat/:id/bookmarks" — this chat's bookmarked messages, newest first.
// Opened from Chat info. Tap = back to the chat at that message;
// long-press = remove.
//
// Web: BookmarksDrawer filters the in-memory message array by a global list
// of ids. Here it's one query on the bookmarks table, joined to messages on
// (chat_id, seq). See docs/mobile/notes/13-long-press-and-bookmarks.md.
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getColor } from '@whatsave/core';
import { listBookmarks, removeBookmark } from '../../../src/db/bookmarks.js';
import { formatDay } from '../../../src/search/filters.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import MessageText from '../../../src/components/MessageText.js';
import ActionSheet from '../../../src/components/ActionSheet.js';

export default function BookmarksScreen() {
  const { id } = useLocalSearchParams();
  const chatId = Number(id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, mode } = useTheme();
  const [items, setItems] = useState(null); // null = loading
  const [selected, setSelected] = useState(null); // long-pressed bookmark

  useFocusEffect(useCallback(() => {
    let alive = true;
    listBookmarks(db, chatId).then((rows) => { if (alive) setItems(rows); });
    return () => { alive = false; };
  }, [db, chatId]));

  // Back to the chat screen that's already in the stack (under Chat info),
  // with new params: dismissTo pops screens until it reaches that route
  // instead of pushing a second copy of the chat. `jump` makes it scroll even
  // when the same message is opened twice (see note 12).
  const open = useCallback((b) => {
    router.dismissTo({
      pathname: '/chat/[id]',
      params: { id: String(chatId), seq: String(b.seq), jump: String(Date.now()) },
    });
  }, [router, chatId]);

  const remove = useCallback(async (b) => {
    await removeBookmark(db, chatId, b.seq);
    setItems((prev) => prev.filter((x) => x.seq !== b.seq));
  }, [db, chatId]);

  const linkColor = mode === 'dark' ? '#53bdeb' : '#027eb5';

  const renderItem = useCallback(({ item }) => (
    <Pressable onPress={() => open(item)} onLongPress={() => setSelected(item)}
      android_ripple={{ color: colors.border }}
      style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.meta}>
        <Text style={[styles.sender, { color: getColor(item.sender ?? '') }]} numberOfLines={1}>{item.sender}</Text>
        <Text style={[styles.when, { color: colors.textSecondary }]}>
          {item.ts ? formatDay(item.ts) : ''} {item.timeLabel}
        </Text>
      </View>
      <MessageText
        text={item.content}
        style={[styles.content, { color: colors.textSecondary }]}
        linkColor={linkColor}
        numberOfLines={3}
      />
    </Pressable>
  ), [colors, linkColor, open]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen options={{ title: 'Bookmarked messages' }} />
      {items && items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bookmark-outline" size={56} color={colors.textSecondary} style={{ opacity: 0.4 }} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Long-press a message to bookmark it
          </Text>
        </View>
      ) : (
        <FlatList data={items ?? []} keyExtractor={(b) => String(b.seq)} renderItem={renderItem} />
      )}
      <ActionSheet
        visible={selected != null}
        actions={selected ? [{ label: 'Remove bookmark', icon: 'trash-outline', destructive: true, onPress: () => remove(selected) }] : []}
        onClose={() => setSelected(null)}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  row: { paddingHorizontal: 16, paddingVertical: 12, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sender: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  when: { fontSize: 12, marginLeft: 'auto' },
  content: { fontSize: 14, lineHeight: 19 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  emptyText: { fontSize: 15, textAlign: 'center' },
});
