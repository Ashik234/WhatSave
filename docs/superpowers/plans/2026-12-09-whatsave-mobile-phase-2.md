# WhatSave Mobile — Phase 2 Implementation Plan (Web parity)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the rest of the web app's features to `apps/mobile`, one step at a time: search filters, jump to date, bookmarks, stats, media gallery, links list, saved searches and history.

**Architecture:** Same as phase 1. Expo Router screens in `apps/mobile/app/` call plain modules in `apps/mobile/src/`, and SQLite is the source of truth. Phase 2 adds three schema migrations (v2–v4), a pure search-query builder, and four screens that hang off Chat info. Everything a screen needs from the database goes through a `src/db/*` function that runs in Node tests.

**Tech Stack:** Phase 1's stack plus `@react-native-community/datetimepicker` and `expo-clipboard` (both native, so one dev-client rebuild in Task 1).

**Spec:** `docs/superpowers/specs/2026-12-09-whatsave-mobile-phase-2-design.md` (approved; decisions in its section 8).

## Global Constraints

Everything in the phase 0–1 plan's Global Constraints still applies. In short: Android only, development build, `npx expo install` for native packages, v58 docs before any Expo API, JavaScript only, no chat content leaves the device, no message text in release logs, pure modules don't import `react-native`/`expo-*` and use explicit `.js` extensions, every DB helper takes `db` first and passes params as one array.

Added for phase 2:

- **Migrations are append-only.** v1 has shipped to the phone: never edit it. Each new step is a new entry in `MIGRATIONS` and bumps `SCHEMA_VERSION`.
- **Per-message state is keyed by `(chat_id, seq)`**, never `messages.id`, so it survives a future re-parse (spec 3.2).
- **Timestamps are local-time milliseconds.** Day bounds come from `new Date(y, m, d)`; SQL date parts use `strftime(..., ts / 1000, 'unixepoch', 'localtime')`.
- **No new native module beyond Task 1.** If a step seems to need one, stop and ask.
- Each feature task ends with a learning note (`docs/mobile/notes/11-…` to `17-…`) and its section in `docs/mobile/phase-2-checklist.md`.

## Review Focus

1. **Upgrading a phone that already has phase 1 data.** v2–v4 must run on a v1 database with real chats and leave search, paging and deletes working. `has_media` must be backfilled. Pinned in Tasks 2, 6 and 11.
2. **Filters combined with hostile search text.** Every filter combination is built from fixed SQL fragments with `?` params; text with `"`, `*`, `NOT`, `%`, `_` still can't throw or match wrongly. Pinned in Task 3.
3. **Deleting a chat** removes its bookmarks and saved searches (cascade), not just messages. Pinned in Tasks 6 and 11.
4. **Jump to date at the edges:** a day before the first message, after the last, a day with no messages, and messages with a NULL `ts`. Pinned in Task 5.
5. **Bubbles stay memoized.** The bookmark flag reaches `MessageBubble` as a boolean prop, so a toggle re-renders one bubble, not the list. Checked in Task 7.

---

## File map

```
apps/mobile/
  package.json                       + datetimepicker, expo-clipboard; react-native 0.88.2
  app/chat/[id]/index.js             calendar button, open-at-top, long-press, bookmark flags
  app/chat/[id]/info.js              hub rows: Media, Links, Bookmarks, Stats
  app/chat/[id]/bookmarks.js         NEW bookmarks list
  app/chat/[id]/stats.js             NEW stats
  app/chat/[id]/media.js             NEW media gallery (Photos / Videos / Docs)
  app/chat/[id]/links.js             NEW links list
  app/search.js                      filters, empty-query browse, history, saved searches
  src/db/schema.js                   migrations v2, v3, v4
  src/db/messages.js                 has_media in toMessageRow / insertMessages
  src/db/search.js                   buildSearchQuery + searchMessages(…, { filters })
  src/db/jump.js                     NEW findSeqForDay
  src/db/bookmarks.js                NEW
  src/db/stats.js                    NEW
  src/db/media.js                    NEW listMedia
  src/db/links.js                    NEW listLinkMessages
  src/db/savedSearches.js            NEW
  src/search/filters.js              NEW EMPTY_FILTERS, hasFilters, dayStart/dayEnd, filterChips
  src/search/historyList.js          NEW pushHistory (pure)
  src/search/history.js              NEW kv-store wrapper (not tested in Node)
  src/chat/links.js                  NEW extractLinks (pure, uses core tokenizeMessage)
  src/chat/useMessagePages.js        focus position + re-focus on a new seq
  src/components/MessageBubble.js    bookmarked icon, onLongPress
  src/components/ActionSheet.js      NEW bottom action sheet (modal)
  src/components/FilterPanel.js      NEW search filter panel
  src/components/BarRow.js           NEW label + value + % bar (stats)
  src/components/media/MediaViewer.js NEW swipeable full-screen viewer
  test/migrations.test.mjs           NEW
  test/search.test.mjs               + filter cases
  test/filters.test.mjs              NEW
  test/jump.test.mjs                 NEW
  test/bookmarks.test.mjs            NEW
  test/stats.test.mjs                NEW
  test/media.test.mjs                NEW
  test/links.test.mjs                NEW
  test/savedSearches.test.mjs        NEW (+ pushHistory)
docs/mobile/
  notes/11-filters-as-sql.md … notes/17-kv-vs-tables.md   NEW
  phase-2-checklist.md               NEW, grows per task
```

