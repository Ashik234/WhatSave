// "/chat/:id" — one chat, WhatsApp style.
// Optional params: ?seq=<n> opens at that message (from search) and tints it
// for 2 s; ?q=<text> highlights matches.
//
// The list is an INVERTED FlatList: it's drawn bottom-up, so it opens at the
// newest message without scrolling, and "load more" at its end means older
// messages, exactly like a messaging app. See note 08.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getChat, getSenderStats } from '../../../src/db/chats.js';
import { useMessagePages } from '../../../src/chat/useMessagePages.js';
import { isMine } from '../../../src/chat/isMine.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import MessageBubble from '../../../src/components/MessageBubble.js';
import DatePill from '../../../src/components/DatePill.js';
import { withAlpha } from '../../../src/components/MessageText.js';
import { createVisibilityStore, VisibilityContext } from '../../../src/chat/visibility.js';

const TINT_MS = 2000;
const VIEWABILITY = { itemVisiblePercentThreshold: 20 };

export default function ChatScreen() {
  const params = useLocalSearchParams();
  const chatId = Number(params.id);
  const focusSeq = params.seq != null && params.seq !== '' ? Number(params.seq) : null;
  const query = typeof params.q === 'string' ? params.q : '';

  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary, mode, bubbleShape, fontScale } = useTheme();

  const [chat, setChat] = useState(null);
  const [isGroup, setIsGroup] = useState(false);
  const [tintSeq, setTintSeq] = useState(null);

  // Chat details can change on another screen (e.g. "which one is me" in
  // chat info), so re-read them whenever this screen is focused.
  useFocusEffect(useCallback(() => {
    let alive = true;
    Promise.all([getChat(db, chatId), getSenderStats(db, chatId)]).then(([c, stats]) => {
      if (!alive) return;
      setChat(c);
      setIsGroup(stats.length > 2);
    });
    return () => { alive = false; };
  }, [db, chatId]));

  const { items, loadOlder, loadNewer, hasNewer, loading, focusIndex } =
    useMessagePages({ db, chatId, focusSeq });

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

  // Opened at a search hit: scroll there once the first page is in.
  const listRef = useRef(null);
  const scrolled = useRef(false);
  const retries = useRef(0);
  useEffect(() => {
    if (loading || focusIndex == null || scrolled.current) return;
    scrolled.current = true;
    requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({ index: focusIndex, viewPosition: 0.5, animated: false });
    });
    setTintSeq(focusSeq);
    const t = setTimeout(() => setTintSeq(null), TINT_MS);
    return () => clearTimeout(t);
  }, [loading, focusIndex, focusSeq]);

  // FlatList only knows the size of rows it has drawn. If the target isn't
  // drawn yet, jump to an estimate first, then try again (at most 5 times).
  const onScrollToIndexFailed = useCallback(({ index, averageItemLength }) => {
    listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
    if (retries.current++ < 5) {
      setTimeout(() => {
        listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });
      }, 100);
    }
  }, []);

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
      />
    );
  }, [items, myName, chatDir, isGroup, tintSeq, query, colors, primary, shapes, fontScale, linkColor, highlightColor]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgMain }]}>
      <Stack.Screen
        options={{
          title: chat?.name ?? '',
          headerRight: () => (
            <View style={styles.headerRight}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { marginTop: 40 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 20, marginRight: 4 },
  listContent: { paddingVertical: 8 },
});
