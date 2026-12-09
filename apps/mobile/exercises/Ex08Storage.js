// Exercise 8: Persist data — expo-sqlite (+ kv-store)
//
// Learn:
// - State (useState) dies when the app is killed. To keep imported chats you
//   need storage on the device. Web uses IndexedDB (Dexie). RN has no IndexedDB.
// - expo-sqlite = a real SQLite database file inside the app's sandbox.
//     <SQLiteProvider databaseName="x.db" onInit={migrate}>  once, above screens
//     const db = useSQLiteContext();                          in any child
//     await db.execAsync(sql)                 run raw SQL (schema, many statements)
//     await db.runAsync(sql, ...params)       INSERT / UPDATE / DELETE -> { lastInsertRowId, changes }
//     await db.getAllAsync(sql, ...params)    SELECT -> array of row objects
//     await db.getFirstAsync(sql, ...params)  SELECT -> first row or null
// - ALWAYS use ? placeholders for values. Never build SQL with `${userInput}`
//   (SQL injection + breaks on quotes like "Mom's chat").
// - Migrations: PRAGMA user_version stores a schema version number inside the
//   DB file. onInit checks it and upgrades step by step. Same idea as Dexie's
//   db.version(n).stores(...) on web.
// - Don't SELECT big columns you don't need: the list loads metadata only,
//   raw_text is loaded when a chat is opened.
// - expo-sqlite/kv-store: tiny key-value store (AsyncStorage-compatible API)
//   for settings like "last opened chat". SQL table = structured data,
//   kv-store = small loose settings.
// - BackHandler: Android hardware back button. Return true = "I handled it".
//
// Test it: import a chat, open it, then fully close the app (swipe it away)
// and reopen — the list AND the open chat come back.

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { parseChatText, getColor, THEME_SCHEMES } from '@whatsave/core';

const C = THEME_SCHEMES.whatsapp.dark;
const PRIMARY = THEME_SCHEMES.whatsapp.primary;
const LAST_OPEN_KEY = 'ex8.lastOpenChatId';

// ---------- schema + migrations ----------

const DB_VERSION = 1;

async function migrateDb(db) {
  const row = await db.getFirstAsync('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DB_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS chats (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        name          TEXT    NOT NULL,
        my_name       TEXT    NOT NULL DEFAULT '',
        raw_text      TEXT    NOT NULL,
        message_count INTEGER NOT NULL DEFAULT 0,
        imported_at   INTEGER NOT NULL
      );
    `);
    version = 1;
  }
  // Future: if (version === 1) { ALTER TABLE ...; version = 2; }

  await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}

// ---------- root ----------

export default function Ex08Storage() {
  return (
    <SQLiteProvider databaseName="whatsave-ex8.db" onInit={migrateDb}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <Main />
      </SafeAreaView>
    </SQLiteProvider>
  );
}

function Main() {
  const db = useSQLiteContext();
  const [chats, setChats] = useState([]);
  const [openId, setOpenId] = useState(null);

  const loadChats = useCallback(async () => {
    // Metadata only — no raw_text here.
    const rows = await db.getAllAsync(
      'SELECT id, name, my_name, message_count, imported_at FROM chats ORDER BY imported_at DESC'
    );
    setChats(rows);
  }, [db]);

  // On start: load list + restore last opened chat.
  useEffect(() => {
    (async () => {
      await loadChats();
      const last = await Storage.getItem(LAST_OPEN_KEY);
      if (last) setOpenId(Number(last));
    })();
  }, [loadChats]);

  async function saveChat(text, filename) {
    const parsed = parseChatText(text, '', filename);
    const result = await db.runAsync(
      'INSERT INTO chats (name, raw_text, message_count, imported_at) VALUES (?, ?, ?, ?)',
      parsed.chatName,
      text,
      parsed.stats.total,
      Date.now()
    );
    console.log('Inserted chat id', result.lastInsertRowId);
    await loadChats();
  }

  async function importFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
      if (res.canceled) return;
      const asset = res.assets[0];
      await saveChat(await new File(asset.uri).text(), asset.name);
    } catch (err) {
      Alert.alert('Import failed', String(err?.message ?? err));
    }
  }

  async function addSample() {
    const n = chats.length + 1;
    await saveChat(makeSample(n), `WhatsApp Chat with Sample ${n}.txt`);
  }

  function confirmDelete(chat) {
    Alert.alert('Delete chat?', `"${chat.name}" will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await db.runAsync('DELETE FROM chats WHERE id = ?', chat.id);
          await loadChats();
        },
      },
    ]);
  }

  async function openChat(id) {
    setOpenId(id);
    await Storage.setItem(LAST_OPEN_KEY, String(id));
  }

  async function closeChat() {
    setOpenId(null);
    await Storage.removeItem(LAST_OPEN_KEY);
    await loadChats(); // my_name may have changed
  }

  if (openId != null) {
    return <ChatView id={openId} onBack={closeChat} />;
  }

  return (
    <View style={styles.flex}>
      <Text style={styles.title}>Exercise 8: Saved chats</Text>
      <Text style={styles.subtitle}>SQLite on the device · survives app restarts</Text>

      <View style={styles.row}>
        <Button label="📄 Import .txt" onPress={importFile} filled />
        <Button label="+ Sample" onPress={addSample} />
      </View>

      <FlatList
        data={chats}
        keyExtractor={(c) => String(c.id)}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No saved chats. Import one or add a sample.</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openChat(item.id)}
            onLongPress={() => confirmDelete(item)}
            style={({ pressed }) => [styles.chatRow, pressed && { backgroundColor: C.msgIn }]}
          >
            <View style={[styles.avatar, { backgroundColor: getColor(item.name) }]}>
              <Text style={styles.avatarText}>{item.name[0]?.toUpperCase()}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.chatName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.meta}>
                #{item.id} · {item.message_count} messages · {new Date(item.imported_at).toLocaleString()}
              </Text>
            </View>
          </Pressable>
        )}
      />
      <Text style={styles.hint}>Tap = open · Long-press = delete</Text>
    </View>
  );
}

