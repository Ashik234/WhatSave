import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { searchMessages, buildSearchQuery } from '../src/db/search.js';
import { EMPTY_FILTERS, dayStart, dayEnd } from '../src/search/filters.js';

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

// ---- Phase 2: filters -------------------------------------------------------
// A separate seed so the phase 1 tests above keep their exact results.
// Trip has two senders, media with and without a file, a link, and messages
// on three days, including one at the exact first and last ms of 3 May.
const MAY1 = new Date(2024, 4, 1);
const MAY2 = new Date(2024, 4, 2);
const MAY3 = new Date(2024, 4, 3);
const at = (day, h) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h).getTime();

async function seedFiltered() {
  const db = openTestDb(); await initDb(db);
  const msg = (seq, sender, content, ts, extra = {}) => ({
    seq, kind: 'msg', sender, content, timeLabel: '10:00', ts,
    mediaPath: null, mediaType: null, hasLink: false, hasMedia: false, ...extra,
  });
  const mk = async (name, rows) => {
    const id = await chats.createChat(db, { sourceFilename: name });
    await insertMessages(db, id, [
      { seq: 0, kind: 'date', sender: null, content: 'beach-date', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false },
      ...rows,
    ]);
    await chats.finishChat(db, id, { name, chatDir: null, dateOrder: 'DMY', parserVersion: 2, messageCount: rows.length, mediaCount: 0, firstTs: rows[0].ts, lastTs: rows.at(-1).ts, lastPreview: '' });
    return id;
  };
  const trip = await mk('Trip', [
    msg(1, 'A', 'photo from the beach', at(MAY1, 10), { hasMedia: true, mediaPath: 'IMG-1.jpg', mediaType: 'image' }),
    msg(2, 'B', 'beach link https://x.com', at(MAY1, 12), { hasLink: true }),
    msg(3, 'A', 'see beach plan', at(MAY2, 9)),
    msg(4, 'B', '[Media omitted]', at(MAY2, 10), { hasMedia: true }),
    msg(5, 'B', 'bye', dayStart(MAY3)),
    msg(6, 'A', 'last beach call', dayEnd(MAY3)),
  ]);
  const other = await mk('Other', [
    msg(1, 'C', 'other beach video', at(MAY2, 11), { hasMedia: true }),
  ]);
  return { db, trip, other };
}
const contents = (rows) => rows.map((r) => r.content);

test('filters: each one alone with a 3-letter query', async () => {
  const { db, trip } = await seedFiltered();
  const run = (filters) => searchMessages(db, 'bea', { chatId: trip, filters });
  assert.deepEqual(contents(await run({ sender: 'B' })), ['beach link https://x.com']);
  assert.deepEqual(contents(await run({ from: dayStart(MAY2) })), ['last beach call', 'see beach plan']);
  assert.deepEqual(contents(await run({ to: dayEnd(MAY1) })), ['beach link https://x.com', 'photo from the beach']);
  assert.deepEqual(contents(await run({ media: true })), ['photo from the beach']);
  assert.deepEqual(contents(await run({ links: true })), ['beach link https://x.com']);
});

test('filters: empty query + media lists media rows newest first, in a chat and across chats', async () => {
  const { db, trip } = await seedFiltered();
  assert.deepEqual(contents(await searchMessages(db, '', { chatId: trip, filters: { media: true } })),
    ['[Media omitted]', 'photo from the beach']);
  assert.deepEqual(contents(await searchMessages(db, '', { filters: { media: true } })),
    ['other beach video', '[Media omitted]', 'photo from the beach']);
});

test('filters: empty query with no filters finds nothing', async () => {
  const { db, trip } = await seedFiltered();
  assert.deepEqual(await searchMessages(db, '', { chatId: trip }), []);
  assert.deepEqual(await searchMessages(db, '', { chatId: trip, filters: EMPTY_FILTERS }), []);
  assert.equal(buildSearchQuery('', { chatId: trip }), null);
});

test('filters: 2-letter query inside a chat uses LIKE and still honours filters', async () => {
  const { db, trip } = await seedFiltered();
  const built = buildSearchQuery('be', { chatId: trip, filters: { sender: 'A', media: true } });
  assert.match(built.sql, /LIKE/);
  assert.doesNotMatch(built.sql, /MATCH/);
  assert.deepEqual(contents(await searchMessages(db, 'be', { chatId: trip, filters: { sender: 'A', media: true } })),
    ['photo from the beach']);
  assert.deepEqual(contents(await searchMessages(db, 'be', { chatId: trip, filters: { links: true } })),
    ['beach link https://x.com']);
});

test('filters: from and to are inclusive at both ends', async () => {
  const { db, trip } = await seedFiltered();
  const filters = { from: dayStart(MAY3), to: dayEnd(MAY3) };
  assert.deepEqual(contents(await searchMessages(db, '', { chatId: trip, filters })), ['last beach call', 'bye']);
});

test('filters: hostile text combined with filters never throws', async () => {
  const { db, trip } = await seedFiltered();
  for (const q of ['a"b', 'foo*', 'NOT now', '100%', 'a_', '"""']) {
    await assert.doesNotReject(searchMessages(db, q, { filters: { media: true } }), q);
    await assert.doesNotReject(searchMessages(db, q, { chatId: trip, filters: { media: true, sender: 'x"y' } }), q);
  }
  assert.deepEqual(await searchMessages(db, '100%', { chatId: trip, filters: { media: true } }), []);
});

test('buildSearchQuery: text too short for its scope returns null', () => {
  assert.equal(buildSearchQuery('x', {}), null);
  assert.equal(buildSearchQuery('ab', {}), null); // 2 letters need a chat
  assert.equal(buildSearchQuery('x', { chatId: 1, filters: { media: true } }), null);
});
