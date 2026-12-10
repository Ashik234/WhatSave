import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb, migrateTo, SCHEMA_VERSION } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { toMessageRow } from '../src/db/messages.js';
import { searchMessages } from '../src/db/search.js';

const columns = async (db, table) =>
  (await db.getAllAsync(`PRAGMA table_info(${table})`)).map((c) => c.name);
const indexes = async (db, table) =>
  (await db.getAllAsync(`PRAGMA index_list(${table})`)).map((i) => i.name);

test('fresh DB is at the latest version with every phase 2 table and column', async () => {
  const db = openTestDb();
  await initDb(db);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, SCHEMA_VERSION);
  assert.ok((await columns(db, 'messages')).includes('has_media'));
  assert.ok((await indexes(db, 'messages')).includes('messages_chat_ts'));
  assert.deepEqual(await columns(db, 'bookmarks'), ['chat_id', 'seq', 'created_at']);
  assert.deepEqual(await columns(db, 'saved_searches'),
    ['id', 'chat_id', 'name', 'query', 'filters', 'created_at']);
  assert.ok((await indexes(db, 'saved_searches')).includes('saved_searches_chat'));
});

test('v4 -> v5 backfills has_media for attachments missing from the export', async () => {
  const db = openTestDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrateTo(db, 4);
  const chatId = await chats.createChat(db, { sourceFilename: 'Old.txt' });
  // Phase 1 rows: no has_media flag was ever stored for them.
  const rows = [
    [0, 'msg', '📎 IMG-2.jpg', 0],
    [1, 'msg', 'just 📎 text', 0],
    [2, 'date', '📎 not a message', 0],
    [3, 'msg', 'IMG-1.jpg (file attached)', 1], // found by v2 already
  ];
  for (const [seq, kind, content, hasMedia] of rows) {
    await db.runAsync(
      `INSERT INTO messages (chat_id, seq, kind, sender, content, time_label, ts, media_path, media_type, has_link, has_media)
       VALUES (?, ?, ?, 'A', ?, '10:00', 1000, NULL, NULL, 0, ?)`,
      [chatId, seq, kind, content, hasMedia]
    );
  }

  await initDb(db);

  assert.ok((await db.getFirstAsync('PRAGMA user_version')).user_version >= 5);
  const flags = await db.getAllAsync('SELECT has_media FROM messages WHERE chat_id = ? ORDER BY seq', [chatId]);
  assert.deepEqual(flags.map((r) => r.has_media), [1, 0, 0, 1]);
});

test('v3 -> v4 upgrade adds saved_searches and keeps chats and bookmarks', async () => {
  const db = openTestDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrateTo(db, 3);
  assert.deepEqual(await columns(db, 'saved_searches'), []); // not there yet
  const chatId = await chats.createChat(db, { sourceFilename: 'Old.txt' });
  await db.runAsync('INSERT INTO bookmarks (chat_id, seq, created_at) VALUES (?, 4, 1)', [chatId]);

  await initDb(db);

  assert.ok((await db.getFirstAsync('PRAGMA user_version')).user_version >= 4);
  assert.deepEqual(await columns(db, 'saved_searches'),
    ['id', 'chat_id', 'name', 'query', 'filters', 'created_at']);
  assert.notEqual(await chats.getChat(db, chatId), null);
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM bookmarks')).n, 1);
});

test('v2 -> v3 upgrade adds the bookmarks table and keeps existing chats', async () => {
  const db = openTestDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrateTo(db, 2);
  assert.deepEqual(await columns(db, 'bookmarks'), []); // not there yet
  const chatId = await chats.createChat(db, { sourceFilename: 'Old.txt' });

  await initDb(db);

  assert.ok((await db.getFirstAsync('PRAGMA user_version')).user_version >= 3);
  assert.deepEqual(await columns(db, 'bookmarks'), ['chat_id', 'seq', 'created_at']);
  assert.notEqual(await chats.getChat(db, chatId), null);
});

// A phone that ran phase 1 has a v1 file with real chats in it. Build that
// state, then open it the way the app does (initDb) and check the upgrade.
test('v1 -> v2 upgrade backfills has_media and keeps search and deletes working', async () => {
  const db = openTestDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrateTo(db, 1);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, 1);

  const chatId = await chats.createChat(db, { sourceFilename: 'Old.txt' });
  // v1 has no has_media column, so these rows use v1's column list.
  const v1Rows = [
    [0, 'msg', 'A', 'IMG-1.jpg (file attached)', 'IMG-1.jpg'],
    [1, 'msg', 'A', '[Media omitted]', null],
    // File missing from the export: core's parser rewrites the text to
    // "📎 <name>" (parser.js), so "(file attached)" is gone. Only v5 finds it.
    [2, 'msg', 'B', '📎 IMG-2.jpg', null],
    [3, 'msg', 'B', 'hello', null],
    [4, 'date', null, '12/05/2024', null],
  ];
  for (const [seq, kind, sender, content, mediaPath] of v1Rows) {
    await db.runAsync(
      `INSERT INTO messages (chat_id, seq, kind, sender, content, time_label, ts, media_path, media_type, has_link)
       VALUES (?, ?, ?, ?, ?, '10:00', ?, ?, ?, 0)`,
      [chatId, seq, kind, sender, content, kind === 'msg' ? 1000 + seq : null, mediaPath, mediaPath ? 'image' : null]
    );
  }
  await chats.finishChat(db, chatId, {
    name: 'Old', chatDir: null, dateOrder: 'DMY', parserVersion: 2,
    messageCount: 4, mediaCount: 1, firstTs: 1000, lastTs: 1003, lastPreview: 'hello',
  });

  await initDb(db);

  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, SCHEMA_VERSION);
  const flags = await db.getAllAsync('SELECT has_media FROM messages WHERE chat_id = ? ORDER BY seq', [chatId]);
  assert.deepEqual(flags.map((r) => r.has_media), [1, 1, 1, 0, 0]);
  assert.deepEqual((await searchMessages(db, 'hello')).map((r) => r.content), ['hello']);

  await chats.deleteChat(db, chatId);
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM messages')).n, 0);
});

test('toMessageRow keeps the parser hasMedia flag when the file is not in the export', () => {
  const row = toMessageRow(
    { type: 'msg', sender: 'A', content: '[Media omitted]', time: '10:00', timestamp: 5, hasMedia: true },
    3, 'file:///chats/1'
  );
  assert.equal(row.hasMedia, true);
  assert.equal(row.mediaPath, null);
});

test('toMessageRow sets hasMedia when the file is in the export', () => {
  const row = toMessageRow(
    { type: 'msg', sender: 'A', content: 'IMG-1.jpg (file attached)', time: '10:00', timestamp: 5,
      mediaFile: { url: 'file:///chats/1/IMG-1.jpg' }, mediaType: 'image' },
    3, 'file:///chats/1'
  );
  assert.equal(row.hasMedia, true);
  assert.equal(row.mediaPath, 'IMG-1.jpg');
});
