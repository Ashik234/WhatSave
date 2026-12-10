// "/chat/:id" — one chat, WhatsApp style.
// Optional params: ?seq=<n> opens at that message (from search) and tints it
// for 2 s; ?q=<text> highlights matches.
// Jump to date (calendar button) reuses the same path: it sets ?seq to the
// day's date row, ?at=top so the date pill lands at the top of the screen,
// and ?jump=<nonce> so picking the same day twice still scrolls again.
//
// The list is an INVERTED FlatList: it's drawn bottom-up, so it opens at the
// newest message without scrolling, and "load more" at its end means older
// messages, exactly like a messaging app. See note 08.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, ToastAndroid, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { getChat, getSenderStats } from '../../../src/db/chats.js';
import { findSeqForDay } from '../../../src/db/jump.js';
import { bookmarkedSeqs, toggleBookmark } from '../../../src/db/bookmarks.js';
import ActionSheet from '../../../src/components/ActionSheet.js';
import { dayStart } from '../../../src/search/filters.js';
import { useMessagePages } from '../../../src/chat/useMessagePages.js';
import { shouldScrollToFocus } from '../../../src/chat/focusScroll.js';
import { isMine } from '../../../src/chat/isMine.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import MessageBubble from '../../../src/components/MessageBubble.js';
import DatePill from '../../../src/components/DatePill.js';
import { withAlpha } from '../../../src/components/MessageText.js';
import { createVisibilityStore, VisibilityContext } from '../../../src/chat/visibility.js';

const TINT_MS = 2000;
const VIEWABILITY = { itemVisiblePercentThreshold: 20 };

