import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { makeTempFs } from './helpers/tempFs.mjs';
import { initDb } from '../src/db/schema.js';
import { getChat, listChats } from '../src/db/chats.js';
import { getLatestPage } from '../src/db/messages.js';
import { importChat, ImportError } from '../src/import/importChat.js';
import { isZip, pickChatTxt } from '../src/import/detect.js';

const CHAT = '12/05/2024, 09:15 - Mom: Hi\n12/05/2024, 09:16 - Mom: IMG-1.jpg (file attached)\n12/05/2024, 09:17 - Me: nice';
async function setup() { const db = openTestDb(); await initDb(db); const fs = await makeTempFs(); return { db, fs }; }
const fakeUnzip = (fs, entries) => async (_zip, dest) => { for (const [p, c] of Object.entries(entries)) await fs.writeTestFile(fs.join(dest, p), c); };

test('single .txt share', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'WhatsApp Chat with Mom.txt'), CHAT);
  const { chatId } = await importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'WhatsApp Chat with Mom.txt', mimeType: 'text/plain' }] });
  const chat = await getChat(db, chatId);
  assert.equal(chat.name, 'Mom'); assert.equal(chat.status, 'ready'); assert.equal(chat.messageCount, 3);
  assert.equal(await fs.readText(fs.join(chat.chatDir, 'chat.txt')), CHAT);
});
test('zip with nested media, __MACOSX and an extra .txt', async () => {
  const { db, fs } = await setup();
  const zip = await fs.writeTestFile(fs.join(fs.tmp, 'export.bin'), 'PK\u0003\u0004rest');
  const unzip = fakeUnzip(fs, { '_chat.txt': CHAT, 'media/IMG-1.jpg': 'jpg', 'DOC-notes.txt': 'not chat', '__MACOSX/._chat.txt': 'junk' });
  // no .zip name: detected by PK header
  const { chatId } = await importChat({ db, fs, unzip, files: [{ uri: zip, name: 'WhatsApp Chat with Mom', mimeType: 'application/octet-stream' }] });
  const page = await getLatestPage(db, chatId, 10);
  const img = page.find((m) => m.mediaType === 'image');
  assert.equal(img.mediaPath, 'media/IMG-1.jpg');
  assert.equal((await getChat(db, chatId)).mediaCount >= 1, true);
});
test('multi-file share: txt + media copied and linked', async () => {
  const { db, fs } = await setup();
  const t = await fs.writeTestFile(fs.join(fs.tmp, 'WhatsApp Chat with Mom.txt'), CHAT);
  const j = await fs.writeTestFile(fs.join(fs.tmp, 'IMG-1.jpg'), 'jpg');
  const { chatId } = await importChat({ db, fs, unzip: null, files: [{ uri: t, name: 'WhatsApp Chat with Mom.txt' }, { uri: j, name: 'IMG-1.jpg' }] });
  assert.equal((await getLatestPage(db, chatId, 10)).find((m) => m.mediaType === 'image').mediaPath, 'IMG-1.jpg');
});
test('not a chat → NO_MESSAGES, nothing left behind', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'notes.txt'), 'just some notes');
  await assert.rejects(importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'notes.txt' }] }),
    (e) => e instanceof ImportError && e.code === 'NO_MESSAGES');
  assert.deepEqual(await listChats(db), []);
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) n FROM chats')).n, 0);
  assert.deepEqual(await fs.listFiles(fs.chatsRoot()), []);
});
test('zip without text → NO_CHAT_TEXT', async () => {
  const { db, fs } = await setup();
  const zip = await fs.writeTestFile(fs.join(fs.tmp, 'a.zip'), 'PK\u0003\u0004');
  await assert.rejects(importChat({ db, fs, unzip: fakeUnzip(fs, { 'IMG-1.jpg': 'x' }), files: [{ uri: zip, name: 'a.zip' }] }),
    (e) => e.code === 'NO_CHAT_TEXT');
});
test('progress phases in order', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'c.txt'), CHAT);
  const phases = [];
  await importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'c.txt' }], onProgress: (p) => phases.push(p.phase) });
  assert.deepEqual([...new Set(phases)], ['copy', 'parse', 'save', 'done']);
});
test('detect helpers', () => {
  assert.equal(isZip('x.bin', new Uint8Array([0x50, 0x4b, 0x03, 0x04])), true);
  assert.equal(isZip('x.txt', new Uint8Array([0x31, 0x32])), false);
  assert.equal(pickChatTxt(['DOC-notes.txt', '__MACOSX/._chat.txt', 'sub/_chat.txt']), 'sub/_chat.txt');
  assert.equal(pickChatTxt(['a.jpg']), null);
});
test('chat_dir is recorded before any file is written, so startup cleanup can find it', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'c.txt'), CHAT);
  let dirDuringCopy;
  const spyFs = { ...fs, copy: async (from, to) => {
    dirDuringCopy = (await db.getFirstAsync('SELECT chat_dir FROM chats')).chat_dir;
    return fs.copy(from, to);
  } };
  const { chatId } = await importChat({ db, fs: spyFs, unzip: null, files: [{ uri: src, name: 'c.txt' }] });
  assert.equal(dirDuringCopy, fs.join(fs.chatsRoot(), String(chatId)));
});
