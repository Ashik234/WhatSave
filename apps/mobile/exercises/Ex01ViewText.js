// Exercise 1: View + Text + StyleSheet
//
// Learn:
// - <View> = <div>. Default flex-direction is COLUMN (web defaults row).
// - <Text> required for ALL text. Plain string in <View> crashes.
// - StyleSheet.create returns plain objects but enables RN optimizations.
// - No CSS classes — pass style as prop. Combine via array: style={[a, b]}
// - Numeric values are density-independent pixels. No "px" suffix.
// - Limited CSS: flexbox, padding/margin, colors, borderRadius. No grid, no float, no @media.

import { StyleSheet, Text, View } from 'react-native';

export default function Ex01ViewText() {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Exercise 1: View + Text</Text>
        <Text style={styles.subtitle}>Layout basics</Text>
      </View>

      <View style={styles.row}>
        <View style={[styles.box, styles.boxRed]}>
          <Text style={styles.boxText}>A</Text>
        </View>
        <View style={[styles.box, styles.boxGreen]}>
          <Text style={styles.boxText}>B</Text>
        </View>
        <View style={[styles.box, styles.boxBlue]}>
          <Text style={styles.boxText}>C</Text>
        </View>
      </View>

      <View style={styles.column}>
        <Text style={styles.cell}>Column item 1</Text>
        <Text style={styles.cell}>Column item 2</Text>
        <Text style={styles.cell}>Column item 3</Text>
      </View>

      <Text style={styles.footer}>
        Try: change flexDirection in styles.row to "column",
        change justifyContent to "space-between",
        change box width/height.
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
  header: {
    marginBottom: 30,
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
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  box: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxRed: { backgroundColor: '#e74c3c' },
  boxGreen: { backgroundColor: '#00a884' },
  boxBlue: { backgroundColor: '#3498db' },
  boxText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
  },
  column: {
    backgroundColor: '#1a2733',
    borderRadius: 8,
    padding: 12,
    marginBottom: 30,
  },
  cell: {
    color: '#e9edef',
    paddingVertical: 8,
    borderBottomColor: '#2a3942',
    borderBottomWidth: 1,
  },
  footer: {
    color: '#8696a0',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
