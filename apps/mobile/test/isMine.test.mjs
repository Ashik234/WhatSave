import test from 'node:test';
import assert from 'node:assert/strict';
import { isMine } from '../src/chat/isMine.js';

test('isMine', () => {
  assert.equal(isMine('You', ''), true);
  assert.equal(isMine('Mom', ''), false);
  assert.equal(isMine('me', 'Me'), true);
  assert.equal(isMine('Mom', 'Me'), false);
  assert.equal(isMine(null, ''), false);
});
