// The "Today" / "6 December 2024" pill between days.
//
// The export's label ("06/12/2024") is ambiguous on its own (day or month
// first?), so the pill uses the timestamp of that day's first message, which
// the parser already decoded with the chat's date order. No timestamp ->
// show the label as it is.
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

function dayLabel(ts, fallback) {
  if (!ts) return fallback;
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
}

function DatePill({ label, ts, colors, fontScale = 1 }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.pill, { backgroundColor: colors.systemMsg }]}>
        <Text style={[styles.text, { color: colors.textSecondary, fontSize: 12.5 * fontScale }]}>
          {dayLabel(ts, label)}
        </Text>
      </View>
    </View>
  );
}

export default memo(DatePill);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8 },
  text: { fontWeight: '500' },
});
