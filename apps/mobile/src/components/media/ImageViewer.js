// Full-screen photo. A React Native <Modal> draws above everything, including
// the header. onRequestClose is Android's back button: without it, back
// would do nothing while the modal is open.
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ImageViewer({ uri, visible, onClose }) {
  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose}
      statusBarTranslucent>
      <View style={styles.backdrop}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
        <Pressable onPress={onClose} hitSlop={16} style={styles.close} accessibilityLabel="Close">
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', top: 48, right: 20, padding: 4, backgroundColor: '#0006', borderRadius: 20 },
});
