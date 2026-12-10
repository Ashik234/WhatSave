// Media gallery queries: the chat's files that are actually in the export.
//
// Web: MediaGalleryDrawer filters the in-memory message array for
// mediaFile + image/video. Here it's a query on media_path IS NOT NULL
// (only rows whose file was in the export: "[Media omitted]" has no file to
// show), paged by seq exactly like the chat screen's getOlderPage, so a
// chat with thousands of photos loads 60 at a time.
// See docs/mobile/notes/15-grids-and-viewers.md.

// Tab -> media_type values. Voice notes are files too: they go under Docs.
// Fixed strings from this table only, never from the caller, so the IN (...)
// list can be written into the SQL safely.
const KINDS = {
  photos: ['image'],
  videos: ['video'],
  docs: ['file', 'audio'],
};

function typesFor(kind) {
  const types = KINDS[kind];
  if (!types) throw new Error(`Unknown media kind: ${kind}`);
  return types.map((t) => `'${t}'`).join(', ');
}

// Newest first. Next page: pass the last row's seq as beforeSeq ("keyset"
// paging: no OFFSET, so page 50 costs the same as page 1).
export async function listMedia(db, chatId, kind, { beforeSeq = null, limit = 60 } = {}) {
  const types = typesFor(kind);
  const params = [chatId];
  let sql = `SELECT seq, media_path, media_type, sender, ts, content FROM messages
    WHERE chat_id = ? AND media_path IS NOT NULL AND media_type IN (${types})`;
  if (beforeSeq != null) { sql += ' AND seq < ?'; params.push(beforeSeq); }
  sql += ' ORDER BY seq DESC LIMIT ?';
  params.push(limit);
  const rows = await db.getAllAsync(sql, params);
  return rows.map((r) => ({
    seq: r.seq,
    mediaPath: r.media_path,
    mediaType: r.media_type,
    sender: r.sender,
    ts: r.ts,
    content: r.content,
  }));
}

// One pass: SUM of a 0/1 condition counts the rows that match it.
export async function countMedia(db, chatId) {
  const r = await db.getFirstAsync(
    `SELECT COALESCE(SUM(media_type = 'image'), 0) AS photos,
            COALESCE(SUM(media_type = 'video'), 0) AS videos,
            COALESCE(SUM(media_type IN ('file', 'audio')), 0) AS docs
     FROM messages WHERE chat_id = ? AND media_path IS NOT NULL`,
    [chatId]
  );
  return { photos: r?.photos ?? 0, videos: r?.videos ?? 0, docs: r?.docs ?? 0 };
}
