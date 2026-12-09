// Turns what the user shared (a .txt, a .zip, or a .txt plus media files)
// into a chat in the database plus a folder of files on the phone.
//
// Everything platform-specific comes in as arguments:
//   fs     - file operations (the app passes expo-file-system, tests a temp folder)
//   unzip  - react-native-zip-archive in the app, a fake in tests
//   db     - expo-sqlite in the app, node:sqlite in tests
// so this whole flow runs on the PC under `npm test`.
//
// Order matters for cleanup: the chat row is created first (status
// 'importing', hidden from the list) and its folder is recorded straight
// away. If anything fails, both are removed here. If the app is killed
// instead, startup's deleteStaleImports finds the row and its folder.

import { parseChatText, PARSER_VERSION } from '@whatsave/core';
import { createChat, finishChat, deleteChat, setChatDir } from '../db/chats.js';
import { insertMessages, toMessageRow } from '../db/messages.js';
import { isZip, isJunkPath, pickChatTxt, chatTitleSource } from './detect.js';
import { buildMediaFiles } from './mediaMap.js';

export class ImportError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ImportError';
    this.code = code; // 'NO_CHAT_TEXT' | 'NO_MESSAGES'
  }
}

const CHAT_TXT = 'chat.txt';
const PREVIEW_LENGTH = 120;

// A shared file's name comes from another app: keep only the last path part.
function safeName(name, index) {
  const base = String(name ?? '').split(/[\\/]/).pop().trim();
  return base || `file-${index + 1}`;
}

export async function importChat({ db, files, fs, unzip, onProgress = () => {} }) {
  const chatId = await createChat(db, { sourceFilename: files[0]?.name ?? 'Chat' });
  const dir = fs.join(fs.chatsRoot(), String(chatId));

  try {
    await setChatDir(db, chatId, dir);
    await fs.makeDir(dir);

    // 1. Bring every shared file into the chat's folder.
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const head = await fs.readHead(file.uri, 4);
      if (isZip(file.name, head)) {
        if (!unzip) throw new Error('Cannot open zip files here');
        onProgress({ phase: 'unzip', done: i, total: files.length });
        await unzip(file.uri, dir);
      } else {
        onProgress({ phase: 'copy', done: i, total: files.length });
        await fs.copy(file.uri, fs.join(dir, safeName(file.name, i)));
      }
    }

    // 2. Find the chat text among everything now in the folder.
    const entries = (await fs.listFiles(dir)).filter((e) => !isJunkPath(e.relPath));
    const txtPath = pickChatTxt(entries.map((e) => e.relPath));
    if (!txtPath) {
      throw new ImportError('NO_CHAT_TEXT', 'No chat text (.txt) found in what was shared.');
    }
    const txtUri = fs.join(dir, txtPath);
    const text = await fs.readText(txtUri);
    // Keep the text under one fixed name so a later re-parse can find it.
    if (txtPath !== CHAT_TXT) await fs.copy(txtUri, fs.join(dir, CHAT_TXT));

    // 3. Parse with the same code the web app uses.
    onProgress({ phase: 'parse', done: 0, total: 1 });
    const mediaFiles = buildMediaFiles(entries.filter((e) => e.relPath !== txtPath));
    const titleSource = chatTitleSource(files.map((f) => f.name), txtPath);
    const parsed = parseChatText(text, '', titleSource, mediaFiles);
    const messages = parsed.messages.filter((m) => m.type === 'msg');
    if (messages.length === 0) {
      throw new ImportError('NO_MESSAGES', 'This file does not look like a WhatsApp chat export.');
    }
    onProgress({ phase: 'parse', done: 1, total: 1 });

    // 4. Save the rows.
    const rows = parsed.messages.map((m, seq) => toMessageRow(m, seq, dir));
    await insertMessages(db, chatId, rows, {
      onProgress: (done, total) => onProgress({ phase: 'save', done, total }),
    });

    // 5. Summary columns for the chat list, then mark it ready.
    const msgRows = rows.filter((r) => r.kind === 'msg');
    const times = msgRows.map((r) => r.ts).filter((t) => t != null);
    const last = msgRows[msgRows.length - 1];
    await finishChat(db, chatId, {
      name: parsed.chatName,
      chatDir: dir,
      dateOrder: parsed.dateOrder,
      parserVersion: PARSER_VERSION,
      messageCount: msgRows.length,
      mediaCount: msgRows.filter((r) => r.mediaPath).length,
      firstTs: times.length ? Math.min(...times) : null,
      lastTs: times.length ? Math.max(...times) : null,
      lastPreview: (last.content ?? '').slice(0, PREVIEW_LENGTH),
    });
    onProgress({ phase: 'done', done: 1, total: 1 });
    return { chatId };
  } catch (err) {
    // Leave nothing behind: no hidden row, no orphan folder.
    await deleteChat(db, chatId);
    await fs.remove(dir);
    throw err;
  }
}
