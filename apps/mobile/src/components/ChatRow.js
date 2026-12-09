// One row of the chats list: avatar, name, last message, date, count.
//
// memo(): FlatList re-renders when its data changes; memo lets a row skip
// rendering when its own props are the same as last time. It only works if
// the parent passes stable props (useCallback for the handlers).
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getColor } from '@whatsave/core';

// Today -> "14:05", this year -> "12 May", older -> "12/05/2023".
function formatWhen(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }
  return d.toLocaleDateString();
}

function ChatRow({ chat, colors, onPress, onLongPress }) {
  const initial = (chat.name || '?').trim().charAt(0).toUpperCase();
  return (
    <Pressable
      onPress={() => onPress(chat)}
      onLongPress={() => onLongPress(chat)}
      android_ripple={{ color: colors.border }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgInput }]}
    >
      <View style={[styles.avatar, { backgroundColor: getColor(chat.name || '?') }]}>
        <Text style={styles.initial}>{initial}</Text>
      </View>
      <View style={[styles.body, { borderBottomColor: colors.border }]}>
        <View style={styles.top}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {chat.name}
          </Text>
          <Text style={[styles.when, { color: colors.textSecondary }]}>
            {formatWhen(chat.lastTs ?? chat.importedAt)}
          </Text>
        </View>
        <View style={styles.top}>
          <Text style={[styles.preview, { color: colors.textSecondary }]} numberOfLines={1}>
            {chat.lastPreview || ' '}
          </Text>
          <Text style={[styles.count, { color: colors.textSecondary }]}>
            {chat.messageCount.toLocaleString()}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default memo(ChatRow);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#fff', fontSize: 20, fontWeight: '600' },
  body: {
    flex: 1, marginLeft: 14, paddingVertical: 14, paddingRight: 16, gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: '600' },
  when: { fontSize: 12 },
  preview: { flex: 1, fontSize: 14 },
  count: { fontSize: 12 },
});
