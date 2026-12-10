# 11 — Filters: `.filter()` on an array vs `WHERE` clauses

Code: `apps/mobile/src/search/filters.js` (the filters as plain data),
`apps/mobile/src/db/search.js` (`buildSearchQuery`),
`apps/mobile/src/components/FilterPanel.js` and `apps/mobile/app/search.js`.
Schema: migration v2 in `apps/mobile/src/db/schema.js`.
Tests: `apps/mobile/test/filters.test.mjs`, `search.test.mjs`, `migrations.test.mjs`.

## Web: filter the array, twice

The web app has two filter UIs for one idea:

- `FilterDrawer` (date range + media only) filters the **whole message list**
  in `App.jsx` with `messages.filter(...)`;
- the search toolbar has its own panel (sender, dates, media, links) applied
  to **search results** in `ChatInterface.jsx`, again with `.filter(...)`.

Both run over the full in-memory array on every change. Fine for one chat
that's already loaded; it's the same "touch every message" cost as search.

## Mobile: one filters object, turned into SQL

There is one filters object, the same shape everywhere:

```js
{ sender: null, from: null, to: null, media: false, links: false }
```

- `filters.js` treats it as plain data: is anything set (`hasFilters`), what
  chips to show (`filterChips`), and the day bounds for dates.
- `buildSearchQuery(query, { chatId, filters })` turns it into SQL: one
  `AND` clause per active filter, on top of the text clause (FTS / LIKE /
  none).
- Saved searches (step 7) will store the same object as JSON.

So "Media only" isn't a loop over messages; it is `m.has_media = 1` in a
`WHERE`, and SQLite answers it.

### Fixed fragments, values as `?`

```js
if (f.sender) { where.push('m.sender = ?'); params.push(f.sender); }
if (f.from != null) { where.push('m.ts >= ?'); params.push(f.from); }
```

The SQL text is built **only** from strings written in the code. Everything
the user controls (search text, sender name, dates) goes in `params` and is
bound to a `?`. SQLite treats a bound value as data, so a sender called
`x' OR 1=1 --` is just a name that matches nobody. The rule is: never paste
a value into SQL, even one you think is safe. The tests throw `"`, `*`,
`NOT`, `%` and `_` at it, combined with filters.

The search text gets one more layer, because FTS5 has its own query
language: it's wrapped as a quoted phrase (note 04).

### Why the `(chat_id, ts)` index

A date filter asks "messages in this chat between two times". Without an
index SQLite reads every row of the chat and checks `ts`. With
`INDEX messages_chat_ts (chat_id, ts)` (added in schema v2) it jumps to the
first matching time and reads forward. Jump to date (step 2) uses the same
index. Sender, media and links get no index: a single chat's rows are
already found through `(chat_id, seq)`, and checking a few thousand rows for
a flag is fast. No index without a measurement saying it's needed.

### `has_media`, and upgrading a phone's database

Media only should also find `[Media omitted]` messages (the file isn't in
the export, but it *was* media). `media_path` can't say that, so v2 adds a
`has_media` column. New imports copy core's `msg.hasMedia`. Chats imported
before v2 already exist on the phone, so the migration fills the column in
with an `UPDATE`. It uses core's rule minus one case (text ending in a file
extension), because that case needs a regex and SQLite has none built in.

`migrateTo(db, version)` exists for the tests: build a v1 database, put
"old" rows in it, then run `initDb` like the app does and check the upgrade.

## Filters apply at once

Web's drawer has an **Apply** button. Here each change calls `onChange`
immediately: the search is already debounced (250 ms), so there's no cost,
and on a phone one tap less matters. With a filter set, an **empty search
box is allowed**: "Media only" with no text lists all media, newest first.

## Native pieces

- **Bottom panel = `<Modal transparent>`.** Android draws it as a separate
  window over the screen. The dimmed backdrop and card are ordinary Views;
  the back button arrives as `onRequestClose`.
- **Dates = `DateTimePickerAndroid.open(...)`.** There's no
  `<input type="date">`. It's an imperative call that shows Android's own
  calendar dialog, and `minimumDate`/`maximumDate` grey out days outside the
  chat. From/To limit each other, so a range can't be picked backwards.
- **Day bounds in local time.** Message times are local-time ms, so From is
  `new Date(y, m, d)` (local midnight) and To is the next midnight minus
  1 ms. That way the picked To day is included.

## Why the sender filter is in-chat only

Senders are per chat: "Mom" in one chat and "Mom" in another may be
different people, and a global list would be every name in every chat. In
global search, the panel hides the Sender row.

## Review fix: schema v5 finishes the backfill

v2's backfill looked for `(file attached)` in the text. But when the file
is **not** in the export, core's parser rewrites the text to
`📎 IMG-2.jpg`, so chats imported in phase 1 from a text-only export kept
`has_media = 0` for every attachment. A shipped migration is never edited,
so v5 adds the missing case:
`UPDATE messages SET has_media = 1 WHERE kind = 'msg' AND has_media = 0 AND content LIKE '📎 %'`.
The v1 test fixture now uses the text the parser really writes. Before,
it used `IMG-2.jpg (file attached)`, which the parser never produces for
a missing file, so the test passed and hid the bug.