---

### Task 1: Native packages, react-native patch, one rebuild

**Files:**
- Modify: `apps/mobile/package.json`, `package-lock.json`

- [ ] **Step 1: Read the v58 docs** for `@react-native-community/datetimepicker` (Expo's page) and `expo-clipboard`. Also check whether `expo-video`'s player has `generateThumbnailsAsync` in v58; write the answer in the commit message, because Task 9 depends on it.
- [ ] **Step 2: Install** from `apps/mobile`: `npx expo install @react-native-community/datetimepicker expo-clipboard`, then `npx expo install --check` and accept the `react-native` 0.88.2 patch.
- [ ] **Step 3: Check** — `npx expo-doctor` passes all checks; `npm test` passes; `npm run build` (web) still builds.
- [ ] **Step 4: Owner rebuilds the dev client** — `npx eas-cli build --profile development --platform android`, install the APK, open the app with `npm run mobile:tunnel`. All phase 1 behaviour still works (open a chat, search, play a voice note).
- [ ] **Step 5: Commit** — `git commit -m "chore(mobile): add datetimepicker and expo-clipboard, react-native 0.88.2"`

## Step 1 of the spec — Filters

### Task 2: Migration v2 — `has_media` and the `(chat_id, ts)` index

**Files:**
- Modify: `apps/mobile/src/db/schema.js`, `src/db/messages.js`
- Create: `apps/mobile/test/migrations.test.mjs`
- Modify: `apps/mobile/test/db.test.mjs` (user_version expectation → `SCHEMA_VERSION`)

**Interfaces:**
- `SCHEMA_VERSION = 2`. Migration v1 → v2:
  ```sql
  ALTER TABLE messages ADD COLUMN has_media INTEGER NOT NULL DEFAULT 0;
  UPDATE messages SET has_media = 1
   WHERE kind = 'msg' AND (media_path IS NOT NULL
      OR content LIKE '%[Media omitted]%' OR content LIKE '%(file attached)%');
  CREATE INDEX messages_chat_ts ON messages(chat_id, ts);
  ```
  The `UPDATE` approximates core's `hasMedia` for rows imported before v2 (comment explains the difference: core also counts text ending in a file extension).
- `toMessageRow` adds `hasMedia: Boolean(msg.hasMedia) || mediaPath != null` (date rows: false). `insertMessages` writes 11 columns (500 × 11 = 5500 params, still under the limit). Rows without `hasMedia` insert 0, so existing tests keep their row literals.
- Paging rows gain `hasMedia` (add to `ROW_COLUMNS` / `toRow`).
- Export a test hook: `MIGRATIONS` stays private; tests build a v1 DB by running `initDb` on a DB whose `user_version` is forced. Simplest: export `migrateTo(db, version)` used by `initDb` and by tests.

- [ ] **Step 1: Failing tests** (`test/migrations.test.mjs`):
  - fresh DB → `user_version` = 2, `messages` has `has_media`, index `messages_chat_ts` exists (`PRAGMA index_list(messages)`).
  - **upgrade path:** `migrateTo(db, 1)`, insert a chat with rows `{ mediaPath: 'IMG-1.jpg' }`, `{ content: '[Media omitted]' }`, `{ content: 'IMG-2.jpg (file attached)' }`, `{ content: 'hello' }`, a date row; then `initDb(db)` → `has_media` is `[1, 1, 1, 0, 0]` by seq; `searchMessages(db, 'hello')` still finds the text row; `deleteChat` still cascades.
  - `toMessageRow` maps parser `hasMedia: true` with no file → `hasMedia: true`, `mediaPath: null`.
- [ ] **Step 2: Run, expect FAIL** — `npm test -w apps/mobile`.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): schema v2 with has_media and ts index"`

