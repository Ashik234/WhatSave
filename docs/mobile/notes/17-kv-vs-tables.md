# 17 — kv-store or a table?

Code: `apps/mobile/src/search/history.js` + `historyList.js` (Recent),
`apps/mobile/src/db/savedSearches.js` + schema v4 (Saved),
`apps/mobile/app/search.js` (the screen),
`apps/mobile/src/components/NamePrompt.js` (the "Save search" dialog).
Tests: `apps/mobile/test/savedSearches.test.mjs`, `migrations.test.mjs`.

## Web: localStorage for both

`SearchToolbar` keeps two JSON arrays in `localStorage`:

- `searchHistory`: the last 10 query strings.
- `savedSearches`: `{ id, name, query, filters }` objects.

Both are read whole with `JSON.parse` and written whole with
`JSON.stringify`.

## Mobile: one of each

**Recent searches stay in kv-store.** `expo-sqlite/kv-store` is a
`localStorage` look-alike (`getItem`, `setItem`, `removeItem`, plus `Sync`
versions), stored in a small SQLite table under the hood. The theme
settings already live there. The history is a good fit:

- a short list of strings (10 at most),
- always read and written as a whole,
- owned by nobody: one list shared by every search screen, like web.

The list rule (`pushHistory`) is a pure function in `historyList.js`, so
Node can test it. `history.js` is a thin wrapper that only does storage.
kv-store needs the native module, so it can't run in Node tests, and it
doesn't need to: it holds no rule of its own.

**Saved searches get a table** (`saved_searches`, schema v4), because a
saved search can **belong to a chat**:

```sql
chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE
```

Delete the chat and SQLite deletes its saved searches in the same
statement. In a kv JSON array, nothing would notice: the chat's searches
would stay in the list, pointing at a chat id that no longer exists (and
that a later import might reuse). Cleaning them up would be code we have
to remember to call from every delete path.

The table also gives:

- **Scopes in one query.** `WHERE chat_id IS ?` with `5` gives that chat's
  searches, and with `NULL` the all-chats ones. `IS` is `=` that also
  treats `NULL IS NULL` as true (`NULL = NULL` is not true in SQL). Making
  that `= ?` breaks the all-chats list, and the tests catch it.
- **Order and an index** (`saved_searches_chat`) without loading
  everything.

The filters object is still stored as JSON text in one column. It is only
read back whole and handed to `buildSearchQuery`, never searched by its
parts, so splitting it into columns would buy nothing. On the way out,
`parseFilters` keeps only the keys `EMPTY_FILTERS` knows and fills missing
ones. A search saved before a filter existed still opens, and a corrupted
value gives "no filters" instead of breaking the whole list.

## When data "graduates" from kv to a table

Move it to a table when any of these become true:

- it **belongs to** another row (a chat) and must go away with it,
- you need to **query part of it** (by chat, by date, newest 20),
- it **grows** past what you'd want to parse in one go,
- two writers could change it at once (kv rewrites the whole value: the
  last write wins).

Until then, kv is simpler: no migration, no schema, one line to read.

## Recording a search

Web records the query when the search runs. Here it's recorded when you
**open a result**: the screen searches on every pause in typing (250 ms
debounce), so recording on run would fill Recent with "go", "goa",
"goa b". `pushHistory` also trims, skips 1-letter queries and treats "Goa"
and "goa" as the same search (the newest spelling wins).

## A text prompt on Android

`Alert.prompt` (a dialog with a text field) exists on iOS only. Android's
`Alert` can only show text and buttons. `NamePrompt` is our own: a
transparent `Modal` with a card, a `TextInput` (`autoFocus`,
`selectTextOnFocus` so typing replaces the suggested name), and
Cancel / Save. The card sits in the top third of the screen so the
keyboard can't cover it.
