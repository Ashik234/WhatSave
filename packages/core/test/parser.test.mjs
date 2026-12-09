import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChatText, PARSER_VERSION } from '../src/index.js';

const msgs = (r) => r.messages.filter((m) => m.type === 'msg');

test('MDY file: ambiguous 3/4/24 is March 4', () => {
  const r = parseChatText('3/4/24, 9:00 AM - A: early\n3/15/24, 9:01 AM - A: mid');
  assert.equal(r.dateOrder, 'MDY');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 2, 4, 9, 0).getTime());
  assert.equal(msgs(r)[1].timestamp, new Date(2024, 2, 15, 9, 1).getTime());
});
test('DMY default: 03/04/2024 is 3 April', () => {
  const r = parseChatText('03/04/2024, 10:00 - A: hi');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 3, 3, 10, 0).getTime());
});
test('options.dateOrder overrides detection', () => {
  const r = parseChatText('03/04/2024, 10:00 - A: hi', '', 'Chat', {}, { dateOrder: 'MDY' });
  assert.equal(r.dateOrder, 'MDY');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 2, 4, 10, 0).getTime());
});
test('leading BOM does not hide the first message', () => {
  const r = parseChatText('\uFEFF12/05/2024, 09:15 - Mom: Hi\n12/05/2024, 09:16 - Me: Yo', 'Me');
  assert.equal(msgs(r).length, 2);
  assert.equal(msgs(r)[0].sender, 'Mom');
});
test('CRLF and multi-line messages', () => {
  const r = parseChatText('12/05/2024, 09:15 - Mom: a\r\nb\r\n12/05/2024, 09:16 - Me: c');
  assert.equal(msgs(r)[0].content, 'a\nb');
});
test('parser version is 2', () => assert.equal(PARSER_VERSION, 2));
