// Database setup. initDb is passed to <SQLiteProvider onInit={initDb}>, so it
// runs every time the app opens the database file.
//
// Two kinds of work happen here:
// 1. Connection settings (PRAGMAs). SQLite does NOT remember these in the
//    file: they belong to the open connection, so they must be applied on
//    every open. Forget foreign_keys once and ON DELETE CASCADE silently
//    stops working, leaving orphan messages behind.
// 2. Migrations. PRAGMA user_version is a free integer stored in the file
//    header. We read it, run each step above it, and bump it. That is the
//    SQLite version of Dexie's db.version(n).stores(...) on the web.
//
// No expo or react-native imports here, so the same code runs in Node tests.

export const DB_NAME = 'whatsave.db';
export const SCHEMA_VERSION = 5;

// Each entry upgrades the schema from version (index) to (index + 1).
// Never edit a step that has shipped to a phone; add a new one instead.
const MIGRATIONS = [
  // v0 -> v1
  `
  CREATE TABLE chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    source_filename TEXT,
    my_name TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'importing',
    message_count INTEGER NOT NULL DEFAULT 0,
    media_count INTEGER NOT NULL DEFAULT 0,
    first_ts INTEGER,
    last_ts INTEGER,
    last_preview TEXT,
    chat_dir TEXT,
    date_order TEXT,
    parser_version INTEGER,
    imported_at INTEGER NOT NULL
  );
  CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    kind TEXT NOT NULL,
    sender TEXT,
    content TEXT,
    time_label TEXT,
    ts INTEGER,
    media_path TEXT,
    media_type TEXT,
    has_link INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX messages_chat_seq ON messages(chat_id, seq);

  -- Search index (see docs/mobile/notes/04-search-fts.md).
  -- External content: the index stores only the trigram lookup data and
  -- reads the text itself from messages, so the text is not stored twice.
  -- trigram = any 3+ character substring matches, case-insensitive.
  CREATE VIRTUAL TABLE messages_fts USING fts5(
    content, sender,
    content='messages', content_rowid='id',
    tokenize='trigram'
  );
  -- An external-content index does not update itself: triggers keep it in
  -- step. Date separators (kind 'date') are never indexed.
  CREATE TRIGGER messages_fts_insert AFTER INSERT ON messages
  WHEN new.kind = 'msg' BEGIN
    INSERT INTO messages_fts(rowid, content, sender)
    VALUES (new.id, new.content, new.sender);
  END;
  -- Fires for cascade deletes too (deleting a chat deletes its messages).
  -- 'delete' is an FTS5 command; it needs the old values to find the entries.
  CREATE TRIGGER messages_fts_delete AFTER DELETE ON messages
  WHEN old.kind = 'msg' BEGIN
    INSERT INTO messages_fts(messages_fts, rowid, content, sender)
    VALUES ('delete', old.id, old.content, old.sender);
  END;
  `,

  // v1 -> v2 (phase 2, filters). See docs/mobile/notes/11-filters-as-sql.md.
  // has_media is not the same as media_path: media_path is only set when the
  // file is in the export, but "Media only" should also find
  // "[Media omitted]" messages, like the web does (core's msg.hasMedia).
  // New imports store core's flag. Rows imported before v2 get it from the
  // UPDATE below, which is core's rule minus one case: core also counts a
  // message whose text ends in a file extension ("IMG-1.jpg"). That case
  // needs a regex, which SQLite does not have, so old rows miss it.
  // ALTER TABLE ... ADD COLUMN is cheap in SQLite: it edits the table
  // definition and does not rewrite existing rows.
  `
  ALTER TABLE messages ADD COLUMN has_media INTEGER NOT NULL DEFAULT 0;
  UPDATE messages SET has_media = 1
   WHERE kind = 'msg' AND (media_path IS NOT NULL
      OR content LIKE '%[Media omitted]%' OR content LIKE '%(file attached)%');
  -- Date filters and jump to date look up "first message at or after this
  -- time in this chat": a range scan on this index instead of a full scan.
  CREATE INDEX messages_chat_ts ON messages(chat_id, ts);
  `,

  // v2 -> v3 (phase 2, bookmarks). See docs/mobile/notes/13-long-press-and-bookmarks.md.
  // Keyed by (chat_id, seq), not messages.id: seq is the message's position
  // in the export, so a bookmark still points at the same message if the
  // chat's rows are ever rebuilt (re-parse), when every id would change.
  // The PRIMARY KEY makes "one bookmark per message" a rule of the table,
  // and doubles as the index for "this chat's bookmarks".
  // ON DELETE CASCADE: deleting a chat deletes its bookmarks with it.
  `
  CREATE TABLE bookmarks (
    chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (chat_id, seq)
  );
  `,

  // v3 -> v4 (phase 2, saved searches). See docs/mobile/notes/17-kv-vs-tables.md.
  // chat_id NULL = a search over all chats; otherwise it belongs to that
  // chat, and ON DELETE CASCADE removes it with the chat.
  // filters holds the filters object as JSON text: it is only ever read back
  // whole and handed to buildSearchQuery, never queried by its parts, so a
  // column per filter would buy nothing.
  // The index serves "this chat's saved searches" (chat_id = ? / IS NULL).
  `
  CREATE TABLE saved_searches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    query TEXT NOT NULL DEFAULT '',
    filters TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX saved_searches_chat ON saved_searches(chat_id);
  `,

  // v4 -> v5 (phase 2 review fix): finish the v2 backfill. When an
  // attachment's file is missing from the export, core's parser rewrites the
  // text to "📎 IMG-2.jpg" (parser.js), so v2's "(file attached)" test never
  // matched those phase 1 rows. Messages imported since v2 already carry
  // core's flag; this only reaches older rows (has_media = 0).
  `
  UPDATE messages SET has_media = 1
   WHERE kind = 'msg' AND has_media = 0 AND content LIKE '📎 %';
  `,
];

export async function initDb(db) {
  // Connection settings: every open, before anything else.
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  await migrateTo(db, SCHEMA_VERSION);
}

// Runs the migration steps between the file's current version and `target`.
// initDb always passes SCHEMA_VERSION. Tests pass a lower number to build an
// old database (the state a phone is in before an update), then call initDb
// to check the upgrade.
export async function migrateTo(db, target) {
  const row = await db.getFirstAsync('PRAGMA user_version');
  let version = row ? row.user_version : 0;

  while (version < target) {
    const step = MIGRATIONS[version];
    // One transaction per step: a crash mid-migration leaves the old version.
    // PRAGMA user_version cannot take a bound parameter, so the number is
    // inlined (it comes from our own counter, never from user input).
    await db.withTransactionAsync(async () => {
      await db.execAsync(step);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
}
