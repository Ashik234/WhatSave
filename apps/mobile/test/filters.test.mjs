import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_FILTERS, hasFilters, dayStart, dayEnd, filterChips, formatDay } from '../src/search/filters.js';

test('hasFilters: false for empty, true for each single filter', () => {
  assert.equal(hasFilters(EMPTY_FILTERS), false);
  assert.equal(hasFilters({}), false);
  for (const one of [{ sender: 'A' }, { from: 1 }, { to: 1 }, { media: true }, { links: true }]) {
    assert.equal(hasFilters({ ...EMPTY_FILTERS, ...one }), true, JSON.stringify(one));
  }
});

test('dayStart is local midnight and dayEnd the last ms of the same day', () => {
  const afternoon = new Date(2024, 4, 3, 15, 30);
  assert.equal(dayStart(afternoon), new Date(2024, 4, 3).getTime());
  assert.equal(dayEnd(afternoon) - dayStart(afternoon), 86_399_999);
  assert.equal(dayStart(afternoon.getTime()), dayStart(afternoon)); // ms works too
});

test('filterChips: one chip per active filter, in a fixed order', () => {
  assert.deepEqual(filterChips(EMPTY_FILTERS), []);
  const from = dayStart(new Date(2024, 4, 3));
  const to = dayEnd(new Date(2024, 4, 5));
  const f = { sender: 'Priya', from, to, media: true, links: true };
  assert.deepEqual(filterChips(f), [
    { key: 'sender', label: 'Priya' },
    { key: 'from', label: `From ${formatDay(from)}` },
    { key: 'to', label: `To ${formatDay(to)}` },
    { key: 'media', label: 'Media only' },
    { key: 'links', label: 'Links only' },
  ]);
});

test('removing a chip = setting its key back to the EMPTY_FILTERS value', () => {
  const f = { sender: 'Priya', from: 1, to: 2, media: true, links: true };
  for (const chip of filterChips(f)) {
    const after = filterChips({ ...f, [chip.key]: EMPTY_FILTERS[chip.key] });
    assert.equal(after.length, 4);
    assert.ok(!after.some((c) => c.key === chip.key));
  }
});
