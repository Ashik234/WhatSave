# WhatSave Mobile App — Design

Date: 2026-12-09 · Branch: `feat/mobile-app` · Location: `apps/mobile`

## 1. Intent

WhatSave is a privacy-first viewer for WhatsApp chat exports. The web app
(`apps/web`) already does this in the browser. This project builds the native
Android app in the same monorepo.

Why, in the owner's words: use it themselves on their phone, maybe publish it
later if it turns out good, and **mostly learn how a web app is ported to
native**. The learning goal shapes the build order: the app is a port, done
one web feature at a time, and each step should make the web-vs-native
differences explicit.

The owner has completed 10 learning exercises in `apps/mobile/exercises/`
(layout, input, lists, safe area/keyboard, navigation, file picking, core
parser, SQLite, zip/media, gestures/animation). The app builds on those.

## 2. Goals, non-goals, anti-goals

**Goals**
- A daily-usable Android app: get a chat export from WhatsApp into WhatSave
  and read and search it comfortably, fully offline.
- Reuse `@whatsave/core` (parser, themes, bubble styles, sender colors).
  Move logic that both apps can share into core as it's ported.
- Stay usable after every step; each step teaches one web→native difference.
- Keep the path to a Play Store release open (it is phase 3, not now).

**Non-goals (for now)**
- iOS builds (need a paid Apple developer account). Code should stay
  cross-platform where it's free to do so, but nothing is tested on iOS.
- Any server, account system, sync, or analytics. Everything stays on the device.
- Editing or sending messages. It's a viewer.
- Rewriting the web app. Web only changes where core gains shared code.

**Anti-goals (would make this a failure even if it works)**
- Chat data leaving the phone (network calls with chat content, cloud backup
  of the DB by default, crash reporters that capture message text).
- Opening a big chat is slow or crashes on memory. That is why the storage
  design below exists.
- The learning gets lost in copy-paste: porting a web feature without
  understanding what changed and why.

## 3. Constraints

- Dev machine is Windows; target device is the owner's Android phone.
- Expo SDK 58, React Native 0.88, React 19.3, JavaScript (no TypeScript),
  same as the web app and the exercises.
- npm workspaces monorepo: `apps/web`, `apps/mobile`, `packages/core`.
  Metro uses Expo's default monorepo support (`metro.config.js` is the default).
- **Development build, not Expo Go** (decided). Built with EAS Build (cloud),
  using the owner's free Expo account (already logged in for tunnels).
  Native packages that need this: share intent, native unzip, FTS-enabled SQLite.
- Network: the phone and PC are on different networks, so the dev server is
  reached through `npm run mobile:tunnel` (Expo tunnel, needs Expo login).
- Keep using `npx expo install` for anything native, so versions match SDK 58.
- Read the versioned Expo docs (v58) before using an Expo API (`apps/mobile/AGENTS.md`).
- **Claude writes the code; the owner studies it** (decided), the same way
  the 10 exercises worked: code with explanation comments, a learning note per
  feature, and the owner runs, reads and tweaks it.
