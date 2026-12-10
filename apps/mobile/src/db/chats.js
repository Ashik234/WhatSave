// Queries for the chats table. Columns are snake_case in SQL; rows leave this
// file in camelCase so screens never see SQL names.
//
// A chat is created with status 'importing' before its messages are written,
// and switched to 'ready' at the end. The list only shows ready chats, so a
// half-imported chat never appears, and deleteStaleImports cleans up after an
// import the app was killed in the middle of.

const CHAT_COLUMNS = `id, name, source_filename, my_name, status, message_count,
  media_count, first_ts, last_ts, last_preview, chat_dir, date_order,
  parser_version, imported_at`;

function toChat(r) {
  return {
    id: r.id,
    name: r.name,
    sourceFilename: r.source_filename,
    myName: r.my_name,
    status: r.status,
    messageCount: r.message_count,
    mediaCount: r.media_count,
    firstTs: r.first_ts,
    lastTs: r.last_ts,
    lastPreview: r.last_preview,
    chatDir: r.chat_dir,
    dateOrder: r.date_order,
    parserVersion: r.parser_version,
    importedAt: r.imported_at,
  };
}

export async function createChat(db, { sourceFilename }) {
  const result = await db.runAsync(
    "INSERT INTO chats (name, source_filename, status, imported_at) VALUES (?, ?, 'importing', ?)",
    [sourceFilename, sourceFilename, Date.now()]
  );
  return result.lastInsertRowId;
}

// Recorded as soon as the import knows its folder, before writing any file,
// so deleteStaleImports can remove the folder if the app is killed mid-import.
export async function setChatDir(db, id, chatDir) {
  await db.runAsync('UPDATE chats SET chat_dir = ? WHERE id = ?', [chatDir, id]);
}

export async function finishChat(db, id, {
  name, chatDir, dateOrder, parserVersion, messageCount, mediaCount, firstTs, lastTs, lastPreview,
}) {
  await db.runAsync(
    `UPDATE chats SET name = ?, chat_dir = ?, date_order = ?, parser_version = ?,
       message_count = ?, media_count = ?, first_ts = ?, last_ts = ?, last_preview = ?,
       status = 'ready'
     WHERE id = ?`,
    [name, chatDir, dateOrder, parserVersion, messageCount, mediaCount,
      firstTs ?? null, lastTs ?? null, lastPreview ?? null, id]
  );
}

export async function listChats(db) {
  const rows = await db.getAllAsync(
    `SELECT id, name, message_count, media_count, last_ts, last_preview, imported_at
     FROM chats WHERE status = 'ready'
     ORDER BY COALESCE(last_ts, imported_at) DESC, id DESC`
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    messageCount: r.message_count,
    mediaCount: r.media_count,
    lastTs: r.last_ts,
    lastPreview: r.last_preview,
    importedAt: r.imported_at,
  }));
}

export async function getChat(db, id) {
  const r = await db.getFirstAsync(`SELECT ${CHAT_COLUMNS} FROM chats WHERE id = ?`, [id]);
  return r ? toChat(r) : null;
}

// The earliest and latest message time over all ready chats: the limits of
// the From/To date pickers in global search. Aggregates over zero rows give
// one row of NULLs, which becomes { minTs: null, maxTs: null }.
export async function getTsRange(db) {
  const r = await db.getFirstAsync(
    "SELECT MIN(first_ts) AS min_ts, MAX(last_ts) AS max_ts FROM chats WHERE status = 'ready'"
  );
  return { minTs: r?.min_ts ?? null, maxTs: r?.max_ts ?? null };
}

export async function getSenderStats(db, chatId) {
  const rows = await db.getAllAsync(
    `SELECT sender, COUNT(*) AS count FROM messages
     WHERE chat_id = ? AND kind = 'msg'
     GROUP BY sender ORDER BY count DESC, sender`,
    [chatId]
  );
  return rows.map((r) => ({ sender: r.sender, count: r.count }));
}

export async function setMyName(db, id, name) {
  await db.runAsync('UPDATE chats SET my_name = ? WHERE id = ?', [name, id]);
}

// Deletes the row; ON DELETE CASCADE removes its messages. The media folder is
// a file-system thing, so its path is returned for the caller to delete.
export async function deleteChat(db, id) {
  const r = await db.getFirstAsync('SELECT chat_dir FROM chats WHERE id = ?', [id]);
  await db.runAsync('DELETE FROM chats WHERE id = ?', [id]);
  return r ? r.chat_dir : null;
}

export async function deleteStaleImports(db) {
  const rows = await db.getAllAsync("SELECT chat_dir FROM chats WHERE status = 'importing'");
  await db.runAsync("DELETE FROM chats WHERE status = 'importing'");
  return rows.map((r) => r.chat_dir).filter((d) => d != null);
}