### Task 3: Search query builder with filters

**Files:**
- Create: `apps/mobile/src/search/filters.js`, `apps/mobile/test/filters.test.mjs`
- Modify: `apps/mobile/src/db/search.js`, `apps/mobile/test/search.test.mjs`

**Interfaces:**
- `filters.js` (pure):
  - `EMPTY_FILTERS = { sender: null, from: null, to: null, media: false, links: false }`
  - `hasFilters(f) => boolean`
  - `dayStart(date) => ms` (local midnight), `dayEnd(date) => ms` (local 23:59:59.999)
  - `filterChips(f) => Array<{ key, label }>`, e.g. `{ key: 'from', label: 'From 3 May 2024' }`; removing a chip sets that key back to its `EMPTY_FILTERS` value.
- `search.js`:
  - `buildSearchQuery(query, { chatId = null, filters = EMPTY_FILTERS, limit = 200 }) => { sql, params } | null`
    - text clause: 3+ chars → FTS `MATCH` (existing `ftsPhrase`); exactly 2 chars **and** `chatId` → `LIKE` (existing `likePattern`); empty text **and** `hasFilters` → no text clause; anything else → `null`.
    - then, ANDed in this order, each only when set: `m.chat_id = ?`, `m.sender = ?`, `m.ts >= ?`, `m.ts <= ?`, `m.has_media = 1`, `m.has_link = 1`. Always `m.kind = 'msg' AND c.status = 'ready'`.
    - `ORDER BY m.ts DESC, m.id DESC LIMIT ?`.
  - `searchMessages(db, query, { chatId, filters, limit })` = build + run; `null` → `[]`. The phase 1 signature still works (filters default to empty).

- [ ] **Step 1: Failing tests.**
  - `filters.test.mjs`: `hasFilters(EMPTY_FILTERS)` false, true for each single key; `dayStart`/`dayEnd` of the same date are 86 399 999 ms apart; `filterChips` labels and keys.
  - `search.test.mjs` (extend the seed with a sender `B`, a media row, a link row, timestamps across three days):
    - each filter alone with a 3-char query;
    - empty query + `media` → only media rows, newest first;
    - empty query + no filters → `[]`;
    - 2-char query + filters inside a chat uses LIKE and still honours filters;
    - `from`/`to` inclusive at both ends;
    - hostile text (`'a"b'`, `'foo*'`, `'NOT now'`, `'100%'`) combined with `{ media: true }` doesn't throw;
    - `buildSearchQuery('x', {})` → `null`.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): search query builder with filters"`

### Task 4: Filter UI on the search screen

**Files:**
- Create: `apps/mobile/src/components/FilterPanel.js`, `docs/mobile/notes/11-filters-as-sql.md`, `docs/mobile/phase-2-checklist.md`
- Modify: `apps/mobile/app/search.js`

**Interfaces:**
- Consumes: `buildSearchQuery`/`searchMessages`, `filters.js`, `getSenderStats`, `getChat` (first/last ts for date limits), `DateTimePickerAndroid.open` from the datetimepicker package.
- `FilterPanel({ filters, onChange, senders | null, minTs, maxTs, colors, primary })` — a bottom panel (RN `Modal`, transparent, slides up). Rows: Sender (only when `senders` given: in-chat search), From, To, Media only (`Switch`), Links only (`Switch`), Clear all. Changes apply at once.
- `search.js`:
  - filter button (`options-outline`, tinted `primary` when `hasFilters`) right of the input;
  - chips row under the input from `filterChips`, each with an ✕;
  - the debounce effect depends on `filters` too; the empty-query-with-filters case runs the search;
  - messages: no query and no filters → the phase 1 hint; filters set and nothing found → "No messages match these filters".
  - Global search: `minTs`/`maxTs` from `MIN(first_ts)`/`MAX(last_ts)` of ready chats (add `getTsRange(db)` to `chats.js`, tested).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — in a chat: empty query + Media only lists media newest first; add a sender → narrows; From/To dialogs can't pick outside the chat's range; a chip ✕ removes one filter; a 2-letter query + Links only works; tapping a result opens the chat at it. Global search: Links only + a 3-letter query across chats.
