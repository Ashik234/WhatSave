import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { makeTempFs } from './helpers/tempFs.mjs';
import { initDb } from '../src/db/schema.js';
import { getChat, getSenderStats } from '../src/db/chats.js';
import { getLatestPage } from '../src/db/messages.js';
import { importChat } from '../src/import/importChat.js';
import { SAMPLE_CHAT_FILENAME, SAMPLE_CHAT_TEXT, SAMPLE_MEDIA_NAMES } from '../src/sample/sampleChatText.js';

test('sample chat imports with every media file linked', async () => {
  const db = openTestDb(); await initDb(db);
  const fs = await makeTempFs();
  const files = [{ uri: await fs.writeTestFile(fs.join(fs.tmp, SAMPLE_CHAT_FILENAME), SAMPLE_CHAT_TEXT), name: SAMPLE_CHAT_FILENAME }];
  for (const name of SAMPLE_MEDIA_NAMES) {
    files.push({ uri: await fs.writeTestFile(fs.join(fs.tmp, name), 'x'), name });
  }
  const { chatId } = await importChat({ db, fs, unzip: null, files });
  const chat = await getChat(db, chatId);

  assert.equal(chat.name, 'Goa Trip');
  assert.equal(chat.dateOrder, 'DMY');
  assert.equal(chat.mediaCount, SAMPLE_MEDIA_NAMES.length);
  assert.ok(chat.messageCount >= 50, `only ${chat.messageCount} messages`);
  assert.deepEqual((await getSenderStats(db, chatId)).map((s) => s.sender).sort(), ['Alex', 'Meera', 'Priya', 'Rahul']);

  const types = new Set((await getLatestPage(db, chatId, 500)).map((m) => m.mediaType).filter(Boolean));
  assert.deepEqual([...types].sort(), ['audio', 'file', 'image', 'video']);
});
