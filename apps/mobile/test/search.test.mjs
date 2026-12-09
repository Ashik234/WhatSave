import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { searchMessages } from '../src/db/search.js';

async function seed() {
  const db = openTestDb(); await initDb(db);
  const mk = async (name, texts) => {
    const id = await chats.createChat(db, { sourceFilename: name });
    await insertMessages(db, id, [
      { seq: 0, kind: 'date', sender: null, content: 'hello-date', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false },
      ...texts.map((c, i) => ({ seq: i + 1, kind: 'msg', sender: 'A', content: c, timeLabel: '10:00', ts: 100 + i, mediaPath: null, mediaType: null, hasLink: false })),
    ]);
    await chats.finishChat(db, id, { name, chatDir: null, dateOrder: 'DMY', parserVersion: 2, messageCount: texts.length, mediaCount: 0, firstTs: 100, lastTs: 200, lastPreview: '' });
    return id;
  };
  const mom = await mk('Mom', ['Hello there', 'ok 100% sure', 'a"b and foo*', 'hi']);
  const work = await mk('Work', ['shell script', 'NOT now (later)']);
  return { db, mom, work };
}

test('substring match across chats, case-insensitive, with chat name', async () => {
  const { db } = await seed();
  const r = await searchMessages(db, 'ELL');
  assert.deepEqual(r.map((x) => [x.chatName, x.content]).sort(), [['Mom', 'Hello there'], ['Work', 'shell script']]);
});
test('chatId filter', async () => {
  const { db, work } = await seed();
  assert.deepEqual((await searchMessages(db, 'ell', { chatId: work })).map((x) => x.content), ['shell script']);
});
test('2 chars: LIKE inside one chat only, wildcards literal', async () => {
  const { db, mom } = await seed();
  assert.deepEqual((await searchMessages(db, 'hi', { chatId: mom })).map((x) => x.content), ['hi']);
  assert.deepEqual((await searchMessages(db, '0%', { chatId: mom })).map((x) => x.content), ['ok 100% sure']);
  assert.deepEqual(await searchMessages(db, 'hi'), []);
  assert.deepEqual(await searchMessages(db, 'h', { chatId: mom }), []);
});
test('FTS syntax is literal and never throws', async () => {
  const { db } = await seed();
  for (const q of ['a"b', 'foo*', 'NOT now', '(later)', '"""', '---', 'AND OR']) {
    await assert.doesNotReject(searchMessages(db, q));
  }
  assert.deepEqual((await searchMessages(db, 'a"b')).map((x) => x.content), ['a"b and foo*']);
});
test('date rows never match; deleted chat disappears from the index', async () => {
  const { db, mom } = await seed();
  assert.equal((await searchMessages(db, 'date')).length, 0);
  await chats.deleteChat(db, mom);
  assert.equal((await searchMessages(db, 'Hello')).length, 0);
  assert.equal((await db.getFirstAsync("SELECT COUNT(*) n FROM messages_fts WHERE messages_fts MATCH '\"Hello\"'")).n, 0);
});