// ---------- chat view ----------

function ChatView({ id, onBack }) {
  const db = useSQLiteContext();
  const [chat, setChat] = useState(undefined); // undefined = loading, null = missing

  useEffect(() => {
    db.getFirstAsync('SELECT * FROM chats WHERE id = ?', id).then(setChat);
  }, [db, id]);

  // Android back button closes the chat instead of leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const parsed = useMemo(
    () => (chat ? parseChatText(chat.raw_text, chat.my_name, chat.name) : null),
    [chat]
  );
  const reversed = useMemo(() => (parsed ? [...parsed.messages].reverse() : []), [parsed]);

  async function setMe(name) {
    await db.runAsync('UPDATE chats SET my_name = ? WHERE id = ?', name, id);
    setChat((prev) => ({ ...prev, my_name: name })); // re-parse with new "me"
  }

  if (chat === undefined) return <Text style={styles.empty}>Loading…</Text>;
  if (chat === null) {
    return (
      <View style={styles.flex}>
        <Text style={styles.empty}>Chat #{id} no longer exists.</Text>
        <Button label="← Back" onPress={onBack} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.chatHeader}>
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.chatName} numberOfLines={1}>
            {chat.name}
          </Text>
          <Text style={styles.meta}>row #{chat.id} in SQLite</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Text style={styles.meta}>I am (saved to DB):</Text>
        {Object.keys(parsed.stats.senders).map((name) => (
          <Button key={name} label={name} onPress={() => setMe(name)} filled={name === chat.my_name} small />
        ))}
      </ScrollView>

      <FlatList
        data={reversed}
        inverted
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <Bubble item={item} />}
      />
    </View>
  );
}

const Bubble = memo(function Bubble({ item }) {
  if (item.type === 'date') {
    return (
      <View style={styles.datePill}>
        <Text style={styles.meta}>{item.content}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.bubble, item.isMe ? styles.bubbleMine : styles.bubbleTheirs]}>
      {!item.isMe && <Text style={[styles.sender, { color: getColor(item.sender) }]}>{item.sender}</Text>}
      <Text style={styles.content}>{item.content}</Text>
      <Text style={styles.time}>{item.time}</Text>
    </View>
  );
});

function Button({ label, onPress, filled, small }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: filled ? PRIMARY : C.msgIn },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function makeSample(n) {
  return `01/0${(n % 9) + 1}/2025, 10:00 - Alex: Hi from sample chat ${n} 👋
01/0${(n % 9) + 1}/2025, 10:01 - Me: Hey Alex!
01/0${(n % 9) + 1}/2025, 10:02 - Alex: This chat lives in SQLite now
01/0${(n % 9) + 1}/2025, 10:03 - Me: Close the app and reopen —
it should still be here`;
}

// Try:
// - Add a "Rename" action: UPDATE chats SET name = ? WHERE id = ?.
// - Migration practice: bump DB_VERSION to 2 and add
//   `ALTER TABLE chats ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;`
//   in a `if (version === 1)` step. Show pinned chats first (ORDER BY pinned DESC, ...).
// - Search: SELECT ... WHERE raw_text LIKE ? with `%${query}%` as the PARAM (not in the SQL string).
// - Break it on purpose: build the INSERT with a template string and import a chat
//   named "Mom's chat". See why placeholders matter.

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: {
    flex: 1,
    backgroundColor: C.bgMain,
    paddingHorizontal: 14,
  },
  title: {
    color: C.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
  },
  subtitle: {
    color: C.textSecondary,
    fontSize: 13,
    marginTop: 2,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  buttonSmall: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  buttonText: {
    color: C.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  separator: {
    height: 1,
    backgroundColor: C.border,
    marginLeft: 62,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  chatName: {
    color: C.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  meta: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  empty: {
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 40,
  },
  hint: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginVertical: 8,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomColor: C.border,
    borderBottomWidth: 1,
  },
  back: {
    color: C.textPrimary,
    fontSize: 24,
  },
  chips: {
    gap: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  list: {
    paddingVertical: 10,
    gap: 4,
  },
  datePill: {
    alignSelf: 'center',
    backgroundColor: C.systemMsg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginVertical: 8,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 4,
    borderRadius: 8,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: C.msgOut,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: C.msgIn,
  },
  sender: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  content: {
    color: C.textPrimary,
    fontSize: 15,
  },
  time: {
    color: C.textSecondary,
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
});
