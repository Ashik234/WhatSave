// "/" — home: the list of imported chats.
//
// Data comes from SQLite each time the screen gains focus (useFocusEffect):
// coming back from an import, a delete or a renamed "me" shows fresh data
// without any global store. The web app keeps chats in React state instead.
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import { Directory } from 'expo-file-system';
import Ionicons from '@expo/vector-icons/Ionicons';
import { listChats, deleteChat } from '../src/db/chats.js';
import { nativeFs } from '../src/import/nativeFs.js';
import { setPendingImport } from '../src/import/pendingImport.js';
import { useTheme } from '../src/theme/ThemeProvider.js';
import ChatRow from '../src/components/ChatRow.js';
import { prepareSampleFiles } from '../src/sample/loadSample.js';

const EMPTY_TEXT =
  'No chats yet. In WhatsApp, open a chat → ⋮ → More → Export chat, then share it to WhatSave.';

// Development only: how many chat folders exist on disk, to check that
// deleting a chat also deletes its files.
function countChatFolders() {
  try {
    const root = new Directory(nativeFs.chatsRoot());
    return root.exists ? root.list().length : 0;
  } catch {
    return null;
  }
}

function HeaderButton({ icon, label, onPress, color }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={label} style={styles.headerButton}>
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export default function Home() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary } = useTheme();
  const [chats, setChats] = useState(null); // null = still loading
  const [folders, setFolders] = useState(null);

  const load = useCallback(async () => {
    setChats(await listChats(db));
    if (__DEV__) setFolders(countChatFolders());
  }, [db]);

  // Runs when the screen is focused (first show, and every time you come
  // back to it). The callback must be stable, hence useCallback.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openChat = useCallback((chat) => router.push(`/chat/${chat.id}`), [router]);

  const confirmDelete = useCallback((chat) => {
    Alert.alert('Delete chat?', `"${chat.name}" and its media will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const dir = await deleteChat(db, chat.id);
          if (dir) await nativeFs.remove(dir);
          load();
        },
      },
    ]);
  }, [db, load]);

  const pickFiles = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      multiple: true,
      type: '*/*',
      copyToCacheDirectory: true, // gives file:// copies the import can read
    });
    if (result.canceled) return;
    setPendingImport(result.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType })));
    router.push('/import');
  }, [router]);

  // The bundled demo chat, imported through the same pipeline as a share.
  const loadSample = useCallback(async () => {
    try {
      setPendingImport(await prepareSampleFiles());
      router.push('/import');
    } catch (err) {
      Alert.alert('Could not load the sample chat', String(err?.message ?? err));
    }
  }, [router]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgSidebar }]}>
      <Stack.Screen
        options={{
          title: 'WhatSave',
          headerRight: () => (
            <View style={styles.headerRight}>
              <HeaderButton icon="search" label="Search" color={colors.textPrimary}
                onPress={() => router.push('/search')} />
              <HeaderButton icon="settings-outline" label="Settings" color={colors.textPrimary}
                onPress={() => router.push('/settings')} />
            </View>
          ),
        }}
      />

      <FlatList
        data={chats ?? []}
        keyExtractor={(c) => String(c.id)}
        renderItem={({ item }) => (
          <ChatRow chat={item} colors={colors} onPress={openChat} onLongPress={confirmDelete} />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          chats === null ? null : (
            <View style={styles.emptyBox}>
              <Text style={[styles.empty, { color: colors.textSecondary }]}>{EMPTY_TEXT}</Text>
              <Pressable onPress={loadSample} hitSlop={8}>
                <Text style={[styles.sampleLink, { color: primary }]}>No export handy? Try a sample chat</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          __DEV__ ? (
            <View style={styles.devFooter}>
              <Text style={[styles.devText, { color: colors.textSecondary }]}>
                On disk: {folders ?? '?'} chat folder(s)
              </Text>
              <View style={styles.devLinks}>
                <Text onPress={loadSample} style={[styles.devText, { color: primary }]}>Sample</Text>
                <Link href="/lab" style={[styles.devText, { color: primary }]}>Lab</Link>
              </View>
            </View>
          ) : null
        }
      />

      <Pressable
        onPress={pickFiles}
        accessibilityLabel="Import a chat export"
        style={({ pressed }) => [styles.fab, { backgroundColor: primary, opacity: pressed ? 0.8 : 1 }]}
      >
        <Ionicons name="download-outline" size={20} color="#fff" />
        <Text style={styles.fabText}>Import</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRight: { flexDirection: 'row', gap: 20, marginRight: 4 },
  headerButton: { padding: 2 },
  listContent: { flexGrow: 1, paddingBottom: 96 },
  emptyBox: { alignItems: 'center', gap: 20, paddingHorizontal: 32, marginTop: 80 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  sampleLink: { fontSize: 15, fontWeight: '600' },
  devLinks: { flexDirection: 'row', gap: 20 },
  devFooter: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 20 },
  devText: { fontSize: 12 },
  fab: {
    position: 'absolute', right: 16, bottom: 24,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 18, paddingVertical: 14, borderRadius: 28, elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
