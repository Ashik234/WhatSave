# WhatSave Mobile App — Phase 2 Design (Web parity)

Date: 2026-12-09 · Location: `apps/mobile` · Builds on:
[the phase 0–1 design](2026-12-09-whatsave-mobile-app-design.md)

Status: **implemented** (branch `feat/mobile-phase-2`; decisions in section 8). Decisions marked *(Claude's call)*
were accepted by the owner as written.

## 1. Intent

Phase 1 made the app a daily driver: import, read, search, theme. Phase 2
ports the rest of what the web app can do, **one feature per step**, in the
order the first spec set:

1. Filters (sender, date range, media only, links only)
2. Jump to date
3. Bookmarks
4. Stats
5. Media gallery
6. Links list
7. Saved searches and search history

The first spec held phase 2 back because "bookmarks, saved searches and
filters-on-FTS need storage design that would be guesswork now". This doc is
that storage design, plus where each feature lives on screen.

The goals, non-goals and anti-goals of the first spec still hold. In
particular: nothing leaves the phone, a big chat must stay fast, and every
step comes with a learning note on what changed from web and why.

## 2. What the web app does today

Read from `apps/web/src` so the port copies the behaviour, not the bugs.

| Feature | Web implementation | Worth keeping | Worth not copying |
|---|---|---|---|
| Chat filter | `FilterDrawer`: date range + "media only" filter the **whole chat view** (`App.jsx` re-filters the message array) | Date range, media only | Filtering in memory on every change |
| Search filters | `SearchToolbar` panel: sender, from, to, media only, has links; applied to search results only | All five filters | Two separate filter UIs for one idea |
| Jump to date | `DateSheet`: scans date-separator labels with `parseExportDateLabel`, scrolls to the closest earlier day | "Closest day on or before" rule | `parseExportDateLabel` **always assumes DMY**, so it jumps to the wrong day on US exports |
| Bookmarks | Message ids in `localStorage.bookmarkedMessages` | Toggle per message, list, jump to it | Ids are the message's index in *any* chat, so a bookmark in chat A shows up on the same index in chat B |
| Stats | `StatsDrawer`: total, media, per-sender % bars | All of it | — |
| Media gallery | `MediaGalleryDrawer`: grid of images/videos, filter tabs, slideshow | Grid, tabs, swipe viewer | Download button (the files are already on the phone) |
| Links | `LinksDrawer`: URL regex over every message, copy/open, "today/week/month" filter | List, open, copy, domain | "Today/week" is measured from *now*, so it's empty for any old export |
| Saved searches | `localStorage.savedSearches`: name + query + filters | Name, query, filters | Not tied to a chat, though senders differ per chat |
| Search history | Last 10 queries in `localStorage.searchHistory` | Last 10, clear | — |

What phase 1 already covers on mobile: total messages, media files and the
per-sender counts appear in Chat info (`app/chat/[id]/info.js`), and
`has_link` is already stored per message.

## 3. Approaches considered

### 3.1 Where filters apply — **search screen only** *(Claude's call)*

1. *Filter the chat view itself, like the web's FilterDrawer.* The chat list
   would page over a filtered set. Works with seq-keyed paging (add the
   filter to every page query), but date pills, "load newer/older",
   open-at-message and the tint all have to understand gaps. It also hides
   context: a media-only chat view shows photos with no surrounding talk.
2. **Filters live on the search screen (chosen).** One filter set (sender,
   from, to, media, links) works with or without a query. An empty query
   plus filters *browses*: "every link Priya sent in March". Each result
   opens the full chat at that message (already built in phase 1), so you
   always see the context. One UI instead of web's two.

Cost: there is no "read only March as a chat" mode. Jump to date (step 2)
covers most of that need.

### 3.2 Where per-message state lives — **new tables keyed by (chat_id, seq)**

Bookmarks need to point at a message. Options:

1. *`messages.id`.* Simple, but the first spec plans to re-parse chats in
   place when the parser improves (`parser_version`), which deletes and
   re-inserts rows with new ids. Bookmarks would point at nothing.
2. **`(chat_id, seq)` (chosen).** `seq` is the message's position in the
   export file. A re-parse with the same parser behaviour gives the same seq,
   so bookmarks survive. `ON DELETE CASCADE` from `chats` removes them with
   the chat.
3. *A flag column on `messages`.* No join, but lost on re-parse for the same
   reason as 1.

### 3.3 Settings-like data — **kv-store for history, a table for saved searches**

Search history is a short list of strings that nothing queries: it goes in
`expo-sqlite/kv-store` beside the theme settings. Saved searches have a
name, a query, filters and belong to a chat (or to "all chats"), and are
deleted with their chat: that's a table.

### 3.4 Screen entry points — **Chat info becomes the hub** *(Claude's call)*

The chat header has two icons today (search, info). Adding five more icons
won't fit, and React Native has no built-in dropdown menu. WhatsApp itself
puts *Media, links and docs*, *Starred messages* and similar entries in the
contact-info screen, so this app does the same: Chat info gets a row for
each. Only **jump to date** gets its own header icon (calendar), because it
is used *while reading*.

## 4. Native packages: one rebuild at the start

Phase 2 needs two native modules. Both are added **before step 1**, together
with the `react-native` 0.88.1 → 0.88.2 patch `expo-doctor` asks for, so the
whole phase needs **one** EAS development build:

| Package | For | Why native |
|---|---|---|
| `@react-native-community/datetimepicker` | Date range filter, jump to date | Android's own date dialog |
| `expo-clipboard` | Copy message (bookmarks step), copy link | System clipboard |

Install with `npx expo install` (SDK 58 versions), read their v58 docs
first, rebuild the dev client, then start step 1.

Video thumbnails for the gallery: check whether `expo-video` in SDK 58 can
generate thumbnails (`generateThumbnailsAsync` on the player). If it can't,
show a dark tile with a play icon instead. **No third native module** just for
thumbnails.

## 5. Data model changes

One migration per step that needs one, appended to `MIGRATIONS` in
`src/db/schema.js` (never edit a shipped step). The final shape:

```
messages                                   -- existing table
  + has_media INTEGER NOT NULL DEFAULT 0   -- v2 (step 1)
  INDEX messages_chat_ts (chat_id, ts)     -- v2 (step 1)

bookmarks                                  -- v3 (step 3)
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (chat_id, seq)

saved_searches                             -- v4 (step 7)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,  -- NULL = all chats
  name TEXT NOT NULL,
  query TEXT NOT NULL DEFAULT '',
  filters TEXT NOT NULL DEFAULT '{}',      -- JSON, see 6.1
  created_at INTEGER NOT NULL

kv-store key 'searchHistory'               -- JSON array, newest first, max 10
```

Notes:

- **`has_media` is separate from `media_path`.** `media_path` is set only
  when the file is in the export. "Media only" should also find
  `[Media omitted]` messages, like the web (core's `hasMedia`). New imports
  take core's `msg.hasMedia` in `toMessageRow`. The v2 migration backfills
  existing rows in SQL:
  `media_path IS NOT NULL OR content LIKE '%[Media omitted]%' OR content LIKE '%(file attached)%'`.
  That's core's rule minus its "text ends in a file extension" case. Close
  enough for chats imported before v2, and exact for everything after.
- **`(chat_id, ts)` index:** used by date filters and by jump to date. With
  under 20k messages per chat, everything else (sender, media, links)
  scans a single chat's rows through the existing `(chat_id, seq)` index.
  That's fast enough, so no more indexes until a measurement says otherwise.
- **`has_link` stores a flag, not the URLs.** The links list reads
  `has_link = 1` rows and pulls the URLs out with core's `tokenizeMessage`
  (its link segments), so links are recognised by the same rule that makes
  them tappable in bubbles. A `links` table would be faster but duplicates
  data for a list that's opened rarely.
- Timestamps are local-time ms (from the parser). Day bounds for filters and
  jump to date are built in local time: `new Date(y, m, d).getTime()`.

## 6. Features, step by step

Each step = code + tests for the pure parts + a learning note in
`docs/mobile/notes/` (continuing from `10-media.md`) + its section in a
phase 2 device checklist.

### 6.1 Step 1 — Filters (migration v2)

**Screen:** `app/search.js` gets a filter button beside the input
(`options-outline`; tinted when filters are active) that opens a bottom panel
with:

- **Sender**: only in in-chat search (senders differ per chat). Picked from
  `getSenderStats`, which already exists.
- **From / To**: date-picker dialogs, limited to the chat's
  `first_ts`…`last_ts` (whole range of all chats for global search).
- **Media only**, **Links only**: switches.
- **Clear all**.

Active filters show as removable chips under the input.

**Rules** *(Claude's call)*:
- Filters apply immediately (no "Apply" button, unlike web's drawer): the
  search is already debounced.
- With filters set, an **empty query is allowed** and lists the matches,
  newest first, up to the existing 200 limit. Without filters, the query
  length rules from phase 1 still apply (3+ letters, 2 inside a chat).
- Results look and open exactly as now.

**Code:** split `searchMessages` into a pure builder
`buildSearchQuery(query, { chatId, filters, limit }) -> { sql, params }` and
a thin runner. The builder ANDs one clause per active filter onto the
existing FTS / LIKE / no-text base. It's pure, so all combinations get Node
tests, including the `"` / `*` / `NOT` cases phase 1 already guards.

Filters shape, also what saved searches store:
`{ sender: string|null, from: ms|null, to: ms|null, media: bool, links: bool }`
(`to` is the *end* of the picked day).

**Lesson (note 11):** web filters a JS array with `.filter()` on every
change. Here the filter becomes `WHERE` clauses that SQLite runs against an
index. Why the date clause needs `(chat_id, ts)`, and why the query is built
from fixed fragments with `?` parameters, never by pasting user text.

### 6.2 Step 2 — Jump to date

**Screen:** calendar icon in the chat header → Android date dialog, limited
to the chat's first/last day.

**Rule:** open at the **first message on or after** the picked day. If the
picked day has no messages, that's the next day that does, and a short
toast says "No messages on 3 May — showing 5 May". After the last message,
use the last message. *(Web picks the closest day **before**. "On or after"
is how WhatsApp's own date search feels, and it never lands on a day you
didn't ask for without saying so. Claude's call.)*

**Code:** `findSeqForDay(db, chatId, dayStartMs)`:
`SELECT seq FROM messages WHERE chat_id = ? AND kind = 'msg' AND ts >= ?
ORDER BY ts, seq LIMIT 1` (uses the v2 index). If the row just before it
is that day's date separator, open at the separator so the date pill shows
at the top.
Then reuse phase 1's open-at-message path (`router.setParams({ seq })` →
`useMessagePages` loads a window around it), with one change: a
`position: 'top'` option so the pill lands at the top of the screen instead
of the middle.

Messages without a timestamp (`ts` NULL) are skipped by this query. That's
fine because only system lines lack one.

**Lesson (note 12):** web parses date *labels* back into dates (and gets US
order wrong). Here every message already carries a real timestamp from
import, parsed with the chat's detected `date_order`, so the question is one
indexed lookup.

### 6.3 Step 3 — Bookmarks (migration v3)

**Screen:**
- **Long-press a bubble** → a small action sheet: *Bookmark / Remove
  bookmark*, *Copy text*. A bookmarked bubble shows a small bookmark icon
  next to its time.
- Chat info → **Bookmarked messages (n)** → `app/chat/[id]/bookmarks.js`:
  list like search results (sender, date, 3 lines). Tap opens the chat at
  the message; swipe or long-press removes.

The action sheet is a small modal component of our own (RN has none built
in). It uses haptics on open (`expo-haptics`, already installed).

**Code:** `src/db/bookmarks.js`: `toggleBookmark`, `listBookmarks` (join
`messages` on `(chat_id, seq)`), `bookmarkedSeqs(chatId)`. The chat
screen loads `bookmarkedSeqs` once, as a `Set`, and passes a boolean prop to
each bubble, so `memo()` keeps working (the reason `MessageBubble` takes
only props).

**Lesson (note 13):** web hover buttons vs. native long-press, why the key
is `(chat_id, seq)` and not the row id (3.2), and how a per-chat table fixes
web's "bookmark appears in another chat" bug.

### 6.4 Step 4 — Stats

**Screen:** Chat info → **Stats** → `app/chat/[id]/stats.js`.

- **Parity with web:** messages, media, links, and per-sender share bars
  (count and %).
- **Cheap extras** *(Claude's call, drop if unwanted)*: messages per month
  (bar strip), busiest weekday and hour. Each is one `GROUP BY` with
  `strftime(..., ts / 1000, 'unixepoch', 'localtime')`.

Bars are plain `View`s with a width %, no chart library. Colors from the
theme. Sender bars use `getColor(sender)` like the bubbles.

**Lesson (note 14):** web computes stats in JS over the whole array at
import and stores them in the chat object. Here they are aggregate queries
run when the screen opens, so they never go stale (for example, after a
re-parse).

### 6.5 Step 5 — Media gallery

**Screen:** Chat info → **Media** → `app/chat/[id]/media.js`.

- Tabs: **Photos · Videos · Docs** (web has only images/videos; docs and
  voice notes are files too, so a Docs tab lists them as rows).
- Photos/Videos: 3-column grid (`FlatList numColumns={3}`), newest first,
  paged like the chat. Thumbnails through `expo-image` (it caches and
  downsamples). Videos per section 4.
- Tap → full-screen viewer that **swipes left/right** between items: a
  horizontal paged `FlatList` over the same rows. It reuses phase 1's
  `ImageViewer` / `VideoAttachment`. The viewer has **Show in chat** (open
  at that seq) and **Share** (Android share sheet, like files in phase 1).
- No "download": the files already live in the app's folder.

**Code:** `listMedia(db, chatId, kind, { beforeSeq, limit })` over
`media_path IS NOT NULL`, keyset-paged by seq like `getOlderPage`.

**Lesson (note 15):** a grid is still a virtualized list. Why `numColumns`
needs fixed-size cells, and why thumbnails come from `expo-image` rather
than full images (memory, the anti-goal).

### 6.6 Step 6 — Links list

**Screen:** Chat info → **Links** → `app/chat/[id]/links.js`.

- One row per link: domain (bold), full URL, sender and date. **Grouped by
  month** in section headers (`SectionList`), newest first. That replaces
  web's "today / this week" filter, which is always empty for old exports.
- Tap → open in browser (`Linking.openURL`, as message links do).
  Long-press → *Copy link* (`expo-clipboard`) / *Show in chat*.

**Code:** `listLinkMessages(db, chatId)` reads `has_link = 1` rows. A pure
`extractLinks(rows)` uses core's `tokenizeMessage` to emit
`{ url, domain, sender, ts, seq }`, and is tested in Node.

**Lesson (note 16):** one source of truth for "what is a link" (core's
tokenizer) shared by bubbles, the links list and the web.

### 6.7 Step 7 — Saved searches and history (migration v4)

**Screen** (`app/search.js`):
- **History:** with an empty input and no filters, show the last 10 searches
  as tappable rows, with *Clear*. A query is recorded when the user **opens
  a result** from it, not on every keystroke (the search is live, so there's
  no "submit" moment like web's Enter key). *(Claude's call)*
- **Save:** a star button when there's a query or a filter → name prompt →
  saved with the current scope (this chat, or all chats).
- **Saved list:** shown under history, scoped the same way. Tap restores
  query + filters; long-press deletes.

**Code:** `src/db/savedSearches.js`, and `src/search/history.js` on
kv-store (push to front, dedupe, cap 10; pure list logic tested in Node).

**Lesson (note 17):** `localStorage` vs `kv-store` (same idea, backed by
SQLite) and when data graduates from a key-value blob to a real table.

## 7. Testing

- **Node (`npm test`)**, same harness as phase 1 (`test/helpers/nodeDb.mjs`):
  - migrations v2–v4 from an empty DB **and** from a v1 DB with data
    (backfill of `has_media`, cascade from `chats` into the new tables);
  - `buildSearchQuery`: every filter alone and combined, with and without
    query text, FTS and LIKE paths, hostile input;
  - `findSeqForDay`: exact day, empty day, before first, after last;
  - bookmarks toggle/list/cascade; `extractLinks`; history list logic.
- **Device:** `docs/mobile/phase-2-checklist.md`, one section per step,
  written as each step lands, like phase 1.
- `expo-doctor` clean before the rebuild in section 4.

## 8. Decisions (owner, 2026-12-09)

The owner accepted Claude's recommendations on the open questions:

1. **Filters live on the search screen only (3.1).** Web's "filter the whole
   chat view" is dropped.
2. **Jump to date opens at the first message on or after the picked day
   (6.2)**, with a toast when that's a later day.
3. **Stats include the extras (6.4):** messages per month, busiest weekday
   and hour.
4. **Order stays as listed:** filters first, then jump to date, bookmarks,
   stats, media, links, saved searches.

Implementation plan:
[`2026-12-09-whatsave-mobile-phase-2.md`](../plans/2026-12-09-whatsave-mobile-phase-2.md).

## 9. Out of scope for phase 2

- **Re-import / merge of the same chat** (still creates a second chat).
  It needs its own design: matching messages across two exports with
  different date formats and edited lines. It's a candidate for phase 2.5.
- Link previews (the web fetches page metadata; that's a network call with
  chat content, an anti-goal).
- Bulk select / export of messages (web's `BulkOperationsToolbar`).
- Font family setting (web has it; it needs bundled fonts, so it belongs with
  phase 3's assets work).
- Keyboard shortcuts (web only).

## 10. Left to the builder

- Exact layout of the filter panel, action sheet, grid spacing, stats bars.
- Page sizes for the gallery and links list.
- Wording of toasts and empty states (no message text in release logs).
- Whether bookmarks get a global "all chats" list later.
