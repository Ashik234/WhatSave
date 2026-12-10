import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { getChatStats } from '../src/db/stats.js';

const T = {
  jan15: new Date(2024, 0, 15, 21, 0).getTime(),
  jan20: new Date(2024, 0, 20, 9, 30).getTime(),
  mar3: new Date(2024, 2, 3, 21, 15).getTime(),
};
const row = (seq, sender, ts, extra = {}) => ({
  seq, kind: 'msg', sender, content: `m${seq}`, timeLabel: '10:00', ts,
  mediaPath: null, mediaType: null, hasLink: false, hasMedia: false, ...extra,
});

async function seed() {
  const db = openTestDb(); await initDb(db);
  const mk = async (name, rows) => {
    const id = await chats.createChat(db, { sourceFilename: name });
    await insertMessages(db, id, rows);
    return id;
  };
  const chat = await mk('Stats', [
    { seq: 0, kind: 'date', sender: null, content: '15/01/2024', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false },
    row(1, 'A', T.jan15, { hasMedia: true }),
    row(2, 'B', T.jan20, { hasLink: true }),
    // February: nothing. March:
    row(3, 'A', T.mar3, { hasMedia: true, hasLink: true }),
    row(4, 'A', null), // no timestamp: counted as a message, not in time buckets
  ]);
  // Another chat's messages must never leak into these numbers.
  await mk('Other', [row(0, 'Z', T.jan15, { hasMedia: true, hasLink: true })]);
  return { db, chat };
}

test('totals: messages, media and links of this chat only', async () => {
  const { db, chat } = await seed();
  const s = await getChatStats(db, chat);
  assert.equal(s.messages, 4);
  assert.equal(s.media, 2);
  assert.equal(s.links, 2);
});

test('senders: most messages first', async () => {
  const { db, chat } = await seed();
  assert.deepEqual((await getChatStats(db, chat)).senders, [{ sender: 'A', count: 3 }, { sender: 'B', count: 1 }]);
});

test('byMonth: first to last month, with empty months filled with 0', async () => {
  const { db, chat } = await seed();
  assert.deepEqual((await getChatStats(db, chat)).byMonth, [
    { month: '2024-01', count: 2 },
    { month: '2024-02', count: 0 },
    { month: '2024-03', count: 1 },
  ]);
});

test('byWeekday and byHour match JS local time, and skip rows without ts', async () => {
  const { db, chat } = await seed();
  const s = await getChatStats(db, chat);
  const weekday = Array(7).fill(0);
  const hour = Array(24).fill(0);
  for (const ts of [T.jan15, T.jan20, T.mar3]) {
    weekday[new Date(ts).getDay()] += 1;
    hour[new Date(ts).getHours()] += 1;
  }
  assert.deepEqual(s.byWeekday, weekday);
  assert.deepEqual(s.byHour, hour);
  assert.equal(s.byWeekday.reduce((a, b) => a + b, 0), 3); // the NULL-ts row is not there
});

test('an empty chat gives zeros, not nulls', async () => {
  const db = openTestDb(); await initDb(db);
  const id = await chats.createChat(db, { sourceFilename: 'empty' });
  const s = await getChatStats(db, id);
  assert.deepEqual(
    { messages: s.messages, media: s.media, links: s.links, senders: s.senders, byMonth: s.byMonth },
    { messages: 0, media: 0, links: 0, senders: [], byMonth: [] }
  );
  assert.deepEqual(s.byWeekday, Array(7).fill(0));
  assert.deepEqual(s.byHour, Array(24).fill(0));
});
