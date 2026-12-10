// Any other file (PDF, doc, contact card…): icon, name, size. Tap hands it to
// Android's share/open sheet via expo-sharing, so the phone's PDF viewer or
// office app opens it. The app doesn't need to read the format itself.
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatBytes } from '../../chat/mediaContent.js';
import { withAlpha } from '../MessageText.js';

const MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain', csv: 'text/csv', vcf: 'text/x-vcard', zip: 'application/zip',
  // Voice notes and photos/videos, for the media gallery's Share.
  opus: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg', aac: 'audio/aac',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4',
};

const extOf = (fileName) => (String(fileName).split('.').pop() || '').toLowerCase();

// Hands a file to Android's share/open sheet. Used by file bubbles and the
// media gallery. Errors (user closed the sheet, no app for the type) are ignored.
export function shareFile(uri, fileName) {
  return Sharing.shareAsync(uri, { mimeType: MIME[extOf(fileName)], dialogTitle: fileName }).catch(() => {});
}

export default function FileAttachment({ uri, fileName, colors, fontScale = 1 }) {
  const ext = extOf(fileName);
  const size = useMemo(() => {
    try { return new File(uri).size; } catch { return null; }
  }, [uri]);

  const open = () => shareFile(uri, fileName);

  return (
    <Pressable onPress={open} style={[styles.row, { backgroundColor: withAlpha(colors.bgMain, 0.4) }]}
      accessibilityLabel={`Open ${fileName}`}>
      <Ionicons name={ext === 'pdf' ? 'document-text' : 'document'} size={30} color={colors.textSecondary} />
      <View style={styles.body}>
        <Text style={[styles.name, { color: colors.textPrimary, fontSize: 14 * fontScale }]} numberOfLines={2}>
          {fileName}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary, fontSize: 11 * fontScale }]}>
          {[ext.toUpperCase(), formatBytes(size)].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 6, width: 240 },
  body: { flex: 1, gap: 2 },
  name: { fontWeight: '500' },
  meta: {},
});
