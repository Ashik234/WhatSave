// "/search" — search every chat; "/search?chatId=5" — search one chat.
//
// Each keystroke restarts a 250 ms timer (debounce), so SQLite is asked once
// the user pauses, not for every letter. A request counter drops answers
// that arrive after a newer query was sent (they'd show stale results).
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getColor } from '@whatsave/core';
import { searchMessages } from '../src/db/search.js';
import { getChat } from '../src/db/chats.js';
import { useTheme } from '../src/theme/ThemeProvider.js';
import MessageText, { withAlpha } from '../src/components/MessageText.js';

const DEBOUNCE_MS = 250;

const formatDay = (ts) =>
  ts ? new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export default function SearchScreen() {
  const params = useLocalSearchParams();
  const chatId = params.chatId ? Number(params.chatId) : null;
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary, mode } = useTheme();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(''); // the query the results belong to
  const [chatName, setChatName] = useState('');
  const requestId = useRef(0);

  useEffect(() => {
    if (chatId != null) getChat(db, chatId).then((c) => setChatName(c?.name ?? ''));
  }, [db, chatId]);

  const trimmed = query.trim();
  const minLength = chatId != null ? 2 : 3;
  const tooShort = [...trimmed].length < minLength;

  useEffect(() => {
    if (tooShort) { setResults([]); setSearched(''); return; }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      const rows = await searchMessages(db, trimmed, { chatId });
      if (id === requestId.current) { // still the latest query?
        setResults(rows);
        setSearched(trimmed);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer); // typed again before 250 ms: cancel
  }, [db, trimmed, chatId, tooShort]);

  const open = useCallback((r) => {
    router.push({ pathname: '/chat/[id]', params: { id: String(r.chatId), seq: String(r.seq), q: searched } });
  }, [router, searched]);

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
          {formatDay(item.ts)} {item.timeLabel}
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

  let message = null;
  if (tooShort) message = 'Type at least 3 letters (2 inside a chat)';
  else if (searched === trimmed && results.length === 0) message = 'No messages found';

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen options={{ title: chatId != null ? `Search in ${chatName}` : 'Search' }} />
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
      {message ? (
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    margin: 12, paddingHorizontal: 14, borderRadius: 24,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  message: { textAlign: 'center', fontSize: 14, marginTop: 40, paddingHorizontal: 32 },
  result: { paddingHorizontal: 16, paddingVertical: 12, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chat: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  sender: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  when: { fontSize: 12, marginLeft: 'auto' },
  content: { fontSize: 14, lineHeight: 19 },
});
