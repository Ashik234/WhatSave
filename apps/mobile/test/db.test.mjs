import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb, SCHEMA_VERSION } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import * as messages from '../src/db/messages.js';

async function fresh() { const db = openTestDb(); await initDb(db); return db; }
const rows = (n) => Array.from({ length: n }, (_, i) =>
  ({ seq: i, kind: 'msg', sender: i % 2 ? 'A' : 'B', content: `m${i}`, timeLabel: '10:00', ts: 1000 + i, mediaPath: null, mediaType: null, hasLink: false }));

test('initDb sets user_version and is idempotent', async () => {
  const db = await fresh(); await initDb(db);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, SCHEMA_VERSION);
});
test('listChats hides importing chats, orders by last activity', async () => {
  const db = await fresh();
  const a = await chats.createChat(db, { sourceFilename: 'a.txt' });
  const b = await chats.createChat(db, { sourceFilename: 'b.txt' });
  await chats.createChat(db, { sourceFilename: 'c.txt' }); // stays importing
  await chats.finishChat(db, a, { name: 'A', chatDir: 'd/a', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 1, lastTs: 10, lastPreview: 'x' });
  await chats.finishChat(db, b, { name: 'B', chatDir: 'd/b', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 1, lastTs: 20, lastPreview: 'y' });
  assert.deepEqual((await chats.listChats(db)).map((c) => c.name), ['B', 'A']);
});
test('insertMessages batches and reports progress', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  const calls = [];
  const n = await messages.insertMessages(db, id, rows(1200), { batchSize: 500, onProgress: (d, t) => calls.push([d, t]) });
  assert.equal(n, 1200);
  assert.deepEqual(calls, [[500, 1200], [1000, 1200], [1200, 1200]]);
});
test('paging returns newest first', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  await messages.insertMessages(db, id, rows(1200));
  const latest = await messages.getLatestPage(db, id, 200);
  assert.equal(latest[0].seq, 1199); assert.equal(latest.at(-1).seq, 1000);
  const older = await messages.getOlderPage(db, id, 1000, 200);
  assert.equal(older[0].seq, 999); assert.equal(older.at(-1).seq, 800);
  const newer = await messages.getNewerPage(db, id, 800, 3);
  assert.deepEqual(newer.map((r) => r.seq), [803, 802, 801]);
  const win = await messages.getWindowAround(db, id, 600, 50);
  assert.equal(win[0].seq, 650); assert.equal(win.at(-1).seq, 550);
});
test('deleteChat cascades after initDb runs again (PRAGMAs re-applied every open)', async () => {
  const db = await fresh(); await initDb(db);
  const id = await chats.createChat(db, { sourceFilename: 'a' });
  await chats.finishChat(db, id, { name: 'A', chatDir: 'd/a', dateOrder: 'DMY', parserVersion: 2, messageCount: 3, mediaCount: 0, firstTs: 1, lastTs: 2, lastPreview: '' });
  await messages.insertMessages(db, id, rows(3));
  assert.equal(await chats.deleteChat(db, id), 'd/a');
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) n FROM messages')).n, 0);
});
test('deleteStaleImports removes importing chats and returns their dirs', async () => {
  const db = await fresh();
  const id = await chats.createChat(db, { sourceFilename: 'a' });
  await db.runAsync('UPDATE chats SET chat_dir = ? WHERE id = ?', ['d/x', id]);
  assert.deepEqual(await chats.deleteStaleImports(db), ['d/x']);
  assert.equal(await chats.getChat(db, id), null);
});
test('toMessageRow maps parser output', () => {
  const row = messages.toMessageRow(
    { type: 'msg', sender: 'A', content: 'IMG-1.jpg (file attached)', time: '10:00', timestamp: 5,
      mediaFile: { url: 'file:///docs/chats/7/media/IMG-1.jpg', type: 'image' }, mediaType: 'image', links: [] },
    4, 'file:///docs/chats/7');
  assert.equal(row.mediaPath, 'media/IMG-1.jpg'); assert.equal(row.kind, 'msg'); assert.equal(row.hasLink, false);
  assert.deepEqual(messages.toMessageRow({ type: 'date', content: '12/05/2024', id: 'sys-0' }, 0, 'x'),
    { seq: 0, kind: 'date', sender: null, content: '12/05/2024', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false, hasMedia: false });
});
test('getSenderStats and setMyName', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  await messages.insertMessages(db, id, rows(3)); // B, A, B
  assert.deepEqual(await chats.getSenderStats(db, id), [{ sender: 'B', count: 2 }, { sender: 'A', count: 1 }]);
  await chats.setMyName(db, id, 'A');
  assert.equal((await chats.getChat(db, id)).myName, 'A');
});
test('getTsRange spans ready chats only; nulls when there are none', async () => {
  const db = await fresh();
  assert.deepEqual(await chats.getTsRange(db), { minTs: null, maxTs: null });
  const a = await chats.createChat(db, { sourceFilename: 'a' });
  const b = await chats.createChat(db, { sourceFilename: 'b' });
  const c = await chats.createChat(db, { sourceFilename: 'c' });
  await db.runAsync('UPDATE chats SET first_ts = 1, last_ts = 9999 WHERE id = ?', [c]); // still importing
  await chats.finishChat(db, a, { name: 'A', chatDir: 'd/a', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 100, lastTs: 300, lastPreview: '' });
  await chats.finishChat(db, b, { name: 'B', chatDir: 'd/b', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 50, lastTs: 200, lastPreview: '' });
  assert.deepEqual(await chats.getTsRange(db), { minTs: 50, maxTs: 300 });
});
test('insertMessages stores hasMedia and paging returns it', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  const [plain, media] = rows(2);
  await messages.insertMessages(db, id, [plain, { ...media, hasMedia: true }]);
  const page = await messages.getLatestPage(db, id, 10);
  assert.deepEqual(page.map((r) => [r.seq, r.hasMedia]), [[1, true], [0, false]]);
});
