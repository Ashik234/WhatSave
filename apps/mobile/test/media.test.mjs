import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { listMedia, countMedia } from '../src/db/media.js';

const row = (seq, mediaType, mediaPath, content = 'x') => ({
  seq, kind: 'msg', sender: seq % 2 ? 'A' : 'B', content, timeLabel: '10:00', ts: 1000 + seq,
  mediaPath, mediaType, hasLink: false, hasMedia: mediaPath != null || content === '[Media omitted]',
});

async function seed() {
  const db = openTestDb(); await initDb(db);
  const chat = await chats.createChat(db, { sourceFilename: 'g' });
  await insertMessages(db, chat, [
    row(1, 'image', 'IMG-1.jpg', 'IMG-1.jpg (file attached)'),
    row(2, 'video', 'VID-1.mp4'),
    row(3, 'image', 'IMG-2.jpg'),
    row(4, 'audio', 'PTT-1.opus'),
    row(5, 'file', 'plan.pdf'),
    row(6, null, null, '[Media omitted]'), // media, but the file isn't in the export
    row(7, 'image', 'IMG-3.jpg'),
    row(8, null, null, 'just text'),
  ]);
  const other = await chats.createChat(db, { sourceFilename: 'o' });
  await insertMessages(db, other, [row(1, 'image', 'IMG-9.jpg')]);
  return { db, chat };
}
const seqs = (rows) => rows.map((r) => r.seq);

test('kinds: photos = image, videos = video, docs = file + audio; newest first', async () => {
  const { db, chat } = await seed();
  assert.deepEqual(seqs(await listMedia(db, chat, 'photos')), [7, 3, 1]);
  assert.deepEqual(seqs(await listMedia(db, chat, 'videos')), [2]);
  assert.deepEqual(seqs(await listMedia(db, chat, 'docs')), [5, 4]);
});

test('rows carry what the grid and viewer need', async () => {
  const { db, chat } = await seed();
  const [last] = await listMedia(db, chat, 'photos', { beforeSeq: 2 });
  assert.deepEqual(last, {
    seq: 1, mediaPath: 'IMG-1.jpg', mediaType: 'image', sender: 'A', ts: 1001,
    content: 'IMG-1.jpg (file attached)',
  });
});

test('paging by seq gives disjoint, newest-first pages until empty', async () => {
  const { db, chat } = await seed();
  const p1 = await listMedia(db, chat, 'photos', { limit: 2 });
  const p2 = await listMedia(db, chat, 'photos', { beforeSeq: p1.at(-1).seq, limit: 2 });
  const p3 = await listMedia(db, chat, 'photos', { beforeSeq: p2.at(-1).seq, limit: 2 });
  assert.deepEqual([seqs(p1), seqs(p2), seqs(p3)], [[7, 3], [1], []]);
});

test('media missing from the export never appears', async () => {
  const { db, chat } = await seed();
  const all = [
    ...await listMedia(db, chat, 'photos'),
    ...await listMedia(db, chat, 'videos'),
    ...await listMedia(db, chat, 'docs'),
  ];
  assert.ok(!all.some((r) => r.seq === 6 || r.mediaPath == null));
});

test('countMedia counts this chat per tab', async () => {
  const { db, chat } = await seed();
  assert.deepEqual(await countMedia(db, chat), { photos: 3, videos: 1, docs: 2 });
});

test('an unknown kind is a programming error', async () => {
  const { db, chat } = await seed();
  await assert.rejects(listMedia(db, chat, 'gifs'), /kind/);
});