- [ ] **Step 3: Note** `11-filters-as-sql.md` — web `.filter()` over an array on every change vs `WHERE` clauses on an index; why fragments + `?` and never string pasting; why the sender filter is in-chat only.
- [ ] **Step 4: Checklist** — create `phase-2-checklist.md` with a "Filters" section from Step 2.
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): search filters (sender, dates, media, links)"`

## Step 2 — Jump to date

### Task 5: Jump to date

**Files:**
- Create: `apps/mobile/src/db/jump.js`, `apps/mobile/test/jump.test.mjs`, `docs/mobile/notes/12-jump-to-date.md`
- Modify: `apps/mobile/app/chat/[id]/index.js`, `src/chat/useMessagePages.js`

**Interfaces:**
- `findSeqForDay(db, chatId, dayStartMs) => Promise<{ seq, ts, exact } | null>`:
  1. `SELECT seq, ts FROM messages WHERE chat_id = ? AND kind = 'msg' AND ts >= ? ORDER BY ts, seq LIMIT 1` (uses `messages_chat_ts`).
  2. None → the last message with a ts (`ORDER BY ts DESC, seq DESC LIMIT 1`).
  3. If the row at `seq - 1` is `kind = 'date'`, return that seq instead (the date pill shows at the top).
  4. `exact` = the found message's `ts` is before `dayStartMs + 86 400 000`.
  Returns `null` only for a chat with no timestamped messages.
- `useMessagePages` gains `focusPosition: 'center' | 'top'` passed through to the screen (`viewPosition` 0.5 for center; for "top" on an inverted list, try 1 and confirm on the device which value puts the row at the top of the screen, then comment why). The screen's one-shot `scrolled` ref becomes "last scrolled seq", so a second jump in the same screen scrolls again.
- Chat screen: a calendar button left of search → `DateTimePickerAndroid.open({ mode: 'date', minimumDate, maximumDate, value })` → `findSeqForDay` → `router.setParams({ seq, at: 'top' })`. When `!exact`, `ToastAndroid.show('No messages on 3 May — showing 5 May', SHORT)`. The tint only applies to message rows, not date rows.

- [ ] **Step 1: Failing tests** (`jump.test.mjs`), messages on day 1 (seq 0 date, 1–2 msgs), day 3 (seq 3 date, 4 msg), one msg with `ts` NULL:
  - pick day 1 → seq 0, exact;
  - pick day 2 → seq 3, not exact;
  - pick the day before day 1 → seq 0 (day 1's date row), not exact;
  - pick a day after day 3 → the last message's seq, not exact;
  - empty chat → `null`.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Verify on phone** — jump to a day in the middle of the largest chat: its date pill sits at the top; scroll both ways works; jump again to another day from the same screen; a day with no messages shows the toast; a US-format (MDY) chat lands on the right day.
- [ ] **Step 6: Note** `12-jump-to-date.md` — web parses date *labels* (always as DMY, wrong for US exports); here every row has a real `ts` from import, so it's one indexed lookup. **Checklist** section.
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): jump to date"`

## Step 3 — Bookmarks

### Task 6: Migration v3 — bookmarks table and queries

**Files:**
- Create: `apps/mobile/src/db/bookmarks.js`, `apps/mobile/test/bookmarks.test.mjs`
- Modify: `apps/mobile/src/db/schema.js`, `test/migrations.test.mjs`

**Interfaces:**
- `SCHEMA_VERSION = 3`. Migration v2 → v3:
  ```sql
  CREATE TABLE bookmarks (
    chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (chat_id, seq)
  );
  ```
- `bookmarks.js`:
  - `toggleBookmark(db, chatId, seq) => Promise<boolean>` (true = now bookmarked)
  - `bookmarkedSeqs(db, chatId) => Promise<Set<number>>`
  - `listBookmarks(db, chatId) => Promise<Array<{ seq, sender, content, timeLabel, ts, mediaType, createdAt }>>`, joined to `messages` on `(chat_id, seq)`, ordered by message `seq DESC` (newest message first).
  - `countBookmarks(db, chatId) => Promise<number>`
  - `removeBookmark(db, chatId, seq)`

