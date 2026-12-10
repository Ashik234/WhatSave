// "/search" — search every chat; "/search?chatId=5" — search one chat.
//
// Each keystroke restarts a 250 ms timer (debounce), so SQLite is asked once
// the user pauses, not for every letter. A request counter drops answers
// that arrive after a newer query was sent (they'd show stale results).
//
// Phase 2 adds filters (FilterPanel + removable chips). The filters object
// goes straight into buildSearchQuery, which also decides whether there is
// anything to search: one rule, shared by this screen and the tests.
//
// With nothing typed and no filters, the screen shows "Recent" (queries of
// results you opened, kept in kv-store, src/search/history.js) and "Saved"
// (the star button's named searches for this scope, a table,
// src/db/savedSearches.js). Note 17 explains why one is kv and one a table.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, ToastAndroid, View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getColor } from '@whatsave/core';
import { buildSearchQuery, searchMessages } from '../src/db/search.js';
import { getChat, getSenderStats, getTsRange } from '../src/db/chats.js';
import { EMPTY_FILTERS, filterChips, formatDay, hasFilters } from '../src/search/filters.js';
import { useTheme } from '../src/theme/ThemeProvider.js';
import MessageText, { withAlpha } from '../src/components/MessageText.js';
import FilterPanel from '../src/components/FilterPanel.js';
import ActionSheet from '../src/components/ActionSheet.js';
import NamePrompt from '../src/components/NamePrompt.js';
import { deleteSavedSearch, listSavedSearches, saveSearch } from '../src/db/savedSearches.js';
import { clearHistory, loadHistory, recordSearch } from '../src/search/history.js';

const DEBOUNCE_MS = 250;

