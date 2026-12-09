# 03 — SQLite on the phone vs IndexedDB on the web

Code: `apps/mobile/src/db/schema.js`, `chats.js`, `messages.js`.
Tests: `apps/mobile/test/db.test.mjs` (run with `npm test -w apps/mobile`).

## How the web app stores a chat

`apps/web/src/lib/storage.js` uses Dexie (a wrapper around IndexedDB) with one
table: `chats: '++id, timestamp'`. Each row is **one whole chat**: the parsed
message array, the name and so on, in a single object. Opening a chat reads
that object and keeps every message in memory. The list component then renders
only what is on screen.

That is fine in a desktop browser with gigabytes of memory. On a phone it has
two costs:

- Opening a chat means reading and deserializing every message before the
  first one can be shown.
- Search means looping over every message in JavaScript.

## How the mobile app stores a chat

Two tables (`schema.js`):

| table      | one row is      | key columns                                         |
|------------|-----------------|-----------------------------------------------------|
| `chats`    | one chat        | name, status, counts, last_ts, chat_dir             |
| `messages` | one message     | chat_id, **seq**, kind, sender, content, ts, media_path |

`seq` is the message's position in the export (0, 1, 2, …). The index
`messages(chat_id, seq)` turns every "give me the next page" into a short scan
of that index. The chat screen never holds more than a few hundred rows:

```
getLatestPage(db, chatId, 200)         -> seq 1199 … 1000   (open the chat)
getOlderPage(db, chatId, 1000, 200)    -> seq  999 …  800   (scrolled up)
getWindowAround(db, chatId, 600, 50)   -> seq  650 …  550   (jumped to a search hit)
```

All of them return **newest first**, the order an *inverted* `FlatList` wants.
Index 0 sits at the bottom of the screen, as in WhatsApp.

Date separators ("12/05/2024") are rows too, with `kind = 'date'`, so they page
along with the messages around them.

## Writing 20,000 rows fast

`insertMessages` does two things that matter:

1. **One transaction for the whole chat.** Without it, SQLite syncs to disk
   after every INSERT. Thousands of syncs take seconds; one takes milliseconds.
2. **Many rows per INSERT** (`VALUES (…), (…), …`, 500 rows per batch). That
   means fewer trips across the JS ↔ native bridge. The batch size keeps the
   number of `?` parameters (500 × 10 = 5,000) under SQLite's limit.

`onProgress(done, total)` fires after each batch, which the import screen uses
for its progress bar.

## Why `initDb` sets PRAGMAs on every open

```js
await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
```

- `foreign_keys` is **per connection**, and SQLite defaults it to OFF for
  backward compatibility. If it is not set each time the app opens the
  database, `ON DELETE CASCADE` silently does nothing: deleting a chat would
  leave its messages behind forever. The test `deleteChat cascades after
  initDb runs again` covers this.
- `journal_mode = WAL` *is* stored in the file, but setting it again is cheap
  and harmless. WAL lets reads continue while an import is writing.

`initDb` is given to `<SQLiteProvider onInit={initDb}>` (Task 9), so it runs
before any screen touches the database.

## Migrations: `user_version` vs `db.version(n)`

Dexie:

```js
db.version(1).stores({ chats: '++id, timestamp' });
db.version(2).stores({ chats: '++id, timestamp, name' }).upgrade(tx => …);
```

SQLite has no built-in migration system. It does have one free integer in the
file header, `PRAGMA user_version`. The pattern:

```js
const MIGRATIONS = [ /* v0 -> v1 */ `CREATE TABLE …`, /* v1 -> v2 */ `ALTER TABLE …` ];
let version = (await db.getFirstAsync('PRAGMA user_version')).user_version;
while (version < SCHEMA_VERSION) {
  run MIGRATIONS[version] and set user_version = version + 1, in one transaction
}
```

Rule: once a step has run on a real phone, never edit it. Add a new step
instead, because phones that already ran the old step will not run it again.

## The `status` column

A chat row is created as `'importing'` *before* its messages are written and
flipped to `'ready'` at the end. That gives two things for free:

- `listChats` shows only `'ready'` chats, so a half-imported chat never appears.
- If the app is killed mid-import, startup calls `deleteStaleImports`. It
  deletes those rows (their messages cascade away) and returns their folders
  so the media files can be deleted too.

## Testing on the PC

The DB code imports nothing from Expo, and gets the database passed in as `db`.
In the app, `db` is expo-sqlite's database. In tests, it is
`test/helpers/nodeDb.mjs`, a small wrapper around Node 22's built-in
`node:sqlite` that exposes the same methods (`execAsync`, `runAsync`,
`getAllAsync`, `getFirstAsync`, `withTransactionAsync`). Same SQL, same SQLite
engine, no phone needed.
