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
export const SCHEMA_VERSION = 1;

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
];

export async function initDb(db) {
  // Connection settings: every open, before anything else.
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

  const row = await db.getFirstAsync('PRAGMA user_version');
  let version = row ? row.user_version : 0;

  while (version < SCHEMA_VERSION) {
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
