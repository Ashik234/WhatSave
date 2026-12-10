// A small bottom sheet of actions (what a right-click / hover menu is on web).
//
// React Native has no built-in menu or action sheet on Android, so this is
// our own: a transparent <Modal> with a dimmed backdrop and a card of rows.
// Backdrop tap and the Android back button (onRequestClose) close it.
// Used for long-press on messages (bookmark, copy), links and media.
//
// actions: [{ label, icon (Ionicons name), onPress, destructive? }]
// The sheet closes first, then runs the action, so an action that opens
// something else (a share sheet, another screen) isn't drawn under it.
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';

const DANGER = '#ef4444';

export default function ActionSheet({ visible, actions, onClose, colors, title = null }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}
      statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close menu" />
      <View style={[styles.card, { backgroundColor: colors.bgSidebar, paddingBottom: 8 + insets.bottom }]}>
        {title ? (
          <Text style={[styles.title, { color: colors.textSecondary }]} numberOfLines={2}>{title}</Text>
        ) : null}
        {actions.map((a) => {
          const color = a.destructive ? DANGER : colors.textPrimary;
          return (
            <Pressable key={a.label} accessibilityRole="button"
              android_ripple={{ color: colors.border }} style={styles.row}
              onPress={() => { onClose(); a.onPress(); }}>
              {a.icon ? <Ionicons name={a.icon} size={22} color={a.destructive ? DANGER : colors.textSecondary} /> : null}
              <Text style={[styles.label, { color }]}>{a.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  card: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 8 },
  title: { fontSize: 13, paddingHorizontal: 20, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, minHeight: 52 },
  label: { fontSize: 16 },
});