// "3 May", or "3 May 2023" when it isn't the same year as `other`.
const shortDay = (ts, other) => {
  const d = new Date(ts);
  const sameYear = other != null && new Date(other).getFullYear() === d.getFullYear();
  return d.toLocaleDateString([], sameYear
    ? { day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' });
};

// In an inverted FlatList, scrollToIndex's viewPosition is measured in the
// flipped list: 0 puts the row at the BOTTOM of the screen and 1 at the TOP
// (the opposite of a normal list). 0.5 is the middle either way.
// (Plan: confirm 'top' = 1 on the device.)
const VIEW_POSITION = { center: 0.5, top: 1 };

export default function ChatScreen() {
  const params = useLocalSearchParams();
  const chatId = Number(params.id);
  const focusSeq = params.seq != null && params.seq !== '' ? Number(params.seq) : null;
  const query = typeof params.q === 'string' ? params.q : '';
  const at = params.at === 'top' ? 'top' : 'center';
  const jumpKey = typeof params.jump === 'string' ? params.jump : '';

  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary, mode, bubbleShape, fontScale } = useTheme();

  const [chat, setChat] = useState(null);
  const [isGroup, setIsGroup] = useState(false);
  const [tintSeq, setTintSeq] = useState(null);

  // Bookmarked seqs of this chat, as a Set. Bubbles get a boolean
  // (bookmarks.has(seq)), never the Set itself, so memo() still works.
  const [bookmarks, setBookmarks] = useState(() => new Set());
  const [sheetMessage, setSheetMessage] = useState(null); // long-pressed message

  // Chat details can change on another screen (e.g. "which one is me" in
  // chat info, or a bookmark removed in the bookmarks list), so re-read them
  // whenever this screen is focused.
  useFocusEffect(useCallback(() => {
    let alive = true;
    Promise.all([getChat(db, chatId), getSenderStats(db, chatId), bookmarkedSeqs(db, chatId)])
      .then(([c, stats, marks]) => {
        if (!alive) return;
        setChat(c);
        setIsGroup(stats.length > 2);
        setBookmarks(marks);
      });
    return () => { alive = false; };
  }, [db, chatId]));

  // Created ONCE (no dependencies) and passed to every bubble: a new function
  // each render would be a changed prop for every bubble and defeat memo().
  const onLongPress = useCallback((message) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheetMessage(message);
  }, []);

  const toggleMark = useCallback(async (seq) => {
    const on = await toggleBookmark(db, chatId, seq);
    // A NEW Set (copy), so React sees a change. Only the bubble whose
    // bookmarks.has(seq) flipped gets a different prop and re-renders.
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (on) next.add(seq); else next.delete(seq);
      return next;
    });
  }, [db, chatId]);

  const copyText = useCallback(async (text) => {
    await Clipboard.setStringAsync(text);
    // Android 13+ (API 33) shows its own "Copied" confirmation; avoid a
    // second one on top of it.
    if (Platform.Version < 33) ToastAndroid.show('Copied', ToastAndroid.SHORT);
  }, []);

  const sheetActions = useMemo(() => {
    if (!sheetMessage) return [];
    const marked = bookmarks.has(sheetMessage.seq);
    const actions = [{
      label: marked ? 'Remove bookmark' : 'Bookmark',
      icon: marked ? 'bookmark' : 'bookmark-outline',
      onPress: () => toggleMark(sheetMessage.seq),
    }];
    if (sheetMessage.content) {
      actions.push({ label: 'Copy text', icon: 'copy-outline', onPress: () => copyText(sheetMessage.content) });
    }
    return actions;
  }, [sheetMessage, bookmarks, toggleMark, copyText]);

  const { items, loadOlder, loadNewer, hasNewer, loading, focusIndex, focusPosition, loaded } =
    useMessagePages({ db, chatId, focusSeq, focusPosition: at });

  // Stable style objects, so memo()'d bubbles don't re-render for nothing.
  const shapes = useMemo(() => ({ me: bubbleShape(true), other: bubbleShape(false) }), [bubbleShape]);
  const linkColor = mode === 'dark' ? '#53bdeb' : '#027eb5';
  const highlightColor = withAlpha(primary, 0.35);
  const myName = chat?.myName ?? '';
  const chatDir = chat?.chatDir ?? null;

  // Which rows are on screen, for video players (see src/chat/visibility.js).
  // FlatList requires onViewableItemsChanged to never change, hence useRef.
  const [visibility] = useState(createVisibilityStore);
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    visibility.setVisible(viewableItems.map((v) => v.item.id));
  }).current;

  // Opened at a search hit, or jumped to a date: scroll there once the page
  // is in. Remembers WHICH target it last scrolled to (seq + jump nonce), so
  // each new jump scrolls once, and re-renders don't scroll again.
  const listRef = useRef(null);
  const lastScrolled = useRef(null);
  const retries = useRef(0);
  const viewPosition = VIEW_POSITION[focusPosition] ?? 0.5;
  const viewPositionRef = useRef(viewPosition);
  viewPositionRef.current = viewPosition;
  useEffect(() => {
    const target = `${focusSeq}|${jumpKey}`;
    // Waits until the loaded window is the one for this seq (see focusScroll.js).
    if (!shouldScrollToFocus({
      loading, loaded, focusSeq, focusPosition: at, focusIndex, target, lastTarget: lastScrolled.current,
    })) return;
    lastScrolled.current = target;
    retries.current = 0;
    requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({ index: focusIndex, viewPosition, animated: false });
    });
    setTintSeq(focusSeq); // only message rows show a tint; a date row target shows none
    const t = setTimeout(() => setTintSeq(null), TINT_MS);
    return () => clearTimeout(t);
  }, [loading, loaded, at, focusIndex, focusSeq, jumpKey, viewPosition]);

  // FlatList only knows the size of rows it has drawn. If the target isn't
  // drawn yet, jump to an estimate first, then try again (at most 5 times).
  const onScrollToIndexFailed = useCallback(({ index, averageItemLength }) => {
    listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
    if (retries.current++ < 5) {
      setTimeout(() => {
        listRef.current?.scrollToIndex({ index, viewPosition: viewPositionRef.current, animated: false });
      }, 100);
    }
  }, []);

  // Jump to date: Android's date dialog, limited to the chat's first..last day.
  const pickDay = useCallback(() => {
    if (!chat) return;
    DateTimePickerAndroid.open({
      mode: 'date',
      value: new Date(chat.lastTs ?? Date.now()),
      minimumDate: chat.firstTs != null ? new Date(chat.firstTs) : undefined,
      maximumDate: chat.lastTs != null ? new Date(chat.lastTs) : undefined,
      onValueChange: async (_event, date) => {
        const picked = dayStart(date);
        const found = await findSeqForDay(db, chatId, picked);
        if (!found) {
          ToastAndroid.show('This chat has no dated messages', ToastAndroid.SHORT);
          return;
        }
        if (!found.exact) {
          ToastAndroid.show(
            `No messages on ${shortDay(picked, found.ts)} — showing ${shortDay(found.ts, picked)}`,
            ToastAndroid.SHORT
          );
        }
        router.setParams({ seq: String(found.seq), at: 'top', jump: String(Date.now()) });
      },
    });
  }, [chat, db, chatId, router]);

  const renderItem = useCallback(({ item, index }) => {
    if (item.kind === 'date') {
      // The day's first message is the next NEWER item: index - 1.
      const first = items[index - 1];
      return (
        <DatePill label={item.content} ts={first?.kind === 'msg' ? first.ts : null}
          colors={colors} fontScale={fontScale} />
      );
    }
    // The next OLDER item is index + 1. Same sender -> no name, less gap.
    const older = items[index + 1];
    const firstOfGroup = !older || older.kind !== 'msg' || older.sender !== item.sender;
    const mine = isMine(item.sender, myName);
    return (
      <MessageBubble
        message={item}
        // Plain concatenation, not Paths.join: media_path is already URI-encoded.
        mediaUri={item.mediaPath && chatDir ? `${chatDir}/${item.mediaPath}` : null}
        isMe={mine}
        showSender={isGroup}
        firstOfGroup={firstOfGroup}
        highlighted={item.seq === tintSeq}
        query={query}
        colors={colors}
        primary={primary}
        shape={mine ? shapes.me : shapes.other}
        fontScale={fontScale}
        linkColor={linkColor}
        highlightColor={highlightColor}
        bookmarked={bookmarks.has(item.seq)}
        onLongPress={onLongPress}
      />
    );
  }, [items, myName, chatDir, isGroup, tintSeq, query, colors, primary, shapes, fontScale, linkColor, highlightColor, bookmarks, onLongPress]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgMain }]}>
      <Stack.Screen
        options={{
          title: chat?.name ?? '',
          headerRight: () => (
            <View style={styles.headerRight}>
              <Pressable hitSlop={10} accessibilityLabel="Jump to date" onPress={pickDay}>
                <Ionicons name="calendar-outline" size={22} color={colors.textPrimary} />
              </Pressable>
              <Pressable hitSlop={10} accessibilityLabel="Search in chat"
                onPress={() => router.push({ pathname: '/search', params: { chatId: String(chatId) } })}>
                <Ionicons name="search" size={22} color={colors.textPrimary} />
              </Pressable>
              <Pressable hitSlop={10} accessibilityLabel="Chat info"
                onPress={() => router.push(`/chat/${chatId}/info`)}>
                <Ionicons name="information-circle-outline" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
          ),
        }}
      />
      {loading ? (
        <ActivityIndicator style={styles.loading} color={primary} />
      ) : (
        <VisibilityContext value={visibility}>
        <FlatList
          ref={listRef}
          inverted
          data={items}
          keyExtractor={(m) => String(m.id)}
          renderItem={renderItem}
          onEndReached={loadOlder}            // inverted: the end is the top = older
          onEndReachedThreshold={0.5}
          onStartReached={hasNewer ? loadNewer : undefined} // the bottom = newer
          onStartReachedThreshold={0.5}
          // Only when newer pages can be added above index 0: keeps the
          // visible message in place instead of jumping.
          maintainVisibleContentPosition={focusSeq != null ? { minIndexForVisible: 0 } : undefined}
          onScrollToIndexFailed={onScrollToIndexFailed}
          initialNumToRender={20}
          windowSize={11}
          contentContainerStyle={styles.listContent}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={VIEWABILITY}
        />
        </VisibilityContext>
      )}
      <ActionSheet
        visible={sheetMessage != null}
        actions={sheetActions}
        onClose={() => setSheetMessage(null)}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { marginTop: 40 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 20, marginRight: 4 },
  listContent: { paddingVertical: 8 },
});
