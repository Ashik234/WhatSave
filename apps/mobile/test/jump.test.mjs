import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { findSeqForDay } from '../src/db/jump.js';
import { dayStart } from '../src/search/filters.js';

const DAY1 = new Date(2024, 4, 1);
const DAY2 = new Date(2024, 4, 2);
const DAY3 = new Date(2024, 4, 3);
const at = (day, h) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h).getTime();

const date = (seq, label) => ({ seq, kind: 'date', sender: null, content: label, timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false });
const msg = (seq, ts) => ({ seq, kind: 'msg', sender: 'A', content: `m${seq}`, timeLabel: '10:00', ts, mediaPath: null, mediaType: null, hasLink: false });

// Day 1: seq 0 date, 1-2 msgs. Day 2: nothing. Day 3: seq 3 date, 4 msg.
// seq 5: a message without a timestamp (a system line), after everything.
async function seed() {
  const db = openTestDb(); await initDb(db);
  const id = await chats.createChat(db, { sourceFilename: 'j' });
  await insertMessages(db, id, [
    date(0, '01/05/2024'), msg(1, at(DAY1, 10)), msg(2, at(DAY1, 11)),
    date(3, '03/05/2024'), msg(4, at(DAY3, 9)),
    msg(5, null),
  ]);
  return { db, id };
}

test('a day with messages opens at its date row, exact', async () => {
  const { db, id } = await seed();
  assert.deepEqual(await findSeqForDay(db, id, dayStart(DAY1)), { seq: 0, ts: at(DAY1, 10), exact: true });
});

test('a day without messages opens at the next day that has some, not exact', async () => {
  const { db, id } = await seed();
  assert.deepEqual(await findSeqForDay(db, id, dayStart(DAY2)), { seq: 3, ts: at(DAY3, 9), exact: false });
});

test('a day before the first message opens at the first day, not exact', async () => {
  const { db, id } = await seed();
  const before = dayStart(new Date(2024, 3, 30));
  assert.deepEqual(await findSeqForDay(db, id, before), { seq: 0, ts: at(DAY1, 10), exact: false });
});

test('a day after the last message opens at the last timestamped message itself, not exact', async () => {
  const { db, id } = await seed();
  const after = dayStart(new Date(2024, 4, 10));
  // seq 5 has no ts; seq 4 is the last timestamped one (its date row is NOT used here).
  assert.deepEqual(await findSeqForDay(db, id, after), { seq: 4, ts: at(DAY3, 9), exact: false });
});

test('a chat with no timestamped messages gives null', async () => {
  const db = openTestDb(); await initDb(db);
  const empty = await chats.createChat(db, { sourceFilename: 'e' });
  assert.equal(await findSeqForDay(db, empty, dayStart(DAY1)), null);
  const noTs = await chats.createChat(db, { sourceFilename: 'n' });
  await insertMessages(db, noTs, [date(0, 'x'), msg(1, null)]);
  assert.equal(await findSeqForDay(db, noTs, dayStart(DAY1)), null);
});
