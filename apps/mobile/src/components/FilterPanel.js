// Bottom panel with the search filters (sender, from, to, media, links).
//
// Web: a FilterDrawer slides in over the sidebar, the user edits a draft and
// presses "Apply". Here every change is applied at once (onChange with the
// new filters object): the search is debounced anyway, and one tap less
// matters on a phone. See docs/mobile/notes/11-filters-as-sql.md.
//
// Native pieces worth noticing:
// - <Modal transparent> is a separate Android window drawn above the screen.
//   The dimmed backdrop and the card are ours; the system only gives the
//   window. onRequestClose = the Android back button.
// - Dates come from DateTimePickerAndroid.open(): an imperative call that
//   shows Android's own calendar dialog. There is no <input type="date">.
//   The dialog enforces minimumDate/maximumDate itself.
// - statusBarTranslucent + navigationBarTranslucent let the window cover the
//   whole screen edge to edge; the bottom inset is padded by hand so the
//   last row isn't hidden under the gesture bar.
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { EMPTY_FILTERS, dayEnd, dayStart, formatDay, hasFilters } from '../search/filters.js';
import { withAlpha } from './MessageText.js';

export default function FilterPanel({
  visible, onClose, filters, onChange, senders = null, minTs = null, maxTs = null, colors, primary,
}) {
  const insets = useSafeAreaInsets();
  const set = (patch) => onChange({ ...filters, ...patch });

  // From's latest allowed day is To (if set), and To's earliest is From, so
  // the range can't be picked backwards.
  const pickDate = (key) => {
    const isFrom = key === 'from';
    const min = isFrom ? minTs : (filters.from ?? minTs);
    const max = isFrom ? (filters.to ?? maxTs) : maxTs;
    const current = filters[key] ?? (isFrom ? min : max) ?? Date.now();
    DateTimePickerAndroid.open({
      mode: 'date',
      value: new Date(current),
      minimumDate: min != null ? new Date(min) : undefined,
      maximumDate: max != null ? new Date(max) : undefined,
      // Called only when the user presses OK (Cancel calls onDismiss).
      onValueChange: (_event, date) => set({ [key]: isFrom ? dayStart(date) : dayEnd(date) }),
    });
  };

  const selectedBg = withAlpha(primary, 0.15);

  const dateRow = (key, label) => (
    <View style={styles.row}>
      <Pressable style={styles.rowMain} onPress={() => pickDate(key)} android_ripple={{ color: colors.border }}>
        <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
        <Text style={[styles.rowValue, { color: filters[key] != null ? primary : colors.textSecondary }]}>
          {filters[key] != null ? formatDay(filters[key]) : 'Any day'}
        </Text>
      </Pressable>
      {filters[key] != null && (
        <Pressable onPress={() => set({ [key]: null })} hitSlop={10} accessibilityLabel={`Clear ${label}`}>
          <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );

  const switchRow = (key, icon, label) => (
    <Pressable style={styles.row} onPress={() => set({ [key]: !filters[key] })}>
      <View style={styles.rowMain}>
        <Ionicons name={icon} size={20} color={colors.textSecondary} />
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <Switch
        value={filters[key] === true}
        onValueChange={(v) => set({ [key]: v })}
        trackColor={{ true: withAlpha(primary, 0.5) }}
        thumbColor={filters[key] ? primary : undefined}
      />
    </Pressable>
  );

  const pill = (name, selected, onPress) => (
    <Pressable key={name ?? '__anyone'} onPress={onPress}
      style={[styles.pill, { borderColor: selected ? primary : colors.border, backgroundColor: selected ? selectedBg : 'transparent' }]}>
      <Text style={{ color: selected ? primary : colors.textPrimary }} numberOfLines={1}>{name ?? 'Anyone'}</Text>
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}
      statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close filters" />
      <View style={[styles.card, { backgroundColor: colors.bgSidebar, paddingBottom: 16 + insets.bottom }]}>
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Filters</Text>
          {hasFilters(filters) && (
            <Pressable onPress={() => onChange(EMPTY_FILTERS)} hitSlop={10}>
              <Text style={{ color: primary, fontWeight: '600' }}>Clear all</Text>
            </Pressable>
          )}
        </View>

        {senders && senders.length > 0 && (
          <>
            <Text style={[styles.section, { color: colors.textSecondary }]}>Sender</Text>
            {/* A horizontal strip: a big group can have dozens of senders. */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
              {pill(null, !filters.sender, () => set({ sender: null }))}
              {senders.map((name) => pill(name, filters.sender === name, () => set({ sender: name })))}
            </ScrollView>
          </>
        )}

        <Text style={[styles.section, { color: colors.textSecondary }]}>Dates</Text>
        {dateRow('from', 'From')}
        {dateRow('to', 'To')}

        <Text style={[styles.section, { color: colors.textSecondary }]}>Type</Text>
        {switchRow('media', 'image-outline', 'Media only')}
        {switchRow('links', 'link-outline', 'Links only')}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  card: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 8 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  title: { fontSize: 18, fontWeight: '600' },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', marginTop: 12, marginBottom: 4 },
  pills: { gap: 8, paddingVertical: 4 },
  pill: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, maxWidth: 180 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  rowLabel: { fontSize: 16 },
  rowValue: { fontSize: 15, marginLeft: 'auto' },
});
