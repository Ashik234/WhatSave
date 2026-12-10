// "/chat/:id/info" — details about one chat, "Who are you?", delete.
// Presented as a modal (see app/_layout.js).
//
// "Who are you?" matters because an Android export names the person who
// exported it like everyone else. Picking yourself saves chats.my_name; the
// chat screen re-reads it on focus and moves your messages to the right.
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getColor } from '@whatsave/core';
import { deleteChat, getChat, getSenderStats, setMyName } from '../../../src/db/chats.js';
import { countBookmarks } from '../../../src/db/bookmarks.js';
import { countMedia } from '../../../src/db/media.js';
import { listLinkMessages } from '../../../src/db/links.js';
import { extractLinks } from '../../../src/chat/links.js';
import { nativeFs } from '../../../src/import/nativeFs.js';
import { isMine } from '../../../src/chat/isMine.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';

const DATE_ORDER = { DMY: 'Day / Month / Year', MDY: 'Month / Day / Year', YMD: 'Year / Month / Day' };

const formatDate = (ts) =>
  ts ? new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

export default function ChatInfo() {
  const { id } = useLocalSearchParams();
  const chatId = Number(id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary } = useTheme();
  const [chat, setChat] = useState(null);
  const [senders, setSenders] = useState([]);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [linkCount, setLinkCount] = useState(0);

  const load = useCallback(async () => {
    const [c, stats, marks, media, linkRows] = await Promise.all([
      getChat(db, chatId), getSenderStats(db, chatId), countBookmarks(db, chatId), countMedia(db, chatId),
      listLinkMessages(db, chatId),
    ]);
    setChat(c);
    setSenders(stats);
    setBookmarkCount(marks);
    setMediaTotal(media.photos + media.videos + media.docs);
    // Count links, not link messages, so the number matches the Links list
    // (one message can hold several URLs). Same extraction as that screen.
    setLinkCount(extractLinks(linkRows).length);
  }, [db, chatId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const choose = async (name) => {
    await setMyName(db, chatId, name);
    setChat((c) => ({ ...c, myName: name }));
  };

  const confirmDelete = () => {
    Alert.alert('Delete chat?', `"${chat.name}" and its media will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const dir = await deleteChat(db, chatId);
          if (dir) await nativeFs.remove(dir);
          // Close the modal and the chat behind it: back to the list.
          router.dismissAll();
        },
      },
    ]);
  };

  if (!chat) return <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]} />;

  const row = (label, value) => (
    <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );

  // A row that opens another screen of this chat (WhatsApp's "Media, links
  // and docs" / "Starred messages" entries live in the same place).
  const hubRow = (icon, label, path, count = null) => (
    <Pressable key={path} onPress={() => router.push(`/chat/${chatId}/${path}`)}
      android_ripple={{ color: colors.border }}
      style={[styles.choice, { borderBottomColor: colors.border }]} accessibilityRole="button">
      <Ionicons name={icon} size={22} color={colors.textSecondary} />
      <Text style={[styles.choiceName, { color: colors.textPrimary }]}>{label}</Text>
      {count != null && (
        <Text style={[styles.choiceCount, { color: colors.textSecondary }]}>{count.toLocaleString()}</Text>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );

  // The sender currently treated as "me" ("You" counts on iPhone exports).
  const selected = senders.find((s) => isMine(s.sender, chat.myName))?.sender ?? null;

  return (
    <ScrollView style={{ backgroundColor: colors.bgSidebar }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Chat info' }} />

      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: getColor(chat.name || '?') }]}>
          <Text style={styles.initial}>{(chat.name || '?').charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={[styles.name, { color: colors.textPrimary }]}>{chat.name}</Text>
      </View>

      <Text style={[styles.section, { color: primary }]}>Details</Text>
      {row('Messages', chat.messageCount.toLocaleString())}
      {row('Media files', chat.mediaCount.toLocaleString())}
      {row('First message', formatDate(chat.firstTs))}
      {row('Last message', formatDate(chat.lastTs))}
      {row('Date format', DATE_ORDER[chat.dateOrder] ?? chat.dateOrder ?? '—')}
      {row('Imported', formatDate(chat.importedAt))}

      <Text style={[styles.section, { color: primary }]}>In this chat</Text>
      {hubRow('images-outline', 'Media, docs and voice notes', 'media', mediaTotal)}
      {hubRow('link-outline', 'Links', 'links', linkCount)}
      {hubRow('bookmark-outline', 'Bookmarked messages', 'bookmarks', bookmarkCount)}
      {hubRow('stats-chart-outline', 'Stats', 'stats')}

      <Text style={[styles.section, { color: primary }]}>Who are you?</Text>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Your messages appear on the right.
      </Text>
      {senders.map((s) => {
        const on = s.sender === selected;
        return (
          <Pressable key={s.sender} onPress={() => choose(s.sender)}
            android_ripple={{ color: colors.border }}
            style={[styles.choice, { borderBottomColor: colors.border }]}
            accessibilityRole="radio" accessibilityState={{ checked: on }}>
            <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22}
              color={on ? primary : colors.textSecondary} />
            <Text style={[styles.choiceName, { color: colors.textPrimary }]} numberOfLines={1}>{s.sender}</Text>
            <Text style={[styles.choiceCount, { color: colors.textSecondary }]}>
              {s.count.toLocaleString()}
            </Text>
          </Pressable>
        );
      })}
      <Pressable onPress={() => choose('')} android_ripple={{ color: colors.border }}
        style={[styles.choice, { borderBottomColor: colors.border }]}
        accessibilityRole="radio" accessibilityState={{ checked: selected === null }}>
        <Ionicons name={selected === null ? 'radio-button-on' : 'radio-button-off'} size={22}
          color={selected === null ? primary : colors.textSecondary} />
        <Text style={[styles.choiceName, { color: colors.textSecondary }]}>None of these</Text>
      </Pressable>

      <Pressable onPress={confirmDelete} style={styles.delete} accessibilityRole="button">
        <Ionicons name="trash-outline" size={20} color="#ef4444" />
        <Text style={styles.deleteText}>Delete chat</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 40 },
  header: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#fff', fontSize: 34, fontWeight: '600' },
  name: { fontSize: 22, fontWeight: '600', paddingHorizontal: 20, textAlign: 'center' },
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 6 },
  hint: { fontSize: 13, paddingHorizontal: 20, paddingBottom: 6 },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', gap: 12,
    paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: 15 },
  value: { fontSize: 15, flexShrink: 1, textAlign: 'right' },
  choice: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  choiceName: { flex: 1, fontSize: 16 },
  choiceCount: { fontSize: 13 },
  delete: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 18, marginTop: 24 },
  deleteText: { color: '#ef4444', fontSize: 16, fontWeight: '600' },
});