- [ ] **Step 1: Failing tests:** toggle on/off/on; `bookmarkedSeqs` per chat (chat A's bookmark never shows in chat B — the web bug); `listBookmarks` order and content; deleting the chat empties its bookmarks; migration from v2 adds the table.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): schema v3 with bookmarks"`

### Task 7: Bookmarks UI — long-press actions, list screen, Chat info hub

**Files:**
- Create: `apps/mobile/src/components/ActionSheet.js`, `apps/mobile/app/chat/[id]/bookmarks.js`, `docs/mobile/notes/13-long-press-and-bookmarks.md`
- Modify: `apps/mobile/src/components/MessageBubble.js`, `app/chat/[id]/index.js`, `app/chat/[id]/info.js`

**Interfaces:**
- `ActionSheet({ visible, actions: Array<{ label, icon, onPress, destructive? }>, onClose, colors })` — transparent `Modal`, bottom card, backdrop tap and Android back close it. Reused by Tasks 9 and 10.
- `MessageBubble` gets `bookmarked: boolean` (small `bookmark` icon before the time) and `onLongPress(message)`. The callback is created once in the screen (`useCallback` with no item deps) so `memo()` still skips unchanged bubbles.
- Chat screen: loads `bookmarkedSeqs` on focus into state; long-press → light haptic (`expo-haptics`) + `ActionSheet` with *Bookmark / Remove bookmark* and *Copy text* (`Clipboard.setStringAsync(content)` + `ToastAndroid` "Copied"). Toggling updates the Set by copy, so only that bubble's prop changes.
- `bookmarks.js` route: list like search results (sender in `getColor`, date + time, 3 lines via `MessageText`), empty state "Long-press a message to bookmark it". Tap → back to the chat at that seq: `router.dismissTo({ pathname: '/chat/[id]', params: { id, seq } })` if v58's Expo Router has `dismissTo` (check docs), otherwise `router.push`. Long-press → *Remove bookmark*.
- Chat info: a new section above "Who are you?" with rows **Media**, **Links**, **Bookmarked messages (n)**, **Stats**, each with a chevron. In this task, only Bookmarks is wired up; the other three are added by Tasks 8–10. Register `chat/[id]/bookmarks|stats|media|links` as normal (non-modal) stack screens.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — long-press → sheet; bookmark → icon appears on that bubble only and scrolling stays smooth (React DevTools highlight, or a `__DEV__` render counter, shows one bubble re-render); Copy text pastes into another app; Chat info shows the count; the list opens the chat at the message; remove from the list; delete the chat → bookmarks gone.
- [ ] **Step 3: Note** `13-long-press-and-bookmarks.md` — web hover buttons vs long-press + sheet; `(chat_id, seq)` vs row id; the web's cross-chat bookmark bug and why a table fixes it; keeping `memo()` effective with a Set + boolean prop. **Checklist** section.
- [ ] **Step 4: Commit** — `git commit -m "feat(mobile): bookmarks, copy text and chat info hub"`

## Step 4 — Stats

### Task 8: Stats queries and screen

**Files:**
- Create: `apps/mobile/src/db/stats.js`, `apps/mobile/test/stats.test.mjs`, `apps/mobile/src/components/BarRow.js`, `apps/mobile/app/chat/[id]/stats.js`, `docs/mobile/notes/14-stats-as-queries.md`
- Modify: `apps/mobile/app/chat/[id]/info.js` (wire the Stats row)

**Interfaces:**
- `getChatStats(db, chatId) => Promise<{ messages, media, links, senders: Array<{ sender, count }>, byMonth: Array<{ month: 'YYYY-MM', count }>, byWeekday: number[7], byHour: number[24] }>`:
  - totals: one query with `SUM(has_media)`, `SUM(has_link)`, `COUNT(*)` over `kind = 'msg'`;
  - senders: reuse `getSenderStats`;
  - `byMonth`: `strftime('%Y-%m', ts / 1000, 'unixepoch', 'localtime')`, months with no messages filled with 0 in JS between first and last;
  - `byWeekday` (`%w`, 0 = Sunday) and `byHour` (`%H`), zero-filled. Rows with NULL `ts` are skipped.
- `BarRow({ label, value, max, color, colors })` — label, value, and a `View` bar with `width: value / max * 100%`.
- Screen: tiles (Messages, Media, Links); "Who talks most" (sender bars in `getColor`, count and %); "Per month" (vertical mini-bars, horizontally scrollable when long); "Busiest day" and "Busiest hour" (bars, with the top one named in a sentence, for example "Most active on Sundays around 21:00").

- [ ] **Step 1: Failing tests:** totals; senders order; `byMonth` zero-fills a gap month; weekday/hour buckets match `new Date(ts).getDay()` / `.getHours()` for each seeded ts (so the test works in any time zone); NULL ts ignored.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Verify on phone** — numbers match Chat info; % add up to ~100; the largest chat's stats open in under a second.
- [ ] **Step 6: Note** `14-stats-as-queries.md` — web computes stats once at import and stores them in the chat object; here `GROUP BY` runs on open and can't go stale; `localtime` in SQLite. **Checklist** section.
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): chat stats"`

