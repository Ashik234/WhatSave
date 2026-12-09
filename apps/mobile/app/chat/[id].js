// "/chat/:id" — STUB until Task 11 builds the real chat view.
// Shows what the import saved, so an import can be checked on the phone.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { getChat } from '../../src/db/chats.js';
import { useTheme } from '../../src/theme/ThemeProvider.js';

export default function ChatStub() {
  const { id } = useLocalSearchParams();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [chat, setChat] = useState(undefined);

  useEffect(() => {
    getChat(db, Number(id)).then(setChat);
  }, [db, id]);

  const line = (label, value) => (
    <Text style={[styles.line, { color: colors.textSecondary }]}>
      {label}: <Text style={{ color: colors.textPrimary }}>{String(value)}</Text>
    </Text>
  );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: chat?.name ?? 'Chat' }} />
      {chat === undefined ? null : chat === null ? (
        <Text style={{ color: colors.textPrimary }}>Chat not found.</Text>
      ) : (
        <>
          {line('Messages', chat.messageCount)}
          {line('Media files linked', chat.mediaCount)}
          {line('Date order', chat.dateOrder)}
          {line('First', chat.firstTs ? new Date(chat.firstTs).toLocaleString() : '-')}
          {line('Last', chat.lastTs ? new Date(chat.lastTs).toLocaleString() : '-')}
          {line('Last message', chat.lastPreview)}
          {line('Folder', chat.chatDir)}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 8 },
  line: { fontSize: 14 },
});
