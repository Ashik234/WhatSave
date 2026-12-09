// Exercise 10: Polish — system theme, swipe-to-reply gesture, animations, haptics
//
// Learn:
// - useColorScheme(): 'light' | 'dark' from the phone's setting. Updates live
//   when the user flips dark mode. Needs "userInterfaceStyle": "automatic" in app.json.
// - TWO THREADS: your React code runs on the JS thread. Smooth 60/120fps
//   animation must run on the UI thread, or it stutters whenever JS is busy.
//   Reanimated + Gesture Handler run your code there as "worklets".
//     const x = useSharedValue(0);                     value living on the UI thread
//     const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
//     <Animated.View style={style} />
//     x.value = withSpring(0);                         animate back
// - Gesture Handler v3 (hooks API):
//     const pan = usePanGesture({ onUpdate: (e) => { 'worklet'; ... }, onDeactivate: ... });
//     <GestureDetector gesture={pan}>...</GestureDetector>
//   activeOffsetX / failOffsetY decide horizontal swipe vs vertical list scroll.
// - 'worklet' directive marks a function to run on the UI thread.
//   From there, calling normal JS (setState, haptics) needs
//   scheduleOnRN(fn, ...args) from react-native-worklets.
// - Layout animations: <Animated.View entering={FadeIn}> animates mount.
//   itemLayoutAnimation on Animated.FlatList animates rows moving.
// - useReducedMotion(): respect the OS "reduce motion" accessibility setting.
// - expo-haptics: small vibration feedback (Haptics.impactAsync / selectionAsync).
//
// Swipe a bubble RIGHT to reply. Flip your phone's dark mode while this is open.

