// Exercise 7: Reuse @whatsave/core — real parser + shared theme
//
// Learn:
// - Monorepo payoff: the SAME parsing code powers web and mobile.
//     import { parseChatText, THEME_SCHEMES, getColor } from '@whatsave/core';
// - Shared code must be platform-neutral. core's old parseChat(file) uses
//   FileReader / Blob / URL.createObjectURL — browser-only, crashes in RN.
//   So core now also exports parseChatText(text, myName, filename): pure
//   string in -> data out. Each app does its own file reading (Exercise 6),
//   then hands the text to the shared parser.
// - Shared STYLE data needs translating: core's bubbleStyles use CSS strings
//   like '0.5rem'. RN wants numbers (dp). See remToDp() below.
// - Parsed data shape: messages = [{ type: 'date', content } | { type: 'msg',
//   sender, content, time, isMe, ... }], stats = { total, media, senders }.
// - useMemo: re-run expensive work (parsing, reversing) only when inputs change.
// - React.memo on the row: rows don't re-render unless their props change.
//
// Flow: pick file / sample -> parseChatText -> tap your name -> chat renders.

import { memo, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { bubbleStyles, getBubbleStyle, getColor, parseChatText, THEME_SCHEMES } from '@whatsave/core';

const SAMPLE_NAME = 'WhatsApp Chat with Family.txt';
const SAMPLE = `12/05/2024, 09:14 - Messages and calls are end-to-end encrypted.
12/05/2024, 09:15 - Mom: Good morning everyone ☀️
12/05/2024, 09:16 - Me: Morning!
12/05/2024, 09:16 - Dad: Who is coming for lunch on Sunday?
12/05/2024, 09:20 - Me: Me, and I'll bring dessert
maybe gulab jamun
12/05/2024, 09:21 - Mom: <Media omitted>
12/05/2024, 09:22 - Sara: Count me in 🙋‍♀️
13/05/2024, 18:02 - Dad: Reminder: lunch at 1pm
13/05/2024, 18:05 - Mom: Check this https://example.com/recipe
13/05/2024, 18:06 - Me: 👍`;

// '0.5rem' -> 8, '0' -> 0. 1rem = 16px on web; RN uses dp, close enough.
function remToDp(value) {
  if (typeof value === 'number') return value;
  const n = parseFloat(value);
  if (Number.isNaN(n)) return 0;
  return value.endsWith('rem') ? n * 16 : n;
}

function toRNStyle(cssStyle) {
  const out = {};
  for (const [key, value] of Object.entries(cssStyle)) out[key] = remToDp(value);
  return out;
}

const SCHEME_KEYS = Object.keys(THEME_SCHEMES);
const BUBBLE_KEYS = Object.keys(bubbleStyles);

export default function Ex07CoreParser() {
  const [raw, setRaw] = useState(null); // { text, name }
  const [myName, setMyName] = useState('');
  const [schemeKey, setSchemeKey] = useState('whatsapp');
  const [mode, setMode] = useState('dark');
  const [bubbleKey, setBubbleKey] = useState('default');

  const scheme = THEME_SCHEMES[schemeKey];
  const colors = scheme[mode];

  // Parse once per file / name change — NOT on every render.
  const parsed = useMemo(
    () => (raw ? parseChatText(raw.text, myName, raw.name) : null),
    [raw, myName]
  );

  // Inverted list wants newest first.
  const reversed = useMemo(() => (parsed ? [...parsed.messages].reverse() : []), [parsed]);

  const isGroup = parsed ? Object.keys(parsed.stats.senders).length > 2 : false;

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
      if (res.canceled) return;
      const asset = res.assets[0];
      const text = await new File(asset.uri).text();
      setMyName('');
      setRaw({ text, name: asset.name });
    } catch (err) {
      Alert.alert('Could not read file', String(err?.message ?? err));
    }
  }

  function cycle(keys, current, set) {
    set(keys[(keys.indexOf(current) + 1) % keys.length]);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.bgMain }]} edges={['top', 'bottom']}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.bgHeader, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {parsed ? parsed.chatName : 'Exercise 7: @whatsave/core'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {parsed
            ? `${parsed.stats.total} messages · ${parsed.stats.media} media · ${Object.keys(parsed.stats.senders).length} people`
            : 'Shared parser + theme from the web app'}
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="📄 Pick .txt" onPress={pickFile} colors={colors} primary={scheme.primary} filled />
          <Chip
            label="Sample"
            onPress={() => {
              setMyName('Me');
              setRaw({ text: SAMPLE, name: SAMPLE_NAME });
            }}
            colors={colors}
          />
          <Chip label={`Theme: ${scheme.name}`} onPress={() => cycle(SCHEME_KEYS, schemeKey, setSchemeKey)} colors={colors} />
          <Chip label={mode === 'dark' ? '🌙 Dark' : '☀️ Light'} onPress={() => setMode(mode === 'dark' ? 'light' : 'dark')} colors={colors} />
          <Chip label={`Bubble: ${bubbleStyles[bubbleKey].name}`} onPress={() => cycle(BUBBLE_KEYS, bubbleKey, setBubbleKey)} colors={colors} />
        </ScrollView>

        {/* Who am I? Tap a sender so their bubbles go on the right. */}
        {parsed && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Text style={[styles.meLabel, { color: colors.textSecondary }]}>I am:</Text>
            {Object.entries(parsed.stats.senders).map(([name, count]) => (
              <Chip
                key={name}
                label={`${name} (${count})`}
                onPress={() => setMyName(name)}
                colors={colors}
                primary={scheme.primary}
                filled={name === myName}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {!parsed ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          Pick a WhatsApp .txt export or press Sample.
        </Text>
      ) : (
        <FlatList
          data={reversed}
          inverted
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          initialNumToRender={20}
          renderItem={({ item }) => (
            <MessageRow item={item} colors={colors} bubbleKey={bubbleKey} showSender={isGroup} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const MessageRow = memo(function MessageRow({ item, colors, bubbleKey, showSender }) {
  if (item.type === 'date') {
    return (
      <View style={[styles.datePill, { backgroundColor: colors.systemMsg }]}>
        <Text style={[styles.dateText, { color: colors.textSecondary }]}>{item.content}</Text>
      </View>
    );
  }

  const shape = toRNStyle(getBubbleStyle(bubbleKey, item.isMe));

  return (
    <View
      style={[
        styles.bubble,
        shape,
        item.isMe
          ? { alignSelf: 'flex-end', backgroundColor: colors.msgOut }
          : { alignSelf: 'flex-start', backgroundColor: colors.msgIn },
      ]}
    >
      {showSender && !item.isMe && (
        <Text style={[styles.sender, { color: getColor(item.sender) }]}>{item.sender}</Text>
      )}
      <Text style={[styles.content, { color: colors.textPrimary }]}>{item.content}</Text>
      <Text style={[styles.time, { color: colors.textSecondary }]}>{item.time}</Text>
    </View>
  );
});

function Chip({ label, onPress, colors, primary, filled }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: filled ? primary : colors.bgInput },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.chipText, { color: filled ? '#fff' : colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

// Try:
// - console.log(parsed.messages.slice(0, 5)) — read the exact shape the parser returns.
// - Import a real export; find a line the parser gets wrong (system messages?).
// - Make links tappable: item.links has the URLs -> Linking.openURL(url).
// - Bold *text* like the web does (core's formatMessageContent returns HTML —
//   why can't RN use that directly? Write a tiny RN version with nested <Text>).

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  chips: {
    gap: 6,
    paddingVertical: 6,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  meLabel: {
    fontSize: 12,
    marginRight: 2,
  },
  empty: {
    textAlign: 'center',
    marginTop: 60,
  },
  list: {
    padding: 10,
    gap: 4,
  },
  datePill: {
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginVertical: 8,
  },
  dateText: {
    fontSize: 12,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 4,
  },
  sender: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  content: {
    fontSize: 15,
  },
  time: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
});
