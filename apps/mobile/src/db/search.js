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

export async function searchMessages(db, query, { chatId = null, limit = 200 } = {}) {
  const q = String(query ?? '').trim();
  // Count characters, not UTF-16 units, so an emoji counts as one.
  const length = [...q].length;

  let sql;
  let params;
  if (length >= 3) {
    sql = `${SELECT}
      JOIN messages_fts f ON f.rowid = m.id
      WHERE messages_fts MATCH ? AND m.kind = 'msg' AND c.status = 'ready'`;
    params = [ftsPhrase(q)];
  } else if (length === 2 && chatId != null) {
    sql = `${SELECT}
      WHERE m.content LIKE ? ESCAPE '\\' AND m.kind = 'msg' AND c.status = 'ready'`;
    params = [likePattern(q)];
  } else {
    return [];
  }

  if (chatId != null) {
    sql += ' AND m.chat_id = ?';
    params.push(chatId);
  }
  sql += ' ORDER BY m.ts DESC, m.id DESC LIMIT ?';
  params.push(limit);

  const rows = await db.getAllAsync(sql, params);
  return rows.map(toResult);
}
