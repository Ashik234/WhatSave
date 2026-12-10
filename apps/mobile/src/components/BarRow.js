// A labelled horizontal bar: "Priya ........ 120 (34%)" with a bar under it.
//
// No chart library: a bar is a View whose width is a percentage of its
// track. React Native accepts '42%' as a width, just like CSS, and
// flexbox does the rest. Good enough for a few dozen rows, and nothing to
// install or rebuild.
import { StyleSheet, Text, View } from 'react-native';

export default function BarRow({ label, value, max, color, colors, detail = null }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <View style={styles.row}>
      <View style={styles.labels}>
        <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={1}>{label}</Text>
        <Text style={[styles.value, { color: colors.textSecondary }]}>{detail ?? value.toLocaleString()}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.bgInput }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 6 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 14, fontWeight: '500', flexShrink: 1 },
  value: { fontSize: 13 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