## Step 5 — Media gallery

### Task 9: Media gallery and swipe viewer

**Files:**
- Create: `apps/mobile/src/db/media.js`, `apps/mobile/test/media.test.mjs`, `apps/mobile/app/chat/[id]/media.js`, `apps/mobile/src/components/media/MediaViewer.js`, `docs/mobile/notes/15-grids-and-viewers.md`
- Modify: `apps/mobile/app/chat/[id]/info.js` (wire the Media row with counts)

**Interfaces:**
- `listMedia(db, chatId, kind: 'photos' | 'videos' | 'docs', { beforeSeq = null, limit = 60 }) => Promise<Array<{ seq, mediaPath, mediaType, sender, ts, content }>>` — `media_path IS NOT NULL`; photos = `image`, videos = `video`, docs = `file` + `audio`; newest first, keyset by `seq < beforeSeq`.
- `countMedia(db, chatId) => Promise<{ photos, videos, docs }>`.
- Screen: three tabs (a segmented control of `Pressable`s). Photos/Videos: `FlatList numColumns={3}` with square cells from the window width, `expo-image` thumbnails (`recyclingKey`), videos show a play badge plus a thumbnail. Use `generateThumbnailsAsync` if Task 1 confirmed it, cached per seq in memory; otherwise a dark tile. Docs: rows with icon, filename (`splitMediaContent`), date; tap → share sheet like `FileAttachment`. `onEndReached` loads the next page.
- `MediaViewer({ items, startIndex, chatDir, onClose, onShowInChat })` — full-screen `Modal` with a horizontal paged `FlatList` (`pagingEnabled`, `getItemLayout` from the window width, `initialScrollIndex`). Images through `expo-image` `contentFit="contain"`; videos reuse `VideoAttachment`, playing only on the visible page. Top bar: sender + date, **Share** (`expo-sharing`) and **Show in chat**.

- [ ] **Step 1: Failing tests:** kind mapping; paging returns disjoint, newest-first pages; files missing from the export (`media_path` NULL) never appear; counts.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Verify on phone** — the sample chat ("Goa Trip") shows 4 photos, 1 video, 2 docs (voice note + PDF); a big media export scrolls the grid smoothly; the viewer swipes both ways, a video pauses when swiped away, Show in chat lands on the message, Share opens the share sheet.
- [ ] **Step 6: Note** `15-grids-and-viewers.md` — a grid is still a virtualized list; fixed cell size and `getItemLayout`; thumbnails vs full images for memory (the anti-goal); no "download" because the files are already local. **Checklist** section.
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): media gallery with swipe viewer"`

## Step 6 — Links

### Task 10: Links list

**Files:**
- Create: `apps/mobile/src/db/links.js`, `apps/mobile/src/chat/links.js`, `apps/mobile/test/links.test.mjs`, `apps/mobile/app/chat/[id]/links.js`, `docs/mobile/notes/16-one-link-rule.md`
- Modify: `apps/mobile/app/chat/[id]/info.js` (wire the Links row with a count)

**Interfaces:**
- `listLinkMessages(db, chatId) => Promise<Array<{ seq, sender, content, ts }>>` — `has_link = 1`, `seq DESC`.
- `extractLinks(rows) => Array<{ url, domain, sender, ts, seq }>` (pure) — URLs from core `tokenizeMessage` segments with `href`, in message order; `domain` = hostname without `www.`, or the URL itself when it can't be parsed.
- `groupByMonth(links) => Array<{ title: 'May 2024' | 'Unknown date', data }>` (pure) for a `SectionList`.
- Screen: `SectionList`, each row shows the domain (bold), the URL (1 line), and sender · date. Tap → `Linking.openURL`. Long-press → `ActionSheet`: *Copy link* (`expo-clipboard`), *Show in chat*, *Open*. Empty state: "No links in this chat".

