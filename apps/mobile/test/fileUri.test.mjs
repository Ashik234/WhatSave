import test from 'node:test';
import assert from 'node:assert/strict';
import { toFileUri, childUri } from '../src/import/fileUri.js';

// Names WhatsApp gives exports (contact / group names) and documents.
const NAMES = [
  'WhatsApp Chat with John [Work].zip',
  'Mom | Home.txt',
  '100% Gang.zip',
  'Team #1.zip',
  'What? Why.txt',
  'Ünï 😀.txt',
  'plain.txt',
];
const DIR = '/data/user/0/io.github.ashik234.whatsave/cache';

// Only unreserved characters, "/" and %XX escapes may appear in the path:
// java.net.URI (used by expo-file-system on Android) rejects [ ] | and a
// bare %, and # / ? would cut the path short.
const SAFE_PATH = /^(?:[A-Za-z0-9\-_.!~*'()/]|%[0-9A-F]{2})*$/;

test('toFileUri encodes a raw shared path so it round-trips', () => {
  for (const name of NAMES) {
    const raw = `${DIR}/${name}`;
    for (const input of [raw, `file://${raw}`]) {
      const uri = toFileUri(input);
      assert.ok(uri.startsWith('file:///data/'), uri);
      const path = uri.slice('file://'.length);
      assert.match(path, SAFE_PATH, `unsafe characters in ${uri}`);
      assert.equal(decodeURIComponent(new URL(uri).pathname), raw);
    }
  }
});

test('toFileUri leaves content:// URIs alone', () => {
  const c = 'content://com.whatsapp.provider.media/item/123';
  assert.equal(toFileUri(c), c);
});

test('childUri encodes each name segment and keeps folders', () => {
  const dir = 'file:///data/user/0/x/files/chats/7/';
  for (const name of NAMES) {
    const uri = childUri(dir, 'media', name);
    assert.ok(uri.startsWith('file:///data/user/0/x/files/chats/7/media/'), uri);
    assert.match(uri.slice('file://'.length), SAFE_PATH, `unsafe characters in ${uri}`);
    assert.equal(decodeURIComponent(new URL(uri).pathname), `/data/user/0/x/files/chats/7/media/${name}`);
  }
  // A relative path with folders (from a zip listing) is split on "/".
  assert.equal(childUri('file:///a', 'sub/Team #1.jpg'), 'file:///a/sub/Team%20%231.jpg');
  assert.equal(childUri('file:///a/', '7'), 'file:///a/7');
});
