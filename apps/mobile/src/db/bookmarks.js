// Bookmarks: one row per bookmarked message, in the bookmarks table (schema v3).
//
// Web: one localStorage array of message ids for ALL chats. Message ids
// repeat across chats, so a bookmark made in one chat also lights up a
// message in another. Here a bookmark is (chat_id, seq): it can only ever
// mean one message in one chat, and it goes away with its chat (cascade).
// See docs/mobile/notes/13-long-press-and-bookmarks.md.

// Returns true if the message is bookmarked after the call.
// DELETE first: if it removed a row, the message WAS bookmarked, so we're
// done. Otherwise insert. One round trip in the common "remove" case, and no
// separate "is it bookmarked?" query.
export async function toggleBookmark(db, chatId, seq) {
  const removed = await db.runAsync(
    'DELETE FROM bookmarks WHERE chat_id = ? AND seq = ?',
    [chatId, seq]
  );
  if (removed.changes > 0) return false;
  await db.runAsync(
    'INSERT INTO bookmarks (chat_id, seq, created_at) VALUES (?, ?, ?)',
    [chatId, seq, Date.now()]
  );
  return true;
}

// The chat screen loads this once and passes `bookmarked={set.has(seq)}` to
// each bubble: a boolean prop, so memo() can skip bubbles that didn't change.
export async function bookmarkedSeqs(db, chatId) {
  const rows = await db.getAllAsync('SELECT seq FROM bookmarks WHERE chat_id = ?', [chatId]);
  return new Set(rows.map((r) => r.seq));
}

// Bookmarked messages, newest message first. JOIN on (chat_id, seq): a
// bookmark whose message no longer exists simply doesn't show.
export async function listBookmarks(db, chatId) {
  const rows = await db.getAllAsync(
    `SELECT m.seq, m.sender, m.content, m.time_label, m.ts, m.media_type, b.created_at
     FROM bookmarks b
     JOIN messages m ON m.chat_id = b.chat_id AND m.seq = b.seq
     WHERE b.chat_id = ?
     ORDER BY m.seq DESC`,
    [chatId]
  );
  return rows.map((r) => ({
    seq: r.seq,
    sender: r.sender,
    content: r.content,
    timeLabel: r.time_label,
    ts: r.ts,
    mediaType: r.media_type,
    createdAt: r.created_at,
  }));
}

export async function countBookmarks(db, chatId) {
  const r = await db.getFirstAsync('SELECT COUNT(*) AS n FROM bookmarks WHERE chat_id = ?', [chatId]);
  return r ? r.n : 0;
}

export async function removeBookmark(db, chatId, seq) {
  await db.runAsync('DELETE FROM bookmarks WHERE chat_id = ? AND seq = ?', [chatId, seq]);
}
