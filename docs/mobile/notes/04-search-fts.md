# 04 — Search: RegExp on an array vs SQLite FTS5

Code: `apps/mobile/src/db/search.js` and the `messages_fts` part of `schema.js`.
Tests: `apps/mobile/test/search.test.mjs`.

## Web: filter the array

The web app already has every message of the open chat in memory, so search is
a loop: build a RegExp from the query and keep the messages that match it.
That's simple, but every search touches every message, and it only covers the
one chat that is loaded.

## Mobile: ask an index

Messages live in SQLite rows (note 03), so search can be a query too. FTS5 is
SQLite's full-text search extension (turned on with
`["expo-sqlite", { enableFTS: true }]` in `app.json`). An FTS table is an
index: give it text and it finds the rows that contain it, without scanning
them all. It can also search **every chat at once**.

```sql
CREATE VIRTUAL TABLE messages_fts USING fts5(
  content, sender,
  content='messages', content_rowid='id',   -- "external content"
  tokenize='trigram'
);
```

### External content + triggers

`content='messages'` means the index doesn't keep its own copy of the text.
It reads the text from `messages` when it needs to. The catch is that it also
doesn't notice changes to `messages` by itself, so two triggers keep it in
step:

- **after insert** on `messages` (only `kind = 'msg'`): add the row to the index.
- **after delete** (only `kind = 'msg'`): send FTS5 its special `'delete'`
  command with the old values. Deleting a chat cascades to its messages, and
  each cascaded delete fires this trigger, so deleted chats leave the index too.

Date separator rows (`kind = 'date'`) are never indexed, so searching "date"
can't match a "12/05/2024" separator.

### Why trigram

The default FTS tokenizer splits text into words, so "ell" would not find
"Hello". The **trigram** tokenizer indexes every 3-character slice instead:

```
"Hello" -> hel, ell, llo
```

Any query of 3 or more characters is broken into trigrams the same way and
looked up. That gives **substring** search, the same thing the web's RegExp
does, and it is case-insensitive by default.

### Why 2-character queries use LIKE

A 2-character query has no trigram, so the index can't answer it. For those,
`searchMessages` falls back to a plain scan:

```sql
WHERE m.content LIKE '%hi%' ESCAPE '\' AND m.chat_id = ?
```

A scan of one chat (under 20k rows) is fast enough. A scan of every chat is
not worth it, so 2-character searches only work inside a chat. One character
returns nothing.

| query length | chatId given | how                    |
|--------------|--------------|------------------------|
| 3+           | either       | FTS5 `MATCH`           |
| 2            | yes          | `LIKE` in that chat    |
| 2            | no           | `[]`                   |
| 0–1          | either       | `[]`                   |

Length is counted in characters (`[...q].length`), so an emoji counts as one.

## Escaping: a security habit

Both paths take text the user typed and put it into a query language, so both
escape it.

**FTS5 has its own syntax**: `AND`, `OR`, `NOT`, `*`, `"`, `( )`, `column:`.
Passed through raw, `NOT now` would be read as an operator and `a"b` would be
a syntax error. The query is always wrapped as one quoted phrase with any `"`
doubled:

```js
`content : "${text.replace(/"/g, '""')}"`   // a"b  ->  content : "a""b"
```

**LIKE has wildcards**: `%` (anything) and `_` (one character). `0%` should
mean the characters `0` and `%`, so they're escaped with `\`:

```js
`%${text.replace(/[\\%_]/g, (c) => '\\' + c)}%`   // 0%  ->  %0\%%
```

And the value is still passed as a `?` **parameter**, never pasted into the
SQL string. Parameters stop SQL injection. The escaping above handles the
query languages *inside* the value. That's the same habit as `escapeRegExp`
in `@whatsave/core`, which the web uses before building its RegExp.

## Results

`searchMessages(db, query, { chatId, limit = 200 })` returns
`{ id, chatId, chatName, seq, sender, content, timeLabel, ts }`, newest first,
only from chats with status `'ready'`. `chatId` and `seq` are what the search
screen needs to open a chat at that message (`getWindowAround`, note 03).
