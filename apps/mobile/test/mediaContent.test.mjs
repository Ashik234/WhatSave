import test from 'node:test';
import assert from 'node:assert/strict';
import { splitMediaContent, formatBytes, formatDuration } from '../src/chat/mediaContent.js';

test('splitMediaContent separates the attachment line from the caption', () => {
  assert.deepEqual(splitMediaContent('IMG-1.jpg (file attached)\nNice view'), { fileName: 'IMG-1.jpg', caption: 'Nice view' });
  assert.deepEqual(splitMediaContent('IMG-1.jpg (file attached)'), { fileName: 'IMG-1.jpg', caption: '' });
  assert.deepEqual(splitMediaContent('Goa itinerary.pdf (file attached)\nGoa itinerary.pdf'), { fileName: 'Goa itinerary.pdf', caption: 'Goa itinerary.pdf' });
  assert.deepEqual(splitMediaContent('PTT-20240101-WA0001.opus'), { fileName: 'PTT-20240101-WA0001.opus', caption: '' });
  assert.deepEqual(splitMediaContent('hello there'), { fileName: null, caption: 'hello there' });
  assert.deepEqual(splitMediaContent('[Media omitted]'), { fileName: null, caption: '[Media omitted]' });
});

test('formatBytes and formatDuration', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2 KB');
  assert.equal(formatBytes(1572864), '1.5 MB');
  assert.equal(formatBytes(null), '');
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65.4), '1:05');
  assert.equal(formatDuration(NaN), '0:00');
});