- **Chat size: under 20k messages** (owner's largest). The current
  whole-file parser is fine; no streaming parser needed.
- **Android package: `io.github.ashik234.whatsave`** (decided). Permanent,
  so it's set once in phase 0 and never changed.

## 4. Approaches considered

### 4.1 Runtime: Expo Go vs development build — **development build chosen**
- *Expo Go*: zero setup, but no "Share to WhatSave" from WhatsApp, only
  in-memory JSZip (big zips can run out of memory), and it postpones the
  native-build lesson.
- *Development build (chosen)*: one EAS build (~10–15 min) gives an APK with
  our own native modules; JS still live-reloads from the PC. It's the same
  path a Play Store release takes. Cost: setup time, and a rebuild whenever
  a native package is added.

### 4.2 Storage — **one row per message in SQLite + FTS5 chosen**
1. *Raw text, parse on every open* (Exercise 8, closest to web's Dexie
   "whole chat object"). Simplest, but a 100k-message chat is re-parsed on
   every open and search runs over everything in memory.
2. **Parse once at import, one SQLite row per message, FTS5 for search
   (chosen).** Instant open at any size, fast search, low memory. More SQL,
   and storage differs from the web app on purpose; that difference is
   itself one of the lessons.
3. *Parsed result stored as one block per chat.* No re-parse, but the
   whole chat still loads into memory and search stays in memory. The costs
   of both others with the full benefit of neither.

### 4.3 Navigation — **Expo Router** (my call, not raised as a choice)
File-based routes are the current Expo standard and feel familiar from web.
Expo Router is built on React Navigation (Exercise 5), so the same concepts
carry over.

## 5. Design

### 5.1 App structure

```
apps/mobile/
  app/                       Expo Router routes
    _layout.js               root: GestureHandlerRootView, SafeAreaProvider,
                             SQLiteProvider, ThemeProvider, share-intent listener
    index.js                 Chats list (home)
    chat/[id].js             Chat view
    chat/[id]/info.js        Chat info (stats, "I am", delete) — modal
    search.js                Global or in-chat search results
    import.js                Import progress (modal, not dismissible while running)
    settings.js              Theme / mode / bubble style / font size / about
    lab/                     Dev-only: exercise browser (hidden in release builds)
  src/
    db/                      schema, migrations (PRAGMA user_version), queries
    import/                  import pipeline (sources → unzip → parse → insert)
    theme/                   ThemeProvider + hooks built on core THEME_SCHEMES
    components/              MessageBubble, DatePill, ChatRow, ...
  exercises/                 unchanged; reachable from app/lab in dev only
```

- `index.js` (package `main`) switches to `expo-router/entry`; `App.js` goes away.
- `app/lab` is only registered when `__DEV__` is true, so release builds
  don't ship it.

### 5.2 Data model (SQLite, `expo-sqlite` with `enableFTS: true`)

```
chats
  id INTEGER PK, name TEXT, source_filename TEXT, my_name TEXT DEFAULT '',
  message_count INTEGER, media_count INTEGER,
  first_ts INTEGER, last_ts INTEGER,         -- ms epoch, nullable
  last_preview TEXT,                          -- for the chats list
  chat_dir TEXT,                              -- file:// URI of Documents/chats/<id>/
  date_order TEXT,                            -- 'DMY' | 'MDY' | 'YMD', detected per file
  parser_version INTEGER,                     -- core parser version used at import
  imported_at INTEGER

messages
  id INTEGER PK,                              -- global; also the FTS rowid
  chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,
  seq INTEGER,                                -- order within the chat
  kind TEXT,                                  -- 'msg' | 'date'
  sender TEXT, content TEXT, time_label TEXT, ts INTEGER,
  media_file TEXT, media_type TEXT,           -- basename + image|video|audio|file
  has_link INTEGER
  INDEX (chat_id, seq)

messages_fts  (FTS5, tokenize = 'trigram', external content = messages,
               columns: content, sender) kept in sync by triggers
```

- `isMe` is not stored: it's `sender === chats.my_name || sender === 'You'`
  at render time, so changing "I am" is one UPDATE, not a rewrite.
- Settings (scheme, light/dark/system, bubble style, font size) live in
  `expo-sqlite/kv-store`, not in tables.
- Migrations follow Exercise 8 (`PRAGMA user_version`, stepwise).
- **Search matches anywhere in a word, like the web app** *(Claude's call:
  the app is a port, so search should behave like web)*. FTS5 `trigram`
  covers queries of 3+ characters; 2-character queries fall back to
  `LIKE` within the open chat. Highlighting uses the same substring rule.
- **The original chat text is always kept** at `<chat_dir>/chat.txt`
  *(Claude's call)*. If the parser improves (`parser_version` bump), a
  migration can re-parse chats in place, keeping the chat id, "I am" and,
  later, bookmarks. No re-import needed.

### 5.3 Import pipeline (`src/import/`)

Sources: **share intent** (from WhatsApp's Export chat → share sheet, via
`expo-share-intent`) and **file picker** (`expo-document-picker`).

*Claude's call:* the share intent accepts **one or many files of any MIME
type**, because Android WhatsApp versions differ: some share one `.zip`
(sometimes labelled `application/octet-stream`), some share the `.txt` plus
each media file separately. A zip is recognised by its `.zip` name or its
`PK` header bytes, not by MIME type.

1. Create the `chats` row (so media has a home), status = importing.
2. Fill `Paths.document/chats/<chatId>/`: a zip is unzipped there natively
   (`react-native-zip-archive`); a multi-file share or a single `.txt` is
   copied there. Find the chat `.txt` and keep it as `chat.txt`.
3. Read the text (`expo-file-system` `File.text()`). Detect the date order
   for the whole file (see 5.3.1).
4. Build the `mediaFiles` map from the unzipped folder's listing
   (`{ basename: { url, type, filename } }`), then call core's
   `parseChatText(text, '', filename, mediaFiles)`.
5. Insert messages in one transaction, in batches (e.g. 500 rows), reporting
   progress to `app/import.js`. Fill FTS via triggers.
6. Update chat metadata (counts, first/last ts, preview); open the chat.
On failure: delete the chat row (cascade) and its media folder; show the error.

Duplicate imports of the same chat create a second chat for now
(re-import/merge is out of scope for phase 1).

#### 5.3.1 Date order detection (core change)

Today the parser guesses day/month order **line by line** and assumes
day-first when both numbers are 12 or under. On a month-first export, `3/4/24`
becomes 3 April while `3/15/24` is read correctly, so one chat gets mixed
timestamps; the date pills hide it because they show the raw string.

*Claude's call:* core scans all message dates in the file once. Any first
part over 12 means DMY; any second part over 12 means MDY; a 4-digit first
part means YMD. If nothing decides it, use DMY (the current default).
`parseChatText` then uses that one order for the whole file and returns it,
and the app stores it in `chats.date_order`. The web app benefits too.

### 5.4 Chat view and paging

- Inverted `FlatList` over `messages` for the chat, paged by `seq`:
  open at the newest 200, load older pages on `onEndReached`.
- Opening at a specific message (search result, later jump-to-date) loads a
  window around its `seq` and pages in both directions.
- Bubbles use core's theme colors and bubble styles (rem → dp conversion as
  in Exercise 7), sender colors from `getColor`, images via `expo-image`
  with a full-screen viewer (Exercise 9).
- **Video and voice notes play inside the app** *(Claude's call: the web
  plays media inline)*, with `expo-video` and `expo-audio`. Both are
  included in the phase 0 build so phase 1 doesn't need another EAS build.
  Other files (PDF, docs) open in another app through the Android share sheet.
- Message text formatting: core's `formatMessageContent` returns **HTML**,
  which RN can't render. Add a platform-neutral tokenizer to core
  (segments: text / bold / link / search-highlight). Mobile renders segments
  as nested `<Text>`; the web can adopt it later. This is a deliberate
  web→native lesson.

### 5.5 Theme

A `ThemeProvider` exposes `{ colors, primary, bubbleStyle, fontScale, mode }`
built from core's `THEME_SCHEMES` and `bubbleStyles`, with mode
`system | light | dark` (`useColorScheme`, Exercise 10).

### 5.6 Phases

**Phase 0 — Foundation**
- Branch `feat/mobile-app`. Switch to Expo Router; move the exercises behind
  the dev-only `app/lab`.
- Add `expo-dev-client`, `eas.json` (development profile, Android APK),
  `android.package = io.github.ashik234.whatsave`, and every native package
  phase 1 needs, so it's one build: `expo-sqlite` (FTS on), `expo-share-intent`,
  `react-native-zip-archive`, `expo-video`, `expo-audio`, `expo-router`.
- First EAS development build installed on the phone; dev server via tunnel.

**Phase 1 — Daily driver**
- Import from the share sheet and the picker, txt and zip, with progress.
- Chats list (preview, date, count, delete), chat view with paging and
  media, "I am" selection.
- Search: in-chat and across all chats (FTS5), results open the chat at the message.
- Settings: scheme, mode, bubble style, font size.

*Plan scope (Claude's call):* the first implementation plan covers phases 0
and 1 only. Phases 2 and 3 each get their own design pass and plan later,
because bookmarks, saved searches and filters-on-FTS need storage design
that would be guesswork now.

**Phase 2 — Web parity** (one feature per step, in roughly this order)
Filters (sender, date range, media only, links only) · jump-to-date ·
bookmarks · stats · media gallery · links list · saved searches/history.

**Phase 3 — Publish**
Icon and splash, production build profile (AAB), versioning, Play Store
listing, privacy policy (states nothing leaves the device), Android backup
rules that exclude the DB by default.

### 5.7 Learning notes

Each ported feature gets a short note in `docs/mobile/notes/`, **written by
Claude** for the owner to read: what the web does, what native does instead,
and why, pointing at the exact files. Code carries explanation comments at
the places that differ from web, like the exercises did. This is the owner's
main goal, so the notes are part of "done", not an extra.

### 5.8 Testing

- Core: unit tests for the parser, date-order detection and the new
  tokenizer, with Node's built-in `node --test` (no browser or RN needed).
- Mobile: tests for pure modules (DB query builders, import helpers) where
  cheap; everything else is verified by hand on the phone with a written
  checklist per phase.

## 6. Left to the builder

- Component breakdown and styling details within the theme system.
- Exact page sizes and insert batch sizes.
- Package versions (always via `npx expo install`).
- How the dev-only `app/lab` route is registered and hidden.
- Error and empty states, as long as no message text is logged in release builds.
