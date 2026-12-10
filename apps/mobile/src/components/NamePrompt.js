// A small "type a name" dialog: title, one text field, Cancel / Save.
//
// Alert.prompt would do this in one line, but it exists on iOS only.
// On Android, Alert can show buttons and text, never an input, so this is
// a transparent <Modal> with a card, like ActionSheet (note 13).
//
// The card sits in the upper part of the screen rather than the middle, so
// the keyboard that opens with the field never covers it (no
// KeyboardAvoidingView needed).
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function NamePrompt({ visible, title, initialValue = '', onCancel, onSubmit, colors, primary }) {
  const [value, setValue] = useState(initialValue);
  // Start from the suggested name each time the dialog opens.
  useEffect(() => { if (visible) setValue(initialValue); }, [visible, initialValue]);

  const name = value.trim();
  const submit = () => { if (name) onSubmit(name); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}
      statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Cancel" />
        <View style={[styles.card, { backgroundColor: colors.bgSidebar }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <TextInput
            value={value}
            onChangeText={setValue}
            autoFocus
            selectTextOnFocus // the suggestion is selected: typing replaces it
            maxLength={80}
            returnKeyType="done"
            onSubmitEditing={submit}
            style={[styles.input, { color: colors.textPrimary, borderBottomColor: primary }]}
          />
          <View style={styles.buttons}>
            <Pressable onPress={onCancel} hitSlop={8} style={styles.button}>
              <Text style={[styles.buttonText, { color: primary }]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={submit} disabled={!name} hitSlop={8} style={styles.button}>
              <Text style={[styles.buttonText, { color: primary, opacity: name ? 1 : 0.4 }]}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', paddingTop: '30%', paddingHorizontal: 32 },
  card: { borderRadius: 16, padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: '600' },
  input: { fontSize: 16, paddingVertical: 6, borderBottomWidth: 2 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16 },
  button: { paddingVertical: 6, paddingHorizontal: 4 },
  buttonText: { fontSize: 15, fontWeight: '600' },
});
