import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizeMessage as t } from '../src/index.js';
const seg = (text, o = {}) => ({ text, bold: false, href: null, highlight: false, ...o });

test('plain', () => assert.deepEqual(t('hi'), [seg('hi')]));
test('bold', () => assert.deepEqual(t('*big* deal'), [seg('big', { bold: true }), seg(' deal')]));
test('unclosed star stays literal', () => assert.deepEqual(t('5 * 3'), [seg('5 * 3')]));
test('link', () =>
  assert.deepEqual(t('see https://a.com/x ok'), [seg('see '), seg('https://a.com/x', { href: 'https://a.com/x' }), seg(' ok')]));
test('highlight is case-insensitive, all matches', () =>
  assert.deepEqual(t('Hello hello', 'ELL'), [
    seg('H'), seg('ell', { highlight: true }), seg('o h'), seg('ell', { highlight: true }), seg('o'),
  ]));
test('highlight inside bold keeps bold', () =>
  assert.deepEqual(t('*hello*', 'ell'), [
    seg('h', { bold: true }), seg('ell', { bold: true, highlight: true }), seg('o', { bold: true }),
  ]));
test('query under 2 chars → no highlight', () => assert.deepEqual(t('hello', 'e'), [seg('hello')]));
test('regex characters in query are literal', () =>
  assert.deepEqual(t('a.b axb', 'a.b'), [seg('a.b', { highlight: true }), seg(' axb')]));
test('empty text', () => assert.deepEqual(t(''), []));
