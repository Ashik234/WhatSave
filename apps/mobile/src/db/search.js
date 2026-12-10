// Search across messages.
//
// The web app loops over the in-memory message array with a RegExp. Here the
// question goes to SQLite's FTS5 index (messages_fts, see schema.js), which
// answers from an index instead of reading every row.
//
// The index uses the trigram tokenizer: it indexes every 3-character slice of
// the text, so any substring of 3+ characters can be found ("ell" finds
// "Hello" and "shell"). Shorter queries have no trigram to look up, so:
//   3+ chars          -> FTS MATCH, all chats or one chat
//   2 chars + chatId  -> plain LIKE scan, inside one chat only (cheap enough)
//   anything else     -> no results
// Phase 2 adds filters (sender, dates, media, links) on top; see
// buildSearchQuery below.

import { EMPTY_FILTERS, hasFilters } from '../search/filters.js';

// FTS5 has its own query language (AND, OR, NOT, *, quotes, parentheses...).
// User text must never be read as that language: wrap it in a phrase
// ("...") and double any " inside, so the whole thing is a literal string.
function ftsPhrase(text) {
  return `content : "${text.replace(/"/g, '""')}"`;
}

// In LIKE, % and _ are wildcards. Escape them (and the escape char itself)
// so "0%" means the characters 0 and %, not "0 followed by anything".
function likePattern(text) {
  return `%${text.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
}

const SELECT = `SELECT m.id, m.chat_id, c.name AS chat_name, m.seq, m.sender,
  m.content, m.time_label, m.ts
  FROM messages m JOIN chats c ON c.id = m.chat_id`;

function toResult(r) {
  return {
    id: r.id,
    chatId: r.chat_id,
    chatName: r.chat_name,
    seq: r.seq,
    sender: r.sender,
    content: r.content,
    timeLabel: r.time_label,
    ts: r.ts,
  };
}

// Builds the SQL for a search, or returns null when there is nothing to run.
// Pure (no db), so every filter combination is tested in Node.
//
// The SQL is assembled ONLY from the fixed fragments written below. Every
// value the user controls (the text, the sender name, the dates) travels as a
// `?` parameter, so it is data and can never change the shape of the query.
// See docs/mobile/notes/11-filters-as-sql.md.
//
// Text part:
//   3+ chars                  -> FTS MATCH (trigram index)
//   exactly 2 chars + chatId  -> LIKE scan inside that chat
//   empty + any filter set    -> no text clause: the filters alone decide
//   anything else             -> null (too short to search on)
// Then one AND clause per active filter.
export function buildSearchQuery(query, { chatId = null, filters = EMPTY_FILTERS, limit = 200 } = {}) {
  const q = String(query ?? '').trim();
  // Count characters, not UTF-16 units, so an emoji counts as one.
  const length = [...q].length;
  const f = { ...EMPTY_FILTERS, ...filters };

  let from = SELECT;
  const where = [];
  const params = [];
  if (length >= 3) {
    from += ' JOIN messages_fts f ON f.rowid = m.id';
    where.push('messages_fts MATCH ?');
    params.push(ftsPhrase(q));
  } else if (length === 2 && chatId != null) {
    where.push("m.content LIKE ? ESCAPE '\\'");
    params.push(likePattern(q));
  } else if (length === 0 && hasFilters(f)) {
    // Filters only: no text clause.
  } else {
    return null;
  }

  // Order matters only for readability: each clause narrows the rows.
  // ts clauses use the (chat_id, ts) index added in schema v2.
  if (chatId != null) { where.push('m.chat_id = ?'); params.push(chatId); }
  if (f.sender) { where.push('m.sender = ?'); params.push(f.sender); }
  if (f.from != null) { where.push('m.ts >= ?'); params.push(f.from); }
  if (f.to != null) { where.push('m.ts <= ?'); params.push(f.to); }
  if (f.media === true) where.push('m.has_media = 1');
  if (f.links === true) where.push('m.has_link = 1');
  where.push("m.kind = 'msg'", "c.status = 'ready'");

  const sql = `${from}
    WHERE ${where.join(' AND ')}
    ORDER BY m.ts DESC, m.id DESC LIMIT ?`;
  params.push(limit);
  return { sql, params };
}

// The phase 1 call shape still works: filters default to none.
export async function searchMessages(db, query, { chatId = null, filters = EMPTY_FILTERS, limit = 200 } = {}) {
  const built = buildSearchQuery(query, { chatId, filters, limit });
  if (!built) return [];
  const rows = await db.getAllAsync(built.sql, built.params);
  return rows.map(toResult);
}