import { memo, useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  interpolate,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { THEME_SCHEMES } from '@whatsave/core';

const SCHEME = THEME_SCHEMES.whatsapp;
const REPLY_THRESHOLD = 60; // px of swipe that triggers a reply
const MAX_SWIPE = 90;

const SEED = [
  { id: 's1', text: 'Swipe any bubble to the right →', mine: false },
  { id: 's2', text: 'You will feel a little buzz at the threshold', mine: false },
  { id: 's3', text: 'Then let go to reply to it', mine: true },
  { id: 's4', text: 'Try flipping dark mode in your phone settings too', mine: false },
].reverse(); // newest first for the inverted list

export default function Ex10Polish() {
  const system = useColorScheme(); // 'light' | 'dark' (null on some platforms)
  const [override, setOverride] = useState('system'); // 'system' | 'light' | 'dark'
  const mode = override === 'system' ? (system ?? 'dark') : override;
  const c = SCHEME[mode];

  const reduceMotion = useReducedMotion();
  const [messages, setMessages] = useState(SEED);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  const onReply = useCallback((msg) => setReplyTo(msg), []);

  function cycleTheme() {
    Haptics.selectionAsync();
    setOverride((o) => (o === 'system' ? 'light' : o === 'light' ? 'dark' : 'system'));
  }

  function send() {
    const text = draft.trim();
    if (!text) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMessages((prev) => [
      { id: String(Date.now()), text, mine: true, replyTo: replyTo ? { text: replyTo.text, mine: replyTo.mine } : null },
      ...prev,
    ]);
    setDraft('');
    setReplyTo(null);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bgMain }]} edges={['top', 'bottom']}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />

      <View style={[styles.header, { backgroundColor: c.bgSidebar, borderBottomColor: c.border }]}>
        <View style={styles.flex}>
          <Text style={[styles.title, { color: c.textPrimary }]}>Exercise 10: Polish</Text>
          <Text style={[styles.meta, { color: c.textSecondary }]}>
            phone: {system ?? 'unknown'} · showing: {mode}
            {reduceMotion ? ' · reduced motion' : ''}
          </Text>
        </View>
        <Pressable onPress={cycleTheme} style={[styles.themeBtn, { backgroundColor: c.bgInput }]}>
          <Text style={{ color: c.textPrimary, fontWeight: '600', fontSize: 12 }}>
            {override === 'system' ? '⚙️ System' : override === 'light' ? '☀️ Light' : '🌙 Dark'}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Animated.FlatList
          style={styles.flex}
          data={messages}
          inverted
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          itemLayoutAnimation={reduceMotion ? undefined : LinearTransition.springify()}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <SwipeToReply item={item} colors={c} onReply={onReply} animateIn={!reduceMotion} />
          )}
        />

        {replyTo && (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(150)}
            style={[styles.replyBar, { backgroundColor: c.bgSidebar, borderLeftColor: SCHEME.primary }]}
          >
            <View style={styles.flex}>
              <Text style={{ color: SCHEME.primary, fontWeight: '600', fontSize: 12 }}>
                Replying to {replyTo.mine ? 'yourself' : 'them'}
              </Text>
              <Text style={{ color: c.textSecondary }} numberOfLines={1}>
                {replyTo.text}
              </Text>
            </View>
            <Pressable onPress={() => setReplyTo(null)} hitSlop={10}>
              <Text style={{ color: c.textSecondary, fontSize: 18 }}>✕</Text>
            </Pressable>
          </Animated.View>
        )}

        <View style={[styles.composer, { backgroundColor: c.bgSidebar }]}>
          <TextInput
            style={[styles.input, { backgroundColor: c.bgInput, color: c.textPrimary }]}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={c.textSecondary}
            multiline
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim()}
            style={({ pressed }) => [
              styles.send,
              { backgroundColor: SCHEME.primary, opacity: !draft.trim() ? 0.4 : pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.sendText}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------- swipeable bubble ----------

const SwipeToReply = memo(function SwipeToReply({ item, colors, onReply, animateIn }) {
  const translateX = useSharedValue(0);
  const passed = useSharedValue(false); // crossed threshold during this swipe?

  const buzz = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

  const pan = usePanGesture({
    activeOffsetX: [-20, 20], // horizontal movement needed to start
    failOffsetY: [-12, 12], // vertical movement first = let the list scroll
    onUpdate: (e) => {
      'worklet';
      // Only allow swiping right, with resistance past MAX_SWIPE.
      translateX.value = Math.min(Math.max(e.translationX, 0), MAX_SWIPE);
      if (!passed.value && translateX.value > REPLY_THRESHOLD) {
        passed.value = true;
        scheduleOnRN(buzz); // haptics is JS-side -> hop back to the JS thread
      } else if (passed.value && translateX.value < REPLY_THRESHOLD) {
        passed.value = false;
      }
    },
    onDeactivate: () => {
      'worklet';
      if (passed.value) scheduleOnRN(onReply, item);
      passed.value = false;
      translateX.value = withSpring(0, { damping: 18, stiffness: 220 });
    },
  });

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, REPLY_THRESHOLD], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(translateX.value, [0, REPLY_THRESHOLD, MAX_SWIPE], [0.5, 1, 1.2], 'clamp') }],
  }));

  return (
    <Animated.View entering={animateIn ? FadeIn.duration(250) : undefined} style={styles.rowWrap}>
      <Animated.View style={[styles.replyIcon, { backgroundColor: colors.bgInput }, iconStyle]}>
        <Text style={{ color: colors.textPrimary }}>↩</Text>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            styles.bubble,
            item.mine
              ? { alignSelf: 'flex-end', backgroundColor: colors.msgOut }
              : { alignSelf: 'flex-start', backgroundColor: colors.msgIn },
            bubbleStyle,
          ]}
        >
          {item.replyTo && (
            <View style={[styles.quote, { borderLeftColor: SCHEME.primary }]}>
              <Text style={{ color: SCHEME.primary, fontSize: 12, fontWeight: '600' }}>
                {item.replyTo.mine ? 'You' : 'Them'}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }} numberOfLines={2}>
                {item.replyTo.text}
              </Text>
            </View>
          )}
          <Text style={[styles.content, { color: colors.textPrimary }]}>{item.text}</Text>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
});

// Try:
// - Remove 'worklet' from onUpdate — what error do you get, and why?
// - Swap withSpring for withTiming(0, { duration: 300 }) and feel the difference.
// - Allow swiping LEFT too (mine messages only) for "info".
// - Long-press a bubble (useLongPressGesture) to show a reaction picker.
// - Turn on "Remove animations" in Android accessibility settings -> useReducedMotion kicks in.

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
    marginTop: 2,
  },
  themeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  list: {
    padding: 10,
    gap: 4,
  },
  rowWrap: {
    justifyContent: 'center',
  },
  replyIcon: {
    position: 'absolute',
    left: 4,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  quote: {
    borderLeftWidth: 3,
    paddingLeft: 8,
    paddingVertical: 2,
    marginBottom: 4,
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 4,
  },
  content: {
    fontSize: 15,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 10,
    marginBottom: 4,
    padding: 8,
    borderLeftWidth: 4,
    borderRadius: 8,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: {
    color: '#fff',
    fontSize: 18,
  },
});
