// Queries for the messages table.
//
// The web app keeps a whole chat in memory as one array. Here every message is
// a row, and screens read a page at a time. `seq` is the message's position in
// the export (0, 1, 2...), so "older" means smaller seq. The (chat_id, seq)
// index makes every page query a short index range scan.
//
// All page functions return rows NEWEST FIRST, which is the order an inverted
// FlatList wants (index 0 sits at the bottom of the screen).

const ROW_COLUMNS = `id, seq, kind, sender, content, time_label, ts, media_path,
  media_type, has_link, has_media`;

function toRow(r) {
  return {
    id: r.id,
    seq: r.seq,
    kind: r.kind,
    sender: r.sender,
    content: r.content,
    timeLabel: r.time_label,
    ts: r.ts,
    mediaPath: r.media_path,
    mediaType: r.media_type,
    hasLink: r.has_link === 1,
    hasMedia: r.has_media === 1,
  };
}

// Turns one item from @whatsave/core's parser into a row to insert.
// mediaFile.url is an absolute file:// URI inside chatDir; we store the part
// after chatDir so the chat folder could move without rewriting every row.
export function toMessageRow(msg, seq, chatDir) {
  if (msg.type === 'date') {
    return {
      seq, kind: 'date', sender: null, content: msg.content, timeLabel: null,
      ts: null, mediaPath: null, mediaType: null, hasLink: false, hasMedia: false,
    };
  }
  const url = msg.mediaFile && msg.mediaFile.url;
  const prefix = chatDir.endsWith('/') ? chatDir : `${chatDir}/`;
  const mediaPath = url && url.startsWith(prefix) ? url.slice(prefix.length) : null;
  return {
    seq,
    kind: 'msg',
    sender: msg.sender ?? null,
    content: msg.content ?? '',
    timeLabel: msg.time ?? null,
    ts: Number.isFinite(msg.timestamp) ? msg.timestamp : null,
    mediaPath,
    mediaType: mediaPath ? (msg.mediaType ?? null) : null,
    hasLink: Array.isArray(msg.links) && msg.links.length > 0,
    // Core sets hasMedia for "[Media omitted]" and attachments whose file is
    // missing from the export too, so "Media only" finds those as well.
    hasMedia: Boolean(msg.hasMedia) || mediaPath != null,
  };
}

// Writes rows in batches: one INSERT with many VALUES groups per batch, all
// inside one transaction. One transaction is the big win (one disk sync
// instead of one per row); batching keeps each statement under SQLite's
// bound-parameter limit (500 rows x 11 columns = 5500 < 32766).
export async function insertMessages(db, chatId, rows, { batchSize = 500, onProgress } = {}) {
  const total = rows.length;
  let done = 0;
  await db.withTransactionAsync(async () => {
    for (let start = 0; start < total; start += batchSize) {
      const batch = rows.slice(start, start + batchSize);
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const params = [];
      for (const r of batch) {
        params.push(chatId, r.seq, r.kind, r.sender, r.content, r.timeLabel, r.ts,
          r.mediaPath, r.mediaType, r.hasLink ? 1 : 0,
          r.hasMedia ? 1 : 0); // 11 values, one per column
      }
      await db.runAsync(
        `INSERT INTO messages (chat_id, seq, kind, sender, content, time_label, ts,
           media_path, media_type, has_link, has_media) VALUES ${placeholders}`,
        params
      );
      done += batch.length;
      if (onProgress) onProgress(done, total);
    }
  });
  return done;
}

export async function getLatestPage(db, chatId, limit) {
  const rows = await db.getAllAsync(
    `SELECT ${ROW_COLUMNS} FROM messages WHERE chat_id = ? ORDER BY seq DESC LIMIT ?`,
    [chatId, limit]
  );
  return rows.map(toRow);
}

export async function getOlderPage(db, chatId, beforeSeq, limit) {
  const rows = await db.getAllAsync(
    `SELECT ${ROW_COLUMNS} FROM messages WHERE chat_id = ? AND seq < ?
     ORDER BY seq DESC LIMIT ?`,
    [chatId, beforeSeq, limit]
  );
  return rows.map(toRow);
}

// The `limit` rows just after afterSeq: select them oldest first (so LIMIT
// keeps the nearest ones), then flip to newest first.
export async function getNewerPage(db, chatId, afterSeq, limit) {
  const rows = await db.getAllAsync(
    `SELECT ${ROW_COLUMNS} FROM messages WHERE chat_id = ? AND seq > ?
     ORDER BY seq ASC LIMIT ?`,
    [chatId, afterSeq, limit]
  );
  return rows.map(toRow).reverse();
}

// Used when jumping to a search hit: `half` rows on each side of seq.
export async function getWindowAround(db, chatId, seq, half) {
  const rows = await db.getAllAsync(
    `SELECT ${ROW_COLUMNS} FROM messages WHERE chat_id = ? AND seq BETWEEN ? AND ?
     ORDER BY seq DESC`,
    [chatId, seq - half, seq + half]
  );
  return rows.map(toRow);
}