export default function SearchScreen() {
  const params = useLocalSearchParams();
  const chatId = params.chatId ? Number(params.chatId) : null;
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary, mode } = useTheme();

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [panelOpen, setPanelOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [searchedKey, setSearchedKey] = useState(null); // the query+filters the results belong to
  const [searched, setSearched] = useState(''); // the text part, for highlighting
  const [chatName, setChatName] = useState('');
  const [senders, setSenders] = useState(null); // in-chat search only
  const [range, setRange] = useState({ minTs: null, maxTs: null }); // date picker limits
  const requestId = useRef(0);
  const [history, setHistory] = useState([]); // recent queries, newest first
  const [saved, setSaved] = useState([]); // saved searches for this scope
  const [naming, setNaming] = useState(false); // the "Save search" prompt is open
  const [selectedSaved, setSelectedSaved] = useState(null); // long-pressed saved search

  useEffect(() => { loadHistory().then(setHistory); }, []);
  const loadSaved = useCallback(() => listSavedSearches(db, chatId).then(setSaved), [db, chatId]);
  useEffect(() => { loadSaved(); }, [loadSaved]);

  useEffect(() => {
    if (chatId != null) {
      getChat(db, chatId).then((c) => {
        setChatName(c?.name ?? '');
        setRange({ minTs: c?.firstTs ?? null, maxTs: c?.lastTs ?? null });
      });
      // System messages have no sender; they can't be picked.
      getSenderStats(db, chatId).then((s) => setSenders(s.map((x) => x.sender).filter(Boolean)));
    } else {
      getTsRange(db).then(setRange);
    }
  }, [db, chatId]);

  const trimmed = query.trim();
  const active = hasFilters(filters);
  // Same rule the database layer uses: null = nothing to search yet.
  const runnable = useMemo(
    () => buildSearchQuery(trimmed, { chatId, filters }) != null,
    [trimmed, chatId, filters]
  );
  const key = JSON.stringify([trimmed, filters]);

  useEffect(() => {
    if (!runnable) { requestId.current += 1; setResults([]); setSearchedKey(null); return; }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      const rows = await searchMessages(db, trimmed, { chatId, filters });
      if (id === requestId.current) { // still the latest query?
        setResults(rows);
        setSearched(trimmed);
        setSearchedKey(key);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer); // typed again before 250 ms: cancel
  }, [db, trimmed, chatId, filters, runnable, key]);

  const open = useCallback((r) => {
    const p = { id: String(r.chatId), seq: String(r.seq) };
    if (searched) p.q = searched; // filter-only results have no text to highlight
    // Like web, a query counts as "searched" once a result is opened, not
    // on every pause while typing (that would fill Recent with "go", "goa").
    if (searched) recordSearch(searched).then(setHistory).catch(() => {});
    router.push({ pathname: '/chat/[id]', params: p });
  }, [router, searched]);

  // A saved search brings back both halves: the text and the filters.
  const restore = (s) => { setQuery(s.query); setFilters(s.filters); };

  const chips = filterChips(filters);
  // Suggested name: the text, or the filters when there is no text.
  const suggestedName = trimmed || chips.map((c) => c.label).join(', ');

  const save = async (name) => {
    setNaming(false);
    await saveSearch(db, { chatId, name, query: trimmed, filters });
    await loadSaved();
    ToastAndroid.show('Search saved', ToastAndroid.SHORT);
  };

  const removeSaved = async (s) => {
    await deleteSavedSearch(db, s.id);
    await loadSaved();
  };

  const wipeHistory = async () => {
    await clearHistory();
    setHistory([]);
  };

  const openPanel = () => { Keyboard.dismiss(); setPanelOpen(true); };
  const removeChip = (k) => setFilters((f) => ({ ...f, [k]: EMPTY_FILTERS[k] }));

  const linkColor = mode === 'dark' ? '#53bdeb' : '#027eb5';
  const highlightColor = withAlpha(primary, 0.35);

  const renderItem = useCallback(({ item }) => (
    <Pressable onPress={() => open(item)} android_ripple={{ color: colors.border }}
      style={[styles.result, { borderBottomColor: colors.border }]}>
      <View style={styles.meta}>
        {chatId == null && (
          <Text style={[styles.chat, { color: colors.textPrimary }]} numberOfLines={1}>{item.chatName}</Text>
        )}
        <Text style={[styles.sender, { color: getColor(item.sender ?? '') }]} numberOfLines={1}>{item.sender}</Text>
        <Text style={[styles.when, { color: colors.textSecondary }]}>
          {item.ts ? formatDay(item.ts) : ''} {item.timeLabel}
        </Text>
      </View>
      <MessageText
        text={item.content}
        query={searched}
        style={[styles.content, { color: colors.textSecondary }]}
        linkColor={linkColor}
        highlightColor={highlightColor}
        numberOfLines={3}
      />
    </Pressable>
  ), [chatId, colors, searched, open, linkColor, highlightColor]);

  // Nothing typed and no filters: show Recent and Saved instead of a hint.
  const home = trimmed === '' && !active;

  let message = null;
  if (home) {
    // no message: Recent and Saved are shown instead
  } else if (!runnable) {
    // Filters alone are always runnable, so this is "no filters and too
    // little text" (or 1-2 letters typed on top of filters).
    message = 'Type at least 3 letters (2 inside a chat), or use the filters';
  } else if (searchedKey === key && results.length === 0) {
    message = active ? 'No messages match these filters' : 'No messages found';
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen options={{ title: chatId != null ? `Search in ${chatName}` : 'Search' }} />
      <View style={styles.topRow}>
        <View style={[styles.inputRow, { backgroundColor: colors.bgInput }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            autoFocus
            placeholder="Search messages"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query !== '' && (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear">
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
        {runnable && (
          <Pressable onPress={() => { Keyboard.dismiss(); setNaming(true); }} hitSlop={8}
            accessibilityLabel="Save this search" style={styles.filterButton}>
            <Ionicons name="star-outline" size={22} color={colors.textSecondary} />
          </Pressable>
        )}
        <Pressable onPress={openPanel} hitSlop={8} accessibilityLabel="Filters"
          style={[styles.filterButton, active && { backgroundColor: withAlpha(primary, 0.15) }]}>
          <Ionicons name="options-outline" size={22} color={active ? primary : colors.textSecondary} />
        </Pressable>
      </View>

      {chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.chipsBar} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {chips.map((c) => (
            <Pressable key={c.key} onPress={() => removeChip(c.key)} accessibilityLabel={`Remove filter ${c.label}`}
              style={[styles.chip, { backgroundColor: withAlpha(primary, 0.15) }]}>
              <Text style={[styles.chipText, { color: primary }]} numberOfLines={1}>{c.label}</Text>
              <Ionicons name="close" size={14} color={primary} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {home ? (
        <ScrollView keyboardShouldPersistTaps="handled">
          {history.length > 0 && (
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: primary }]}>Recent</Text>
              <Pressable onPress={wipeHistory} hitSlop={10} accessibilityLabel="Clear recent searches">
                <Text style={[styles.sectionAction, { color: primary }]}>Clear</Text>
              </Pressable>
            </View>
          )}
          {history.map((q) => (
            <Pressable key={q} onPress={() => setQuery(q)} android_ripple={{ color: colors.border }}
              style={styles.homeRow}>
              <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.homeText, { color: colors.textPrimary }]} numberOfLines={1}>{q}</Text>
            </Pressable>
          ))}
          {saved.length > 0 && (
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: primary }]}>Saved</Text>
            </View>
          )}
          {saved.map((sv) => {
            const parts = [sv.query ? `"${sv.query}"` : null, ...filterChips(sv.filters).map((c) => c.label)];
            return (
              <Pressable key={sv.id} onPress={() => restore(sv)} onLongPress={() => setSelectedSaved(sv)}
                android_ripple={{ color: colors.border }} style={styles.homeRow}>
                <Ionicons name="star" size={20} color={primary} />
                <View style={styles.homeBody}>
                  <Text style={[styles.homeText, { color: colors.textPrimary }]} numberOfLines={1}>{sv.name}</Text>
                  <Text style={[styles.homeDetail, { color: colors.textSecondary }]} numberOfLines={1}>
                    {parts.filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
          {history.length === 0 && saved.length === 0 && (
            <Text style={[styles.message, { color: colors.textSecondary }]}>
              Type at least 3 letters (2 inside a chat), or use the filters
            </Text>
          )}
        </ScrollView>
      ) : message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(r) => String(r.id)}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled" // a tap on a result works with the keyboard open
          ListFooterComponent={results.length >= 200
            ? <Text style={[styles.message, { color: colors.textSecondary }]}>Showing the newest 200 matches</Text>
            : null}
        />
      )}

      <FilterPanel
        visible={panelOpen}
        onClose={() => setPanelOpen(false)}
        filters={filters}
        onChange={setFilters}
        senders={chatId != null ? senders : null}
        minTs={range.minTs}
        maxTs={range.maxTs}
        colors={colors}
        primary={primary}
      />
      <NamePrompt
        visible={naming}
        title="Save search"
        initialValue={suggestedName}
        onCancel={() => setNaming(false)}
        onSubmit={save}
        colors={colors}
        primary={primary}
      />
      <ActionSheet
        visible={selectedSaved != null}
        title={selectedSaved?.name ?? null}
        actions={selectedSaved ? [
          { label: 'Delete saved search', icon: 'trash-outline', destructive: true, onPress: () => removeSaved(selectedSaved) },
        ] : []}
        onClose={() => setSelectedSaved(null)}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', margin: 12, gap: 8 },
  inputRow: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, borderRadius: 24,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  filterButton: { padding: 8, borderRadius: 20 },
  chipsBar: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, maxWidth: 220 },
  chipText: { fontSize: 13, fontWeight: '500', flexShrink: 1 },
  message: { textAlign: 'center', fontSize: 14, marginTop: 40, paddingHorizontal: 32 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  sectionTitle: { fontSize: 13, fontWeight: '600', flex: 1 },
  sectionAction: { fontSize: 13, fontWeight: '600' },
  homeRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 48, paddingVertical: 8 },
  homeBody: { flex: 1 },
  homeText: { fontSize: 15, flexShrink: 1 },
  homeDetail: { fontSize: 12, marginTop: 2 },
  result: { paddingHorizontal: 16, paddingVertical: 12, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chat: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  sender: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  when: { fontSize: 12, marginLeft: 'auto' },
  content: { fontSize: 14, lineHeight: 19 },
});
