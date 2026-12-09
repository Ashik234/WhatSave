// Exercise 4: Safe area + StatusBar + Keyboard
//
// Learn:
// - Phones have a notch / camera hole on top and a gesture bar at the bottom.
//   Expo apps are edge-to-edge: your UI draws UNDER them. Until now we faked it
//   with paddingTop: 60. Real fix = safe area insets.
// - react-native-safe-area-context:
//     <SafeAreaProvider> once at the root (see App.js)
//     <SafeAreaView edges={['top', 'bottom']}> = View with inset padding
//     useSafeAreaInsets() = { top, bottom, left, right } numbers, for custom use
//   Use THIS SafeAreaView, not the one exported by 'react-native'.
// - expo-status-bar: <StatusBar style="light" /> = white icons for a dark UI.
//   style: 'auto' | 'light' | 'dark' | 'inverted'. hidden hides it.
// - The keyboard does NOT push your UI up by itself (edge-to-edge Android, and
//   iOS always). An input at the bottom gets covered.
//   Fix: wrap screen in <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>.
//   Expo docs: set behavior on BOTH platforms; "padding" works best.
// - FlatList inverted: row 0 at the BOTTOM. Chat apps keep newest-first data
//   and invert, so the list starts scrolled to the latest message.
// - keyboardShouldPersistTaps="handled": tapping Send while keyboard is open
//   fires onPress instead of only closing the keyboard.
// - keyboardDismissMode="on-drag": scroll the list to close the keyboard.
//
// Turn "Avoid keyboard" OFF, tap the input, and watch the composer vanish.

import { useEffect, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

const seed = Array.from({ length: 25 }, (_, i) => ({
  id: String(i),
  text: `Earlier message ${i + 1}`,
  mine: i % 3 === 0,
})).reverse(); // newest first, because the list is inverted

export default function Ex04SafeAreaKeyboard() {
  const insets = useSafeAreaInsets();
  const [avoidKeyboard, setAvoidKeyboard] = useState(true);
  const [statusHidden, setStatusHidden] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(seed);

  // Keyboard events: know when it opens/closes.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function send() {
    const text = draft.trim();
    if (!text) return;
    // Newest goes FIRST in the array — inverted list shows it at the bottom.
    setMessages((prev) => [{ id: String(Date.now()), text, mine: true }, ...prev]);
    setDraft('');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" hidden={statusHidden} animated />

      <KeyboardAvoidingView style={styles.flex} behavior="padding" enabled={avoidKeyboard}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Exercise 4: Safe area + Keyboard</Text>
          <Text style={styles.subtitle}>
            insets → top {Math.round(insets.top)} · bottom {Math.round(insets.bottom)} · keyboard{' '}
            {keyboardOpen ? 'open' : 'closed'}
          </Text>
          <View style={styles.toggles}>
            <Toggle label="Avoid keyboard" on={avoidKeyboard} onPress={() => setAvoidKeyboard((v) => !v)} />
            <Toggle label="Hide status bar" on={statusHidden} onPress={() => setStatusHidden((v) => !v)} />
          </View>
        </View>

        {/* Messages */}
        <FlatList
          style={styles.flex}
          contentContainerStyle={styles.listContent}
          data={messages}
          inverted
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.mine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.text}</Text>
            </View>
          )}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />

        {/* Composer pinned to the bottom — the thing the keyboard tries to hide */}
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor="#8696a0"
            multiline
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim()}
            style={({ pressed }) => [
              styles.sendButton,
              !draft.trim() && styles.sendButtonDisabled,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.sendText}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Toggle({ label, on, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.toggle, on && styles.toggleOn]}>
      <Text style={styles.toggleText}>
        {on ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

// Try:
// - Change edges to ['bottom'] only: header slides under the status bar / notch.
// - Remove SafeAreaView, use a View with paddingTop: insets.top instead.
// - Change behavior to "height", then remove it entirely, and compare.
// - Remove keyboardShouldPersistTaps and tap Send with keyboard open.
// - Remove inverted (and the .reverse()) — where does the list start now?

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0b141a',
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomColor: '#202c33',
    borderBottomWidth: 1,
  },
  title: {
    color: '#e9edef',
    fontSize: 20,
    fontWeight: '600',
  },
  subtitle: {
    color: '#8696a0',
    fontSize: 13,
    marginTop: 4,
  },
  toggles: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  toggle: {
    backgroundColor: '#202c33',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleOn: {
    backgroundColor: '#005c4b',
  },
  toggleText: {
    color: '#e9edef',
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    padding: 12,
    gap: 6,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: '#005c4b',
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: '#202c33',
  },
  bubbleText: {
    color: '#e9edef',
    fontSize: 15,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#111b21',
  },
  input: {
    flex: 1,
    maxHeight: 120,
    backgroundColor: '#202c33',
    color: '#e9edef',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#2a3942',
  },
  sendText: {
    color: '#fff',
    fontSize: 18,
  },
});
