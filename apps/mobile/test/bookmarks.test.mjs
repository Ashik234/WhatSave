import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import {
  toggleBookmark, bookmarkedSeqs, listBookmarks, countBookmarks, removeBookmark,
} from '../src/db/bookmarks.js';

const msg = (seq, sender, content) => ({
  seq, kind: 'msg', sender, content, timeLabel: `10:0${seq}`, ts: 1000 + seq,
  mediaPath: null, mediaType: null, hasLink: false,
});

async function seed() {
  const db = openTestDb(); await initDb(db);
  const mk = async (name) => {
    const id = await chats.createChat(db, { sourceFilename: name });
    await insertMessages(db, id, [msg(0, 'A', `${name} zero`), msg(1, 'B', `${name} one`), msg(2, 'A', `${name} two`), msg(3, 'B', `${name} three`)]);
    await chats.finishChat(db, id, { name, chatDir: null, dateOrder: 'DMY', parserVersion: 2, messageCount: 4, mediaCount: 0, firstTs: 1000, lastTs: 1003, lastPreview: '' });
    return id;
  };
  return { db, a: await mk('A'), b: await mk('B') };
}

test('toggleBookmark turns a bookmark on, off and on again', async () => {
  const { db, a } = await seed();
  assert.equal(await toggleBookmark(db, a, 2), true);
  assert.deepEqual([...await bookmarkedSeqs(db, a)], [2]);
  assert.equal(await toggleBookmark(db, a, 2), false);
  assert.deepEqual([...await bookmarkedSeqs(db, a)], []);
  assert.equal(await toggleBookmark(db, a, 2), true);
  assert.equal(await countBookmarks(db, a), 1);
});

// The web keeps one global list of message ids, so a bookmark made in one
// chat shows up on the message with the same id in another chat.
test('bookmarks belong to their chat: same seq in another chat is not bookmarked', async () => {
  const { db, a, b } = await seed();
  await toggleBookmark(db, a, 1);
  assert.ok((await bookmarkedSeqs(db, a)).has(1));
  assert.equal((await bookmarkedSeqs(db, b)).size, 0);
  assert.deepEqual(await listBookmarks(db, b), []);
  assert.equal(await countBookmarks(db, b), 0);
});

test('listBookmarks: newest message first, with the message fields', async () => {
  const { db, a } = await seed();
  await toggleBookmark(db, a, 1);
  await toggleBookmark(db, a, 3);
  await toggleBookmark(db, a, 0);
  const list = await listBookmarks(db, a);
  assert.deepEqual(list.map((x) => x.seq), [3, 1, 0]);
  const first = list[0];
  assert.equal(first.sender, 'B');
  assert.equal(first.content, 'A three');
  assert.equal(first.timeLabel, '10:03');
  assert.equal(first.ts, 1003);
  assert.equal(first.mediaType, null);
  assert.equal(typeof first.createdAt, 'number');
});

test('removeBookmark removes one; removing a missing one is harmless', async () => {
  const { db, a } = await seed();
  await toggleBookmark(db, a, 1);
  await toggleBookmark(db, a, 2);
  await removeBookmark(db, a, 1);
  await removeBookmark(db, a, 99);
  assert.deepEqual([...await bookmarkedSeqs(db, a)], [2]);
});

test('deleting a chat deletes its bookmarks (cascade), not the other chat\'s', async () => {
  const { db, a, b } = await seed();
  await toggleBookmark(db, a, 1);
  await toggleBookmark(db, b, 1);
  await chats.deleteChat(db, a);
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM bookmarks WHERE chat_id = ?', [a])).n, 0);
  assert.equal(await countBookmarks(db, b), 1);
});
