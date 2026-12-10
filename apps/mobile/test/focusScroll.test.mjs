import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldScrollToFocus } from '../src/chat/focusScroll.js';

// The state the chat screen sees, render by render.
const base = {
  loading: false,
  loaded: { seq: 40, position: 'top' }, // the window currently in `items`
  focusSeq: 40,
  focusPosition: 'top',
  focusIndex: 57,
  target: '40|n1',
  lastTarget: null,
};

test('first open at a hit: scrolls once the window for it is loaded', () => {
  assert.equal(shouldScrollToFocus(base), true);
});

test('does not scroll again for the same target', () => {
  assert.equal(shouldScrollToFocus({ ...base, lastTarget: '40|n1' }), false);
});

test('second jump, first render: old window still in items, so wait', () => {
  // setParams changed seq to 90. The hook has not started reloading yet:
  // loading is still false and focusIndex still points into the OLD window.
  const state = { ...base, focusSeq: 90, target: '90|n2', lastTarget: '40|n1' };
  assert.equal(shouldScrollToFocus(state), false);
});

test('second jump: scrolls when the new window is in', () => {
  const state = {
    ...base, loaded: { seq: 90, position: 'top' }, focusSeq: 90, focusIndex: 12,
    target: '90|n2', lastTarget: '40|n1',
  };
  assert.equal(shouldScrollToFocus(state), true);
});

test('same seq asked for at another position waits for that reload', () => {
  const state = { ...base, focusPosition: 'center', target: '40|n2', lastTarget: '40|n1' };
  assert.equal(shouldScrollToFocus(state), false);
});

test('same day jumped to again (same seq and position, new nonce) scrolls at once', () => {
  assert.equal(shouldScrollToFocus({ ...base, target: '40|n2', lastTarget: '40|n1' }), true);
});

test('never while loading, never without a focus index', () => {
  assert.equal(shouldScrollToFocus({ ...base, loading: true }), false);
  assert.equal(shouldScrollToFocus({ ...base, focusIndex: null }), false);
  assert.equal(shouldScrollToFocus({ ...base, loaded: null }), false);
});
