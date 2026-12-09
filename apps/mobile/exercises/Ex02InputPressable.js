// Exercise 2: TextInput + Pressable + useState
//
// Learn:
// - <TextInput> = <input>. Use onChangeText(text) — gives the string directly,
//   no e.target.value like on web.
// - Controlled input: value={state} + onChangeText={setState}, same as React web.
// - No onClick in RN. Touchable things use onPress. <Pressable> is the modern
//   building block (replaces TouchableOpacity / TouchableHighlight).
// - Pressable style can be a FUNCTION: style={({ pressed }) => [...]}
//   — that's how you do :active feedback (no CSS pseudo-classes in RN).
// - disabled prop blocks onPress; style it yourself, RN won't grey it out.
// - onSubmitEditing = Enter/Return key on the keyboard.
// - Keyboard.dismiss() closes the soft keyboard. Tap outside does NOT close it
//   by default (unlike web blur).
// - Rendering lists with .map() works but needs a key, same as web.
//   (Exercise 3 replaces this with FlatList — better for long chats.)

import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function Ex02InputPressable() {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([
    { id: '1', text: 'Hey! Type something below 👇', mine: false },
  ]);

  const canSend = draft.trim().length > 0;

  function send() {
    if (!canSend) return;
    setMessages((prev) => [
      ...prev,
      { id: String(Date.now()), text: draft.trim(), mine: true },
    ]);
    setDraft('');
  }

  function clearAll() {
    setMessages([]);
    Keyboard.dismiss();
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Exercise 2: Input + Press</Text>
      <Text style={styles.subtitle}>
        {messages.length} message{messages.length === 1 ? '' : 's'} · {draft.length} chars typed
      </Text>

      {/* Composer at the TOP on purpose: at the bottom the keyboard would
          cover it. Exercise 4 fixes that with KeyboardAvoidingView. */}
      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Type a message"
          placeholderTextColor="#8696a0"
          returnKeyType="send"
          onSubmitEditing={send}
          submitBehavior="submit"
        />
        <Pressable
          onPress={send}
          disabled={!canSend}
          style={({ pressed }) => [
            styles.sendButton,
            !canSend && styles.sendButtonDisabled,
            pressed && styles.sendButtonPressed,
          ]}
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>

      <View style={styles.list}>
        {messages.map((m) => (
          <View key={m.id} style={[styles.bubble, m.mine ? styles.bubbleMine : styles.bubbleTheirs]}>
            <Text style={styles.bubbleText}>{m.text}</Text>
          </View>
        ))}
      </View>

      <Pressable onPress={clearAll} hitSlop={12}>
        {({ pressed }) => (
          <Text style={[styles.clear, pressed && { opacity: 0.5 }]}>Clear chat</Text>
        )}
      </Pressable>

      <Text style={styles.footer}>
        Try: remove value={'{draft}'} and see what breaks when sending.
        Add a long-press (onLongPress) on a bubble that deletes it.
        Add a 0–200 char limit with maxLength.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0b141a',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    color: '#e9edef',
    fontSize: 22,
    fontWeight: '600',
  },
  subtitle: {
    color: '#8696a0',
    fontSize: 14,
    marginTop: 4,
    marginBottom: 20,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: '#202c33',
    color: '#e9edef',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: '#00a884',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  sendButtonDisabled: {
    backgroundColor: '#2a3942',
  },
  sendButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
  sendText: {
    color: '#fff',
    fontWeight: '600',
  },
  list: {
    flex: 1,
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
  clear: {
    color: '#f15c6d',
    textAlign: 'center',
    marginVertical: 12,
  },
  footer: {
    color: '#8696a0',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 30,
  },
});
