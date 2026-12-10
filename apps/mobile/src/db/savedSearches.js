// Saved searches: a name + query text + filters, kept so a search can be
// run again with one tap.
//
// Web: SearchToolbar pushes { name, query, filters } into a JSON array in
// localStorage. Here it's a table (schema v4), because a saved search can
// belong to a chat: when the chat is deleted, ON DELETE CASCADE deletes its
// saved searches too, with no cleanup code. A JSON blob in kv-store would
// keep pointing at a chat that no longer exists.
// See docs/mobile/notes/17-kv-vs-tables.md.
import { EMPTY_FILTERS } from '../search/filters.js';

// chatId null = a search over all chats. Returns the new row's id.
export async function saveSearch(db, { chatId = null, name, query = '', filters = EMPTY_FILTERS }) {
  const r = await db.runAsync(
    'INSERT INTO saved_searches (chat_id, name, query, filters, created_at) VALUES (?, ?, ?, ?, ?)',
    [chatId, name, query, JSON.stringify(filters), Date.now()]
  );
  return r.lastInsertRowId;
}

// Reads the stored JSON back into a full filters object. Only the keys
// EMPTY_FILTERS knows are kept, and a missing one gets its empty value: a
// search saved by an older version (before a filter existed) still opens.
// Text that isn't JSON at all gives no filters instead of breaking the list.
function parseFilters(text) {
  let stored = {};
  try {
    const value = JSON.parse(text);
    if (value && typeof value === 'object') stored = value;
  } catch {
    // keep {}
  }
  const out = {};
  for (const k of Object.keys(EMPTY_FILTERS)) out[k] = k in stored ? stored[k] : EMPTY_FILTERS[k];
  return out;
}

// The searches for one scope, newest first: a chat's own (chatId = 5), or
// the all-chats ones (chatId = null). "chat_id IS ?" handles both:
// IS compares like =, except that NULL IS NULL is true (NULL = NULL is not).
export async function listSavedSearches(db, chatId = null) {
  const rows = await db.getAllAsync(
    `SELECT id, chat_id, name, query, filters, created_at FROM saved_searches
     WHERE chat_id IS ?
     ORDER BY created_at DESC, id DESC`,
    [chatId]
  );
  return rows.map((r) => ({
    id: r.id,
    chatId: r.chat_id,
    name: r.name,
    query: r.query,
    filters: parseFilters(r.filters),
    createdAt: r.created_at,
  }));
}

export async function deleteSavedSearch(db, id) {
  await db.runAsync('DELETE FROM saved_searches WHERE id = ?', [id]);
}
