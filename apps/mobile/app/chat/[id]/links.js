// "/chat/:id/links" — every link shared in this chat, grouped by month,
// newest first. Opened from Chat info.
// Tap = open the link; long-press = Copy link / Show in chat / Open.
//
// Web: LinksDrawer runs its own URL regex over the in-memory messages.
// Here the database picks the rows (has_link = 1) and core's tokenizer, the
// one the bubbles use, finds the URLs in them, so the list shows exactly
// what is tappable in the chat. See docs/mobile/notes/16-one-link-rule.md.
import { useCallback, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, SectionList, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { getColor } from '@whatsave/core';
import { listLinkMessages } from '../../../src/db/links.js';
import { extractLinks, groupByMonth } from '../../../src/chat/links.js';
import { formatDay } from '../../../src/search/filters.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import ActionSheet from '../../../src/components/ActionSheet.js';

// openURL rejects when no app can handle the link; nothing useful to show.
const openLink = (url) => Linking.openURL(url).catch(() => {});

export default function LinksScreen() {
  const { id } = useLocalSearchParams();
  const chatId = Number(id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, mode } = useTheme();
  const [links, setLinks] = useState(null); // null = loading
  const [selected, setSelected] = useState(null); // long-pressed link

  useFocusEffect(useCallback(() => {
    let alive = true;
    listLinkMessages(db, chatId).then((rows) => { if (alive) setLinks(extractLinks(rows)); });
    return () => { alive = false; };
  }, [db, chatId]));

  // Grouping is pure and cheap, but redo it only when the links change.
  const sections = useMemo(() => groupByMonth(links ?? []), [links]);

  // Same move as Bookmarks: pop back to the chat already in the stack with
  // new params; `jump` makes it scroll again for the same message (note 12).
  const showInChat = useCallback((link) => {
    router.dismissTo({
      pathname: '/chat/[id]',
      params: { id: String(chatId), seq: String(link.seq), jump: String(Date.now()) },
    });
  }, [router, chatId]);

  const copyLink = useCallback(async (url) => {
    await Clipboard.setStringAsync(url);
    // Android 13+ shows its own "Copied" confirmation.
    if (Platform.Version < 33) ToastAndroid.show('Copied', ToastAndroid.SHORT);
  }, []);

  const actions = useMemo(() => (selected ? [
    { label: 'Copy link', icon: 'copy-outline', onPress: () => copyLink(selected.url) },
    { label: 'Show in chat', icon: 'chatbubble-outline', onPress: () => showInChat(selected) },
    { label: 'Open', icon: 'open-outline', onPress: () => openLink(selected.url) },
  ] : []), [selected, copyLink, showInChat]);

  const linkColor = mode === 'dark' ? '#53bdeb' : '#027eb5';

  const renderItem = useCallback(({ item }) => (
    <Pressable onPress={() => openLink(item.url)} onLongPress={() => setSelected(item)}
      android_ripple={{ color: colors.border }}
      style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: colors.border }]}>
        <Ionicons name="link-outline" size={20} color={colors.textSecondary} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.domain, { color: colors.textPrimary }]} numberOfLines={1}>{item.domain}</Text>
        <Text style={[styles.url, { color: linkColor }]} numberOfLines={1}>{item.url}</Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
          <Text style={{ color: getColor(item.sender ?? '') }}>{item.sender}</Text>
          {item.ts ? ` · ${formatDay(item.ts)}` : ''}
        </Text>
      </View>
    </Pressable>
  ), [colors, linkColor]);

  const renderSectionHeader = useCallback(({ section }) => (
    <Text style={[styles.header, { color: colors.textSecondary, backgroundColor: colors.bgSidebar }]}>
      {section.title}
    </Text>
  ), [colors]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen options={{ title: 'Links' }} />
      {links && links.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="link-outline" size={56} color={colors.textSecondary} style={{ opacity: 0.4 }} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No links in this chat</Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          // One message can hold the same URL twice, so seq alone isn't unique.
          keyExtractor={(l, i) => `${l.seq}:${i}`}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled
        />
      )}
      <ActionSheet
        visible={selected != null}
        title={selected?.url ?? null}
        actions={actions}
        onClose={() => setSelected(null)}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, fontSize: 13, fontWeight: '600' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  domain: { fontSize: 15, fontWeight: '700' },
  url: { fontSize: 13 },
  meta: { fontSize: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  emptyText: { fontSize: 15, textAlign: 'center' },
});
