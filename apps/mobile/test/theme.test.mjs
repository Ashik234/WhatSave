import test from 'node:test';
import assert from 'node:assert/strict';
import { remToDp, toRNStyle, bubbleShape, resolveMode } from '../src/theme/units.js';

test('remToDp converts CSS lengths to dp numbers', () => {
  assert.equal(remToDp('0.5rem'), 8);
  assert.equal(remToDp('1.125rem'), 18);
  assert.equal(remToDp('0'), 0);
  assert.equal(remToDp('4px'), 4);
  assert.equal(remToDp(12), 12);
  assert.equal(remToDp('abc'), 0);
});

test('toRNStyle converts lengths and keeps other values', () => {
  assert.deepEqual(
    toRNStyle({ borderRadius: '0.5rem', borderTopRightRadius: '0', color: '#fff' }),
    { borderRadius: 8, borderTopRightRadius: 0, color: '#fff' });
});

test('bubbleShape uses the core bubble styles', () => {
  assert.deepEqual(bubbleShape('ios', true), { borderRadius: 18, borderBottomRightRadius: 4 });
  assert.deepEqual(bubbleShape('ios', false), { borderRadius: 18, borderBottomLeftRadius: 4 });
  assert.deepEqual(bubbleShape('nope', true), { borderRadius: 8, borderTopRightRadius: 0 });
});

test('resolveMode', () => {
  assert.equal(resolveMode('system', 'light'), 'light');
  assert.equal(resolveMode('system', 'dark'), 'dark');
  assert.equal(resolveMode('system', null), 'dark');
  assert.equal(resolveMode('light', 'dark'), 'light');
  assert.equal(resolveMode('dark', 'light'), 'dark');
});
