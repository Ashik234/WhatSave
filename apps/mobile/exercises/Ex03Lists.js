// Exercise 3: ScrollView vs FlatList
//
// Learn:
// - Web pages scroll for free. In RN a plain <View> does NOT scroll —
//   content past the screen is just cut off. You need a scroll container.
// - <ScrollView> renders ALL children at once. Fine for a short form or
//   settings page. Bad for 1000 chat messages: slow start, lots of memory.
// - <FlatList> is virtualized: only mounts rows near the visible area and
//   unmounts rows far away. This is what a chat screen should use.
// - FlatList takes DATA, not children:
//     data={array}  renderItem={({ item }) => <Row />}  keyExtractor={item => item.id}
// - Extras you get for free: ItemSeparatorComponent, ListHeaderComponent,
//   ListEmptyComponent, onEndReached (load more), refreshing + onRefresh
//   (pull-to-refresh — same idea as the web app's pull-to-refresh).
// - ref + scrollToEnd() / scrollToIndex() to jump around.
//
// Watch the "rows mounted" counter while switching modes and scrolling.

import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const TOTAL = 1000;

function makeMessages(count, startId = 0, label = 'Message') {
  return Array.from({ length: count }, (_, i) => {
    const n = startId + i;
    return { id: String(n), text: `${label} #${n + 1}`, mine: n % 3 === 0 };
  });
}

// Module-level counter: how many <Row>s exist right now.
// Plain variable (not state) so counting doesn't cause extra renders.
let mountedRows = 0;

function Row({ item }) {
  useEffect(() => {
    mountedRows += 1;
    return () => {
      mountedRows -= 1;
    };
  }, []);

  return (
    <View style={[styles.bubble, item.mine ? styles.bubbleMine : styles.bubbleTheirs]}>
      <Text style={styles.bubbleText}>{item.text}</Text>
    </View>
  );
}

export default function Ex03Lists() {
  const [mode, setMode] = useState('flat'); // 'scroll' | 'flat'
  const [messages, setMessages] = useState(() => makeMessages(TOTAL));
  const [refreshing, setRefreshing] = useState(false);
  const [mountedCount, setMountedCount] = useState(0);
  const listRef = useRef(null);

  // Poll the counter so it shows on screen.
  useEffect(() => {
    const t = setInterval(() => setMountedCount(mountedRows), 300);
    return () => clearInterval(t);
  }, []);

  // Pull-to-refresh: pretend we loaded 20 older messages from the top.
  function onRefresh() {
    setRefreshing(true);
    setTimeout(() => {
      setMessages((prev) => [...makeMessages(20, prev.length, 'Older message'), ...prev]);
      setRefreshing(false);
    }, 800);
  }

  function scrollToBottom() {
    listRef.current?.scrollToEnd({ animated: true });
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Exercise 3: Lists</Text>
      <Text style={styles.subtitle}>
        {messages.length} messages · rows mounted: <Text style={styles.count}>{mountedCount}</Text>
      </Text>

      <View style={styles.toolbar}>
        <View style={styles.segment}>
          {[
            ['scroll', 'ScrollView'],
            ['flat', 'FlatList'],
          ].map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => setMode(value)}
              style={[styles.segmentItem, mode === value && styles.segmentItemActive]}
            >
              <Text style={styles.segmentText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={scrollToBottom} style={styles.jumpButton}>
          <Text style={styles.segmentText}>↓ Bottom</Text>
        </Pressable>
      </View>

      {mode === 'scroll' ? (
        // ScrollView: every message becomes a mounted <Row> immediately.
        <ScrollView ref={listRef} style={styles.list} contentContainerStyle={styles.listContent}>
          {messages.map((item) => (
            <Row key={item.id} item={item} />
          ))}
        </ScrollView>
      ) : (
        // FlatList: only a window of rows around the viewport is mounted.
        <FlatList
          ref={listRef}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <Row item={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
          ListHeaderComponent={<Text style={styles.listEdge}>— pull down to load older —</Text>}
          ListEmptyComponent={<Text style={styles.listEdge}>No messages</Text>}
          refreshing={refreshing}
          onRefresh={onRefresh}
          initialNumToRender={15}
          windowSize={5}
        />
      )}

      <Text style={styles.footer}>
        Try: switch modes and compare "rows mounted". Add inverted to FlatList
        (how real chat apps keep newest at the bottom). Change windowSize to 21.
        Set {'data={[]}'} to see ListEmptyComponent.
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
    marginBottom: 16,
  },
  count: {
    color: '#00a884',
    fontWeight: '700',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#202c33',
    borderRadius: 20,
    padding: 3,
  },
  segmentItem: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 17,
  },
  segmentItemActive: {
    backgroundColor: '#00a884',
  },
  segmentText: {
    color: '#e9edef',
    fontWeight: '600',
    fontSize: 13,
  },
  jumpButton: {
    backgroundColor: '#202c33',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 17,
  },
  list: {
    flex: 1, // without flex: 1 the list has no fixed height and won't scroll properly
    backgroundColor: '#111b21',
    borderRadius: 10,
  },
  listContent: {
    padding: 10,
    gap: 6, // used by ScrollView; FlatList uses ItemSeparatorComponent instead
  },
  listEdge: {
    color: '#8696a0',
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 8,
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
  footer: {
    color: '#8696a0',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 30,
  },
});
