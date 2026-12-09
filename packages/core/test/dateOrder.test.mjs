import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDateOrder, parseChatText } from '../src/index.js';

test('first part > 12 → DMY', () => assert.equal(detectDateOrder('25/03/2024, 10:00 - A: hi'), 'DMY'));
test('second part > 12 anywhere → MDY', () =>
  assert.equal(detectDateOrder('3/4/24, 9:00 AM - A: x\n3/15/24, 9:01 AM - A: y'), 'MDY'));
test('4-digit first part → YMD', () => assert.equal(detectDateOrder('2024-03-04, 10:00 - A: hi'), 'YMD'));
test('only ambiguous dates → DMY', () => assert.equal(detectDateOrder('03/04/2024, 10:00 - A: hi'), 'DMY'));
test('bracketed iOS lines are read', () =>
  assert.equal(detectDateOrder('[3/15/24, 10:01:22 PM] A: x'), 'MDY'));
test('continuation lines are ignored', () =>
  assert.equal(detectDateOrder('03/04/2024, 10:00 - A: see 31/12 then\n13/13 nonsense'), 'DMY'));
test('a continuation line starting with a day-first date does not flip an MDY chat', () => {
  const text = '3/15/24, 9:00 PM - Ann: plans?\nBen replied:\n25/12/2024 works for the party\n3/16/24, 9:05 PM - Ben: ok';
  assert.equal(detectDateOrder(text), 'MDY');
  const { messages, dateOrder } = parseChatText(text);
  assert.equal(dateOrder, 'MDY');
  const first = new Date(messages.find((m) => m.type === 'msg').timestamp);
  assert.deepEqual([first.getFullYear(), first.getMonth() + 1, first.getDate()], [2024, 3, 15]);
});
