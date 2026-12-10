// "/chat/:id/stats" — numbers about one chat. Opened from Chat info.
//
// Web: StatsDrawer shows totals and per-sender bars from numbers counted at
// import. Here getChatStats runs a few GROUP BY queries when the screen
// opens (see src/db/stats.js and docs/mobile/notes/14-stats-as-queries.md).
// All charts are plain Views with percentage sizes: no chart library.
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { getColor } from '@whatsave/core';
import { getChatStats } from '../../../src/db/stats.js';
import { useTheme } from '../../../src/theme/ThemeProvider.js';
import BarRow from '../../../src/components/BarRow.js';

const BAR_AREA = 90; // px height of the tallest column in the column charts

// Weekday names in the phone's language. 7 Jan 2024 was a Sunday, so day i
// of that week has getDay() === i, matching strftime('%w').
const weekdayName = (i, style) => new Date(2024, 0, 7 + i).toLocaleDateString([], { weekday: style });
const monthLabel = (month) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString([], { month: 'short' });
};
const percent = (n, total) => (total > 0 ? `${((n / total) * 100).toFixed(1)}%` : '0%');
const indexOfMax = (arr) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);

// Vertical bars side by side (months, hours). Scrolls sideways when there
// are more columns than fit, like a long chat's months.
function Columns({ data, color, colors, labelEvery = 1 }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.columns}>
      {data.map((d, i) => (
        <View key={d.key} style={styles.column}>
          <View style={[styles.columnTrack, { height: BAR_AREA }]}>
            <View style={{ height: `${(d.count / max) * 100}%`, backgroundColor: color, borderRadius: 2 }} />
          </View>
          <Text style={[styles.columnLabel, { color: colors.textSecondary }]} numberOfLines={1}>
            {i % labelEvery === 0 ? d.label : ' '}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

export default function StatsScreen() {
  const { id } = useLocalSearchParams();
  const chatId = Number(id);
  const db = useSQLiteContext();
  const { colors, primary } = useTheme();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let alive = true;
    getChatStats(db, chatId).then((s) => { if (alive) setStats(s); });
    return () => { alive = false; };
  }, [db, chatId]);

  const title = <Stack.Screen options={{ title: 'Stats' }} />;
  if (!stats) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
        {title}
        <ActivityIndicator style={{ marginTop: 40 }} color={primary} />
      </View>
    );
  }

  // System lines have no sender: they count as messages, but not as a person.
  const people = stats.senders.filter((s) => s.sender);
  const topSender = people[0]?.count ?? 0;
  const timed = stats.byHour.reduce((a, b) => a + b, 0);
  const busiestDay = indexOfMax(stats.byWeekday);
  const busiestHour = indexOfMax(stats.byHour);

  const tile = (label, value) => (
    <View style={[styles.tile, { backgroundColor: colors.bgInput, borderColor: colors.border }]}>
      <Text style={[styles.tileValue, { color: primary }]}>{value.toLocaleString()}</Text>
      <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
  const section = (text) => <Text style={[styles.section, { color: primary }]}>{text}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bgSidebar }} contentContainerStyle={styles.content}>
      {title}
      <View style={styles.tiles}>
        {tile('Messages', stats.messages)}
        {tile('Media', stats.media)}
        {tile('Links', stats.links)}
      </View>

      {section('Who talks most')}
      <View style={styles.bars}>
        {people.map((s) => (
          <BarRow key={s.sender} label={s.sender} value={s.count} max={topSender}
            detail={`${s.count.toLocaleString()} (${percent(s.count, stats.messages)})`}
            color={getColor(s.sender)} colors={colors} />
        ))}
      </View>

      {timed > 0 && (
        <>
          {section('Per month')}
          <Columns
            data={stats.byMonth.map((m) => ({ key: m.month, count: m.count, label: monthLabel(m.month) }))}
            color={primary} colors={colors} />

          {section('Busiest day')}
          <Text style={[styles.sentence, { color: colors.textSecondary }]}>
            Most active on {weekdayName(busiestDay, 'long')}s around {String(busiestHour).padStart(2, '0')}:00
          </Text>
          <View style={styles.bars}>
            {stats.byWeekday.map((n, i) => (
              <BarRow key={i} label={weekdayName(i, 'short')} value={n} max={Math.max(...stats.byWeekday)}
                color={i === busiestDay ? primary : colors.textSecondary} colors={colors} />
            ))}
          </View>

          {section('Busiest hour')}
          <Columns
            data={stats.byHour.map((n, h) => ({ key: String(h), count: n, label: String(h) }))}
            color={primary} colors={colors} labelEvery={3} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  tileValue: { fontSize: 24, fontWeight: '300' },
  tileLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  section: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', marginTop: 28, marginBottom: 12 },
  sentence: { fontSize: 14, marginBottom: 12 },
  bars: { gap: 14 },
  columns: { gap: 4, alignItems: 'flex-end' },
  column: { width: 22, alignItems: 'center', gap: 4 },
  columnTrack: { width: 12, justifyContent: 'flex-end' },
  columnLabel: { fontSize: 9, width: 22, textAlign: 'center' },
});