- [ ] **Step 1: Failing tests:** two links in one message → two entries; trailing punctuation handled the same as bubbles (whatever `tokenizeMessage` does, so the test pins agreement with the tokenizer, not a new rule); `www.` stripped; grouping across months and NULL ts.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Verify on phone** — links list matches what's tappable in the chat; copy, open and show-in-chat work.
- [ ] **Step 6: Note** `16-one-link-rule.md` — web re-runs its own URL regex in `LinksDrawer`; here bubbles, the list and the web share core's tokenizer; why `has_link` + extract-on-read instead of a links table; why "today/this week" was replaced by months. **Checklist** section.
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): links list"`

## Step 7 — Saved searches and history

### Task 11: Migration v4, saved searches, search history

**Files:**
- Create: `apps/mobile/src/db/savedSearches.js`, `apps/mobile/src/search/historyList.js`, `apps/mobile/src/search/history.js`, `apps/mobile/test/savedSearches.test.mjs`, `docs/mobile/notes/17-kv-vs-tables.md`
- Modify: `apps/mobile/src/db/schema.js`, `test/migrations.test.mjs`, `apps/mobile/app/search.js`

**Interfaces:**
- `SCHEMA_VERSION = 4`. Migration v3 → v4:
  ```sql
  CREATE TABLE saved_searches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    query TEXT NOT NULL DEFAULT '',
    filters TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX saved_searches_chat ON saved_searches(chat_id);
  ```
- `savedSearches.js`: `saveSearch(db, { chatId | null, name, query, filters }) => id`; `listSavedSearches(db, chatId | null)` (scope `chat_id IS ?`: one chat, or all-chats searches only), newest first, `filters` parsed with missing keys filled from `EMPTY_FILTERS`; `deleteSavedSearch(db, id)`.
- `historyList.js` (pure): `pushHistory(list, query, max = 10)` — trim, ignore under 2 chars, move an existing entry to the front (case-insensitive match, keeps the new spelling), cap at `max`.
- `history.js`: `loadHistory()`, `recordSearch(query)`, `clearHistory()` over kv-store key `searchHistory` (JSON). One shared list for all scopes, like web.
- `search.js`:
  - empty input + no filters → "Recent" (history, with *Clear*) and "Saved" (this scope) instead of the hint;
  - `recordSearch(searched)` when a result is **opened**;
  - star button (when query or filters are set) → a name prompt (small `Modal` with `TextInput`; `Alert.prompt` is iOS-only) → `saveSearch`;
  - tap a saved item → restore query + filters; long-press → `ActionSheet` *Delete*.

- [ ] **Step 1: Failing tests:** `pushHistory` (dedupe, case, cap, too short); save/list/delete; the scope separates one chat's searches from the all-chats ones; filters round-trip through JSON, including an older saved row missing a key; deleting the chat removes its saved searches; migration from v3.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: Run, expect PASS.**
- [ ] **Step 5: Verify on phone** — open a result → the query shows under Recent next time; Clear empties it; save "Goa photos" (Media only, in-chat) → it shows only in that chat's search and restores both query and filters; delete it; kill and reopen the app → history and saved searches are kept.
- [ ] **Step 6: Note** `17-kv-vs-tables.md` — web `localStorage` for both; here a short string list stays in kv-store (also SQLite underneath) and structured, chat-owned data gets a table with a cascade; when data "graduates". **Checklist** section.
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): saved searches and search history"`

### Task 12: Phase 2 checklist run and wrap-up

**Files:**
- Modify: `docs/mobile/phase-2-checklist.md`, `README.md` (mobile section: one line on the phase 2 features), `docs/superpowers/specs/2026-12-09-whatsave-mobile-phase-2-design.md` (status → implemented)

- [ ] **Step 1: Complete the checklist** — add an **Upgrade** section at the top: install this build over a phone with phase 1 chats (don't clear storage); the old chats open, search works, Media only finds their media (backfill), deleting one still works.
- [ ] **Step 2: Run it on the phone** with the owner; fix failures in the task that owns them.
- [ ] **Step 3: Run all checks** — `npm test` (core + mobile), `npm run build` (web), `cd apps/mobile && npx expo-doctor`.
- [ ] **Step 4: Commit** — `git commit -m "docs(mobile): phase 2 checklist and README"`
