import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { saveSearch, listSavedSearches, deleteSavedSearch } from '../src/db/savedSearches.js';
import { pushHistory } from '../src/search/historyList.js';
import { EMPTY_FILTERS } from '../src/search/filters.js';

// ---- pushHistory (pure) ----

test('pushHistory puts the newest query first', () => {
  assert.deepEqual(pushHistory(['b', 'a'].map((x) => x + 'xx'), 'cxx'), ['cxx', 'bxx', 'axx']);
});

test('pushHistory trims, and ignores queries under 2 characters', () => {
  assert.deepEqual(pushHistory(['goa'], '  beach  '), ['beach', 'goa']);
  assert.deepEqual(pushHistory(['goa'], ' x '), ['goa']);
  assert.deepEqual(pushHistory(['goa'], '   '), ['goa']);
});

test('pushHistory moves a repeat to the front, case-insensitive, keeping the new spelling', () => {
  assert.deepEqual(pushHistory(['beach', 'Goa', 'party'], 'GOA'), ['GOA', 'beach', 'party']);
});

test('pushHistory caps the list at max', () => {
  const ten = Array.from({ length: 10 }, (_, i) => `q${i}`);
  const out = pushHistory(ten, 'new');
  assert.equal(out.length, 10);
  assert.equal(out[0], 'new');
  assert.equal(out.includes('q9'), false);
  assert.deepEqual(pushHistory(['aa', 'bb', 'cc'], 'dd', 2), ['dd', 'aa']);
});

test('pushHistory does not change the list it was given', () => {
  const list = Object.freeze(['aa', 'bb']);
  pushHistory(list, 'bb');
  assert.deepEqual(list, ['aa', 'bb']);
});

// ---- saved searches (database) ----

async function seed() {
  const db = openTestDb(); await initDb(db);
  const goa = await chats.createChat(db, { sourceFilename: 'goa' });
  const work = await chats.createChat(db, { sourceFilename: 'work' });
  return { db, goa, work };
}

test('save, list, delete round-trip with filters as objects', async () => {
  const { db, goa } = await seed();
  const filters = { ...EMPTY_FILTERS, media: true, from: 1000, sender: 'Asha' };
  const id = await saveSearch(db, { chatId: goa, name: 'Goa photos', query: 'beach', filters });
  assert.equal(typeof id, 'number');

  const [s] = await listSavedSearches(db, goa);
  assert.equal(s.id, id);
  assert.equal(s.chatId, goa);
  assert.equal(s.name, 'Goa photos');
  assert.equal(s.query, 'beach');
  assert.deepEqual(s.filters, filters);
  assert.equal(typeof s.createdAt, 'number');

  await deleteSavedSearch(db, id);
  assert.deepEqual(await listSavedSearches(db, goa), []);
});

test('scope: one chat sees only its own; null sees only the all-chats ones', async () => {
  const { db, goa, work } = await seed();
  await saveSearch(db, { chatId: goa, name: 'in goa', query: 'beach', filters: EMPTY_FILTERS });
  await saveSearch(db, { chatId: work, name: 'in work', query: 'deadline', filters: EMPTY_FILTERS });
  await saveSearch(db, { chatId: null, name: 'everywhere', query: 'birthday', filters: EMPTY_FILTERS });

  assert.deepEqual((await listSavedSearches(db, goa)).map((s) => s.name), ['in goa']);
  assert.deepEqual((await listSavedSearches(db, work)).map((s) => s.name), ['in work']);
  assert.deepEqual((await listSavedSearches(db, null)).map((s) => s.name), ['everywhere']);
});

test('newest saved search first', async () => {
  const { db } = await seed();
  await saveSearch(db, { chatId: null, name: 'first', query: 'aa', filters: EMPTY_FILTERS });
  await saveSearch(db, { chatId: null, name: 'second', query: 'bb', filters: EMPTY_FILTERS });
  assert.deepEqual((await listSavedSearches(db, null)).map((s) => s.name), ['second', 'first']);
});

test('an older row missing filter keys gets them from EMPTY_FILTERS', async () => {
  const { db, goa } = await seed();
  await db.runAsync(
    `INSERT INTO saved_searches (chat_id, name, query, filters, created_at) VALUES (?, 'old', 'x', '{"media":true}', 1)`,
    [goa]
  );
  const [s] = await listSavedSearches(db, goa);
  assert.deepEqual(s.filters, { ...EMPTY_FILTERS, media: true });
});

test('unreadable filters JSON falls back to no filters instead of failing the list', async () => {
  const { db, goa } = await seed();
  await db.runAsync(
    `INSERT INTO saved_searches (chat_id, name, query, filters, created_at) VALUES (?, 'broken', 'x', '{not json', 1)`,
    [goa]
  );
  const [s] = await listSavedSearches(db, goa);
  assert.equal(s.name, 'broken');
  assert.deepEqual(s.filters, EMPTY_FILTERS);
});

test('deleting a chat removes its saved searches, not the others', async () => {
  const { db, goa } = await seed();
  await saveSearch(db, { chatId: goa, name: 'in goa', query: 'beach', filters: EMPTY_FILTERS });
  await saveSearch(db, { chatId: null, name: 'everywhere', query: 'birthday', filters: EMPTY_FILTERS });

  await chats.deleteChat(db, goa);

  assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM saved_searches WHERE chat_id IS NOT NULL')).n, 0);
  assert.deepEqual((await listSavedSearches(db, null)).map((s) => s.name), ['everywhere']);
});
