import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDateOrder } from '../src/index.js';

test('first part > 12 → DMY', () => assert.equal(detectDateOrder('25/03/2024, 10:00 - A: hi'), 'DMY'));
test('second part > 12 anywhere → MDY', () =>
  assert.equal(detectDateOrder('3/4/24, 9:00 AM - A: x\n3/15/24, 9:01 AM - A: y'), 'MDY'));
test('4-digit first part → YMD', () => assert.equal(detectDateOrder('2024-03-04, 10:00 - A: hi'), 'YMD'));
test('only ambiguous dates → DMY', () => assert.equal(detectDateOrder('03/04/2024, 10:00 - A: hi'), 'DMY'));
test('bracketed iOS lines are read', () =>
  assert.equal(detectDateOrder('[3/15/24, 10:01:22 PM] A: x'), 'MDY'));
test('continuation lines are ignored', () =>
  assert.equal(detectDateOrder('03/04/2024, 10:00 - A: see 31/12 then\n13/13 nonsense'), 'DMY'));
