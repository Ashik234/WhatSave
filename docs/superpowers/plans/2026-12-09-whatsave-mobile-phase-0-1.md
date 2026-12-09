# WhatSave Mobile — Phase 0 + 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `apps/mobile` from an exercise switcher into a daily-usable Android WhatSave app: share or pick a WhatsApp export, store it in SQLite, read it with paging and media, search it, and theme it.

**Architecture:** Expo Router screens in `apps/mobile/app/` over plain modules in `apps/mobile/src/`. SQLite (one row per message + FTS5 trigram index) is the source of truth. Import is a dependency-injected pipeline (file system and unzip passed in) so it runs in Node tests. Shared, platform-neutral logic (date-order detection, message tokenizer) goes into `@whatsave/core`.

**Tech Stack:** Expo SDK 58, React Native 0.88, React 19.3, JavaScript (ESM), Expo Router, expo-dev-client + EAS Build, expo-sqlite (FTS5), expo-share-intent 9, react-native-zip-archive 9, expo-file-system (object API), expo-video, expo-audio, expo-sharing, expo-image, react-native-reanimated 4 / gesture-handler 3, Node 22 `node:test` + `node:sqlite` for tests.

**Spec:** `docs/superpowers/specs/2026-12-09-whatsave-mobile-app-design.md`

## Global Constraints

- Android only; nothing is tested on iOS. Android package: `io.github.ashik234.whatsave`.
- Development build via EAS (not Expo Go) from Task 4 on. Free Expo account; the owner runs `eas` commands.
- Install native packages with `npx expo install` (from `apps/mobile`) so versions match SDK 58. Read v58 Expo docs before using an Expo API.
- JavaScript only, no TypeScript. Same code style as the exercises.
- Claude writes the code; the owner studies it. Every task that ports a web behavior ends with a learning note in `docs/mobile/notes/NN-<topic>.md` (what web does, what native does, why, with file links) and explanation comments at the places that differ from web.
- No chat content leaves the device: no network calls with chat data, no analytics, no logging of message text outside `__DEV__`.
- Owner's chats are under 20k messages: the whole-file parser is fine, no streaming.
- Pure modules under `apps/mobile/src/db`, `src/import`, `src/theme/units.js`, `src/chat/isMine.js` must not import `react-native` or `expo-*` (they run in Node tests) and must use explicit `.js` extensions in relative imports.
- Every DB helper takes the database object as its first argument and passes SQL params as **one array** (`db.runAsync(sql, [a, b])`), which both expo-sqlite and the Node test adapter accept.
- Search matches substrings like the web app: FTS5 `trigram` for queries of 3+ characters; 2-character queries use `LIKE` inside one chat only; shorter queries return nothing.
- The original chat text is always kept at `<chat_dir>/chat.txt`.

## Review Focus

1. **Exports starting with a byte-order mark (U+FEFF)** — common in iOS and some Android exports — should still parse their first message. Pinned in Task 1.
2. **Search text containing FTS syntax** (`"`, `*`, `-`, `(`, `NOT`, `%`, `_`) should be treated as literal text and never throw. Pinned in Task 6.
3. **Deleting a chat** should remove its messages, its search-index rows and its folder; foreign keys must be on for every connection, not just the first. Pinned in Tasks 5 and 6.
4. **A zip with several `.txt` files, `__MACOSX/` entries or nested folders** should import the real chat text and link media in subfolders. Pinned in Task 7.
5. **A shared file that isn't a chat** (no parseable messages) should fail with a clear message and leave no empty chat and no folder behind; an import interrupted by the app being killed should be cleaned up on next start. Pinned in Tasks 5, 7 and 9.

---

## File map

```
packages/core/
  package.json                    + "test" script
  src/dateOrder.js                NEW detectDateOrder
  src/parser.js                   uses one date order per file, strips BOM, PARSER_VERSION
  src/tokenize.js                 NEW tokenizeMessage
  src/index.js                    + exports
  test/dateOrder.test.mjs         NEW
  test/parser.test.mjs            NEW
  test/tokenize.test.mjs          NEW
apps/mobile/
  package.json                    main → expo-router/entry, "test" script
  app.json                        scheme, android.package, plugins
  eas.json                        NEW
  .gitignore                      + /android /ios
  index.js, App.js                DELETED
  app/_layout.js                  root providers + Stack
  app/+native-intent.js           share-intent deep links → /import
  app/index.js                    chats list (home)
  app/chat/[id]/index.js          chat view
  app/chat/[id]/info.js           chat info modal
  app/search.js                   search
  app/import.js                   import progress modal
  app/settings.js                 settings
  app/lab/index.js, [id].js       dev-only exercise browser
  src/db/schema.js                DB_NAME, initDb
  src/db/chats.js                 chat queries
  src/db/messages.js              toMessageRow, insertMessages, paging
  src/db/search.js                searchMessages
  src/import/detect.js            isZip, pickChatTxt, chatTitleSource
  src/import/mediaMap.js          mediaTypeOf, buildMediaFiles
  src/import/importChat.js        ImportError, importChat
  src/import/nativeFs.js          expo-file-system + zip adapter (device only)
  src/import/pendingImport.js     hand-off of files to /import
  src/theme/units.js              remToDp, toRNStyle, bubbleShape, resolveMode
  src/theme/ThemeProvider.js      ThemeProvider, useTheme
  src/chat/isMine.js              isMine
  src/chat/useMessagePages.js     paging hook
  src/components/…                ChatRow, MessageBubble, MessageText, DatePill, media/*
  test/helpers/nodeDb.mjs         expo-sqlite-shaped adapter over node:sqlite
  test/helpers/tempFs.mjs         fs adapter over a temp dir
  test/*.test.mjs
docs/mobile/notes/01…10-*.md      learning notes
docs/mobile/phase-1-checklist.md  device checklist
```

---

## Phase 0 — Foundation

### Task 1: Core — one date order per file, BOM handling, parser version

**Files:**
- Create: `packages/core/src/dateOrder.js`, `packages/core/test/dateOrder.test.mjs`, `packages/core/test/parser.test.mjs`
- Modify: `packages/core/src/parser.js` (`parseChatText`, `parseChatData`, `parseMessageTimestamp`), `packages/core/src/index.js`, `packages/core/package.json`, root `package.json`

**Interfaces:**
- Produces: `detectDateOrder(text: string) => 'DMY' | 'MDY' | 'YMD'`
- Produces: `parseChatText(text, myName = '', filename = 'Chat', mediaFiles = {}, options = {}) => { messages, stats, chatName, dateOrder }`. `options.dateOrder` overrides detection. Message objects keep their current shape.
- Produces: `PARSER_VERSION = 2` (exported).
- `parseChat(file, myName, onProgress)` (web) keeps its signature and gets the same behavior.

- [ ] **Step 1: Add test scripts.** `packages/core/package.json`: `"scripts": { "test": "node --test \"test/**/*.test.mjs\"" }`. Root `package.json`: `"test": "npm test -w packages/core && npm test -w apps/mobile"` (the mobile script arrives in Task 5; until then run core alone).

- [ ] **Step 2: Write the failing tests**

```js
// packages/core/test/dateOrder.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDateOrder } from '../src/index.js';

test('first part > 12 → DMY', () => assert.equal(detectDateOrder('25/03/2024, 10:00 - A: hi'), 'DMY'));
test('second part > 12 anywhere → MDY', () =>
  assert.equal(detectDateOrder('3/4/24, 9:00 AM - A: x\n3/15/24, 9:01 AM - A: y'), 'MDY'));
test('4-digit first part → YMD', () => assert.equal(detectDateOrder('2024-03-04, 10:00 - A: hi'), 'YMD'));
test('only ambiguous dates → DMY', () => assert.equal(detectDateOrder('03/04/2024, 10:00 - A: hi'), 'DMY'));
test('bracketed iOS lines are read', () =>
  assert.equal(detectDateOrder('[3/15/24, 10:01:22 PM] A: x'), 'MDY'));
test('continuation lines are ignored', () =>
  assert.equal(detectDateOrder('03/04/2024, 10:00 - A: see 31/12 then\n13/13 nonsense'), 'DMY'));
```

```js
// packages/core/test/parser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChatText, PARSER_VERSION } from '../src/index.js';

const msgs = (r) => r.messages.filter((m) => m.type === 'msg');

test('MDY file: ambiguous 3/4/24 is March 4', () => {
  const r = parseChatText('3/4/24, 9:00 AM - A: early\n3/15/24, 9:01 AM - A: mid');
  assert.equal(r.dateOrder, 'MDY');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 2, 4, 9, 0).getTime());
  assert.equal(msgs(r)[1].timestamp, new Date(2024, 2, 15, 9, 1).getTime());
});
test('DMY default: 03/04/2024 is 3 April', () => {
  const r = parseChatText('03/04/2024, 10:00 - A: hi');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 3, 3, 10, 0).getTime());
});
test('options.dateOrder overrides detection', () => {
  const r = parseChatText('03/04/2024, 10:00 - A: hi', '', 'Chat', {}, { dateOrder: 'MDY' });
  assert.equal(r.dateOrder, 'MDY');
  assert.equal(msgs(r)[0].timestamp, new Date(2024, 2, 4, 10, 0).getTime());
});
test('leading BOM does not hide the first message', () => {
  const r = parseChatText('﻿12/05/2024, 09:15 - Mom: Hi\n12/05/2024, 09:16 - Me: Yo', 'Me');
  assert.equal(msgs(r).length, 2);
  assert.equal(msgs(r)[0].sender, 'Mom');
});
test('CRLF and multi-line messages', () => {
  const r = parseChatText('12/05/2024, 09:15 - Mom: a\r\nb\r\n12/05/2024, 09:16 - Me: c');
  assert.equal(msgs(r)[0].content, 'a\nb');
});
test('parser version is 2', () => assert.equal(PARSER_VERSION, 2));
```

- [ ] **Step 3: Run, expect FAIL** — `npm test -w packages/core` → fails: `detectDateOrder` / `PARSER_VERSION` not exported.

- [ ] **Step 4: Implement.** `dateOrder.js`: scan only lines that match a message-start pattern (`^\[?(\d{1,4})[/-](\d{1,2})[/-](\d{1,4}),?\s`); 4-digit first part → `YMD`; else any first part > 12 → `DMY`; else any second part > 12 → `MDY`; else `DMY`. In `parser.js`: strip a leading `﻿`; compute the order once (or take `options.dateOrder`); pass it to `parseMessageTimestamp(rawTime, order)` instead of guessing per line; return `dateOrder`; export `PARSER_VERSION = 2`; `parseChat` forwards to the same path. Export the new names from `index.js`.

- [ ] **Step 5: Run, expect PASS** — `npm test -w packages/core` → all pass. `npm run build` (web) → `✓ built`.

- [ ] **Step 6: Commit** — `git commit -m "feat(core): detect date order once per file, strip BOM, PARSER_VERSION"`

### Task 2: Core — platform-neutral message tokenizer

**Files:**
- Create: `packages/core/src/tokenize.js`, `packages/core/test/tokenize.test.mjs`
- Modify: `packages/core/src/index.js`

**Interfaces:**
- Produces: `tokenizeMessage(text: string, query = '') => Array<{ text: string, bold: boolean, href: string | null, highlight: boolean }>` — same rules as web `formatMessageContent` (links `https?://[^\s<]+`, bold `*…*` non-greedy within a line, highlight case-insensitive for trimmed queries of 2+ chars, matched literally). Adjacent segments with identical flags are merged. Web keeps using `formatMessageContent` for now.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizeMessage as t } from '../src/index.js';
const seg = (text, o = {}) => ({ text, bold: false, href: null, highlight: false, ...o });

test('plain', () => assert.deepEqual(t('hi'), [seg('hi')]));
test('bold', () => assert.deepEqual(t('*big* deal'), [seg('big', { bold: true }), seg(' deal')]));
test('unclosed star stays literal', () => assert.deepEqual(t('5 * 3'), [seg('5 * 3')]));
test('link', () =>
  assert.deepEqual(t('see https://a.com/x ok'), [seg('see '), seg('https://a.com/x', { href: 'https://a.com/x' }), seg(' ok')]));
test('highlight is case-insensitive, all matches', () =>
  assert.deepEqual(t('Hello hello', 'ELL'), [
    seg('H'), seg('ell', { highlight: true }), seg('o h'), seg('ell', { highlight: true }), seg('o'),
  ]));
test('highlight inside bold keeps bold', () =>
  assert.deepEqual(t('*hello*', 'ell'), [
    seg('h', { bold: true }), seg('ell', { bold: true, highlight: true }), seg('o', { bold: true }),
  ]));
test('query under 2 chars → no highlight', () => assert.deepEqual(t('hello', 'e'), [seg('hello')]));
test('regex characters in query are literal', () =>
  assert.deepEqual(t('a.b axb', 'a.b'), [seg('a.b', { highlight: true }), seg(' axb')]));
test('empty text', () => assert.deepEqual(t(''), []));
```

- [ ] **Step 2: Run, expect FAIL** — `npm test -w packages/core` → `tokenizeMessage` not exported.
- [ ] **Step 3: Implement** `tokenizeMessage` in `tokenize.js` (split into link/bold spans first, then split each span on highlight matches, then merge neighbors with equal flags); export from `index.js`.
- [ ] **Step 4: Run, expect PASS** — `npm test -w packages/core`.
- [ ] **Step 5: Commit** — `git commit -m "feat(core): add platform-neutral tokenizeMessage"`

### Task 3: Expo Router + dev-only Lab

**Files:**
- Delete: `apps/mobile/App.js`, `apps/mobile/index.js`
- Modify: `apps/mobile/package.json` (`"main": "expo-router/entry"`), `apps/mobile/app.json` (`"scheme": "whatsave"`, plugin `"expo-router"`)
- Create: `apps/mobile/app/_layout.js`, `apps/mobile/app/index.js`, `apps/mobile/app/lab/index.js`, `apps/mobile/app/lab/[id].js`, `docs/mobile/notes/01-expo-router.md`

**Interfaces:**
- Produces: `app/_layout.js` default export `RootLayout` wrapping `<GestureHandlerRootView style={{ flex: 1 }}>` around a `<Stack>`. Later tasks add providers here (Task 9). Expo Router supplies `SafeAreaProvider`.
- Produces: route `/lab` (list of the 10 exercises) and `/lab/[id]` (`id` = `'01'`…`'10'`), rendered with `headerShown: false`. Both redirect to `/` when `!__DEV__`.

- [ ] **Step 1: Install** — `cd apps/mobile && npx expo install expo-router expo-linking expo-constants`.
- [ ] **Step 2: Routes.** `app/index.js`: temporary home with the title "WhatSave" and, in `__DEV__`, a link to `/lab`. `app/lab/[id].js`: static map `'01' → Ex01ViewText … '10' → Ex10Polish`; wrap `Ex05Navigation` in `NavigationIndependentTree` from `@react-navigation/native` (a nested `NavigationContainer` throws under Expo Router otherwise).
- [ ] **Step 3: Verify bundle** — `npx expo export --platform android --output-dir <scratch>` → `Android Bundled`; `npx expo-doctor` → `20/20 checks passed` (or a passing count).
- [ ] **Step 4: Verify on phone (still Expo Go)** — `npm run mobile:tunnel -- --clear`; home shows; Lab lists 10; Ex05 navigates; Ex10 swipe works; Android back returns to the Lab list.
- [ ] **Step 5: Note** — `docs/mobile/notes/01-expo-router.md`: web URL routing / `react-router` vs file-based routes; `_layout` as the persistent shell; why `App.js` is gone.
- [ ] **Step 6: Commit** — `git commit -m "feat(mobile): switch to Expo Router, move exercises behind dev-only /lab"`

### Task 4: Development build configuration + first EAS build

**Files:**
- Create: `apps/mobile/eas.json`, `docs/mobile/notes/02-dev-builds.md`
- Modify: `apps/mobile/app.json`, `apps/mobile/package.json`, `apps/mobile/.gitignore` (`/android`, `/ios`)

**Interfaces:**
- Produces: native modules available to later tasks: `expo-dev-client`, `expo-sqlite` (FTS on), `expo-share-intent`, `react-native-zip-archive`, `expo-video`, `expo-audio`, `expo-sharing`.

- [ ] **Step 1: Install** — `npx expo install expo-dev-client expo-share-intent react-native-zip-archive expo-video expo-audio expo-sharing`.
- [ ] **Step 2: Configure `app.json`:**
  - `android.package: "io.github.ashik234.whatsave"`, `ios.bundleIdentifier: "io.github.ashik234.whatsave"`.
  - Plugin entries: `["expo-sqlite", { "enableFTS": true }]`; `["expo-share-intent", { "androidIntentFilters": ["*/*"], "androidMultiIntentFilters": ["*/*"], "disableIOS": true }]`; `["expo-audio", { "microphonePermission": false }]` (confirm the key in `node_modules/expo-audio/plugin/build/*.d.ts`; the goal is no RECORD_AUDIO permission); `"expo-video"`.
- [ ] **Step 3: `eas.json`:**

```json
{
  "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    }
  }
}
```

- [ ] **Step 4: Verify the native config locally** — `npx expo prebuild -p android --clean --no-install`, then check `android/app/src/main/AndroidManifest.xml` contains `io.github.ashik234.whatsave`, `android.intent.action.SEND` and `SEND_MULTIPLE` filters, and no `RECORD_AUDIO`. Delete `android/` afterwards (it's ignored; EAS regenerates it).
- [ ] **Step 5: Owner builds** (needs their login; run from `apps/mobile`):
  1. `npx eas-cli init` — links the project and writes `extra.eas.projectId` into `app.json`.
  2. `npx eas-cli build --profile development --platform android` — wait for the APK link (~10–15 min).
  3. Install the APK on the phone (open the link on the phone).
  4. `npm run mobile:tunnel`, then open the WhatSave dev app and connect to the server.
  Expected: home and Lab work inside the dev app. From here on, Expo Go no longer runs this app.
- [ ] **Step 6: Note** — `02-dev-builds.md`: web bundles to static files vs native binary + JS bundle; what Expo Go is; why share-intent / native unzip need our own build; when a rebuild is needed (new native package or plugin change) vs not (JS only).
- [ ] **Step 7: Commit** (including `projectId`) — `git commit -m "chore(mobile): development build config (EAS, package id, native modules)"`

---

## Phase 1 — Daily driver

### Task 5: Database schema and chat/message queries

**Files:**
- Create: `apps/mobile/src/db/schema.js`, `src/db/chats.js`, `src/db/messages.js`, `apps/mobile/test/helpers/nodeDb.mjs`, `apps/mobile/test/db.test.mjs`, `docs/mobile/notes/03-sqlite-vs-indexeddb.md`
- Modify: `apps/mobile/package.json` (`"test": "node --test \"test/**/*.test.mjs\""`)

**Interfaces:**
- Produces (`schema.js`): `DB_NAME = 'whatsave.db'`, `SCHEMA_VERSION = 1`, `initDb(db) => Promise<void>` — on **every** open: `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`; then migrate by `PRAGMA user_version`. Used as `SQLiteProvider onInit`.
- Schema v1, from spec §5.2, plus a `status` column (plan's call: lets the list hide chats mid-import and lets startup clean up interrupted imports):
  - `chats(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, source_filename TEXT, my_name TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'importing', message_count INTEGER NOT NULL DEFAULT 0, media_count INTEGER NOT NULL DEFAULT 0, first_ts INTEGER, last_ts INTEGER, last_preview TEXT, chat_dir TEXT, date_order TEXT, parser_version INTEGER, imported_at INTEGER NOT NULL)`
  - `messages(id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE, seq INTEGER NOT NULL, kind TEXT NOT NULL, sender TEXT, content TEXT, time_label TEXT, ts INTEGER, media_path TEXT, media_type TEXT, has_link INTEGER NOT NULL DEFAULT 0)` + `INDEX messages_chat_seq ON messages(chat_id, seq)`. `media_path` is relative to `chat_dir` (plan's refinement of the spec's `media_file`, because media can sit in zip subfolders).
  - FTS table and triggers are added in Task 6 (still schema v1; Task 6 extends the same migration step).
- Produces (`chats.js`), rows returned in camelCase:
  - `createChat(db, { sourceFilename }) => Promise<number>` (name = sourceFilename, status 'importing', importedAt = now)
  - `finishChat(db, id, { name, chatDir, dateOrder, parserVersion, messageCount, mediaCount, firstTs, lastTs, lastPreview }) => Promise<void>` (sets status 'ready')
  - `listChats(db) => Promise<Array<{ id, name, messageCount, mediaCount, lastTs, lastPreview, importedAt }>>` — status 'ready' only, ordered by `COALESCE(last_ts, imported_at) DESC`
  - `getChat(db, id) => Promise<{ id, name, sourceFilename, myName, status, messageCount, mediaCount, firstTs, lastTs, lastPreview, chatDir, dateOrder, parserVersion, importedAt } | null>`
  - `getSenderStats(db, chatId) => Promise<Array<{ sender, count }>>` (kind 'msg', count desc)
  - `setMyName(db, id, name) => Promise<void>`
  - `deleteChat(db, id) => Promise<string | null>` (returns chatDir for the caller to delete)
  - `deleteStaleImports(db) => Promise<string[]>` (deletes status 'importing' chats, returns their non-null chatDirs)
- Produces (`messages.js`):
  - `toMessageRow(msg, seq, chatDir) => { seq, kind, sender, content, timeLabel, ts, mediaPath, mediaType, hasLink }` — maps a core parser message (`type`, `content`, `sender`, `time`, `timestamp`, `mediaFile`, `mediaType`, `links`); `mediaPath` = `mediaFile.url` relative to `chatDir`, or null. Date entries map to `kind: 'date'` with `content` = date label and the rest null/0.
  - `insertMessages(db, chatId, rows, { batchSize = 500, onProgress } = {}) => Promise<number>` — one transaction, one multi-row INSERT per batch, `onProgress(done, total)` after each batch.
  - Paging (all return rows **newest first**, shape `{ id, seq, kind, sender, content, timeLabel, ts, mediaPath, mediaType, hasLink }`): `getLatestPage(db, chatId, limit)`, `getOlderPage(db, chatId, beforeSeq, limit)`, `getNewerPage(db, chatId, afterSeq, limit)`, `getWindowAround(db, chatId, seq, half)`.
- Produces (test helper): `openTestDb() => db` with `execAsync(sql)`, `runAsync(sql, params = []) => { lastInsertRowId, changes }`, `getAllAsync(sql, params = [])`, `getFirstAsync(sql, params = []) => row | null`, `withTransactionAsync(fn)` over `new DatabaseSync(':memory:')`.

- [ ] **Step 1: Write the failing tests** (`test/db.test.mjs`)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import * as messages from '../src/db/messages.js';

async function fresh() { const db = openTestDb(); await initDb(db); return db; }
const rows = (n) => Array.from({ length: n }, (_, i) =>
  ({ seq: i, kind: 'msg', sender: i % 2 ? 'A' : 'B', content: `m${i}`, timeLabel: '10:00', ts: 1000 + i, mediaPath: null, mediaType: null, hasLink: false }));

test('initDb sets user_version and is idempotent', async () => {
  const db = await fresh(); await initDb(db);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, 1);
});
test('listChats hides importing chats, orders by last activity', async () => {
  const db = await fresh();
  const a = await chats.createChat(db, { sourceFilename: 'a.txt' });
  const b = await chats.createChat(db, { sourceFilename: 'b.txt' });
  await chats.createChat(db, { sourceFilename: 'c.txt' }); // stays importing
  await chats.finishChat(db, a, { name: 'A', chatDir: 'd/a', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 1, lastTs: 10, lastPreview: 'x' });
  await chats.finishChat(db, b, { name: 'B', chatDir: 'd/b', dateOrder: 'DMY', parserVersion: 2, messageCount: 1, mediaCount: 0, firstTs: 1, lastTs: 20, lastPreview: 'y' });
  assert.deepEqual((await chats.listChats(db)).map((c) => c.name), ['B', 'A']);
});
test('insertMessages batches and reports progress', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  const calls = [];
  const n = await messages.insertMessages(db, id, rows(1200), { batchSize: 500, onProgress: (d, t) => calls.push([d, t]) });
  assert.equal(n, 1200);
  assert.deepEqual(calls, [[500, 1200], [1000, 1200], [1200, 1200]]);
});
test('paging returns newest first', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  await messages.insertMessages(db, id, rows(1200));
  const latest = await messages.getLatestPage(db, id, 200);
  assert.equal(latest[0].seq, 1199); assert.equal(latest.at(-1).seq, 1000);
  const older = await messages.getOlderPage(db, id, 1000, 200);
  assert.equal(older[0].seq, 999); assert.equal(older.at(-1).seq, 800);
  const newer = await messages.getNewerPage(db, id, 800, 3);
  assert.deepEqual(newer.map((r) => r.seq), [803, 802, 801]);
  const win = await messages.getWindowAround(db, id, 600, 50);
  assert.equal(win[0].seq, 650); assert.equal(win.at(-1).seq, 550);
});
test('deleteChat cascades after initDb runs again (PRAGMAs re-applied every open)', async () => {
  const db = await fresh(); await initDb(db);
  const id = await chats.createChat(db, { sourceFilename: 'a' });
  await chats.finishChat(db, id, { name: 'A', chatDir: 'd/a', dateOrder: 'DMY', parserVersion: 2, messageCount: 3, mediaCount: 0, firstTs: 1, lastTs: 2, lastPreview: '' });
  await messages.insertMessages(db, id, rows(3));
  assert.equal(await chats.deleteChat(db, id), 'd/a');
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) n FROM messages')).n, 0);
});
test('deleteStaleImports removes importing chats and returns their dirs', async () => {
  const db = await fresh();
  const id = await chats.createChat(db, { sourceFilename: 'a' });
  await db.runAsync('UPDATE chats SET chat_dir = ? WHERE id = ?', ['d/x', id]);
  assert.deepEqual(await chats.deleteStaleImports(db), ['d/x']);
  assert.equal(await chats.getChat(db, id), null);
});
test('toMessageRow maps parser output', () => {
  const row = messages.toMessageRow(
    { type: 'msg', sender: 'A', content: 'IMG-1.jpg (file attached)', time: '10:00', timestamp: 5,
      mediaFile: { url: 'file:///docs/chats/7/media/IMG-1.jpg', type: 'image' }, mediaType: 'image', links: [] },
    4, 'file:///docs/chats/7');
  assert.equal(row.mediaPath, 'media/IMG-1.jpg'); assert.equal(row.kind, 'msg'); assert.equal(row.hasLink, false);
  assert.deepEqual(messages.toMessageRow({ type: 'date', content: '12/05/2024', id: 'sys-0' }, 0, 'x'),
    { seq: 0, kind: 'date', sender: null, content: '12/05/2024', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false });
});
test('getSenderStats and setMyName', async () => {
  const db = await fresh(); const id = await chats.createChat(db, { sourceFilename: 'a' });
  await messages.insertMessages(db, id, rows(3)); // B, A, B
  assert.deepEqual(await chats.getSenderStats(db, id), [{ sender: 'B', count: 2 }, { sender: 'A', count: 1 }]);
  await chats.setMyName(db, id, 'A');
  assert.equal((await chats.getChat(db, id)).myName, 'A');
});
```

- [ ] **Step 2: Run, expect FAIL** — `npm test -w apps/mobile` → module not found.
- [ ] **Step 3: Implement** `test/helpers/nodeDb.mjs`, then `schema.js`, `chats.js`, `messages.js` per the interfaces.
- [ ] **Step 4: Run, expect PASS** — `npm test -w apps/mobile`.
- [ ] **Step 5: Note** — `03-sqlite-vs-indexeddb.md`: web Dexie stores one object per chat and keeps it in memory; mobile stores rows and pages them; why `initDb` runs PRAGMAs on every open; migrations via `user_version` vs `db.version(n)`.
- [ ] **Step 6: Commit** — `git commit -m "feat(mobile): SQLite schema and chat/message queries"`

### Task 6: Full-text search

**Files:**
- Create: `apps/mobile/src/db/search.js`, `apps/mobile/test/search.test.mjs`, `docs/mobile/notes/04-search-fts.md`
- Modify: `apps/mobile/src/db/schema.js` (same v1 migration step)

**Interfaces:**
- Consumes: Task 5 schema and helpers.
- Produces (schema): `messages_fts` = FTS5 `(content, sender, content='messages', content_rowid='id', tokenize='trigram')`; trigger after insert on `messages` when `new.kind = 'msg'` inserts into the index; trigger after delete when `old.kind = 'msg'` issues the FTS `'delete'` command (cascade deletes fire it).
- Produces: `searchMessages(db, query, { chatId = null, limit = 200 } = {}) => Promise<Array<{ id, chatId, chatName, seq, sender, content, timeLabel, ts }>>`, newest first (`ts DESC, id DESC`), only `kind = 'msg'` from `ready` chats. Trimmed length ≥ 3 → `messages_fts MATCH 'content : "<query with " doubled>"'`. Length 2 with `chatId` → `content LIKE ? ESCAPE '\'` with `%`, `_`, `\` escaped. Otherwise `[]`.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { initDb } from '../src/db/schema.js';
import * as chats from '../src/db/chats.js';
import { insertMessages } from '../src/db/messages.js';
import { searchMessages } from '../src/db/search.js';

async function seed() {
  const db = openTestDb(); await initDb(db);
  const mk = async (name, texts) => {
    const id = await chats.createChat(db, { sourceFilename: name });
    await insertMessages(db, id, [
      { seq: 0, kind: 'date', sender: null, content: 'hello-date', timeLabel: null, ts: null, mediaPath: null, mediaType: null, hasLink: false },
      ...texts.map((c, i) => ({ seq: i + 1, kind: 'msg', sender: 'A', content: c, timeLabel: '10:00', ts: 100 + i, mediaPath: null, mediaType: null, hasLink: false })),
    ]);
    await chats.finishChat(db, id, { name, chatDir: null, dateOrder: 'DMY', parserVersion: 2, messageCount: texts.length, mediaCount: 0, firstTs: 100, lastTs: 200, lastPreview: '' });
    return id;
  };
  const mom = await mk('Mom', ['Hello there', 'ok 100% sure', 'a"b and foo*', 'hi']);
  const work = await mk('Work', ['shell script', 'NOT now (later)']);
  return { db, mom, work };
}

test('substring match across chats, case-insensitive, with chat name', async () => {
  const { db } = await seed();
  const r = await searchMessages(db, 'ELL');
  assert.deepEqual(r.map((x) => [x.chatName, x.content]).sort(), [['Mom', 'Hello there'], ['Work', 'shell script']]);
});
test('chatId filter', async () => {
  const { db, work } = await seed();
  assert.deepEqual((await searchMessages(db, 'ell', { chatId: work })).map((x) => x.content), ['shell script']);
});
test('2 chars: LIKE inside one chat only, wildcards literal', async () => {
  const { db, mom } = await seed();
  assert.deepEqual((await searchMessages(db, 'hi', { chatId: mom })).map((x) => x.content), ['hi']);
  assert.deepEqual((await searchMessages(db, '0%', { chatId: mom })).map((x) => x.content), ['ok 100% sure']);
  assert.deepEqual(await searchMessages(db, 'hi'), []);
  assert.deepEqual(await searchMessages(db, 'h', { chatId: mom }), []);
});
test('FTS syntax is literal and never throws', async () => {
  const { db } = await seed();
  for (const q of ['a"b', 'foo*', 'NOT now', '(later)', '"""', '---', 'AND OR']) {
    await assert.doesNotReject(searchMessages(db, q));
  }
  assert.deepEqual((await searchMessages(db, 'a"b')).map((x) => x.content), ['a"b and foo*']);
});
test('date rows never match; deleted chat disappears from the index', async () => {
  const { db, mom } = await seed();
  assert.equal((await searchMessages(db, 'date')).length, 0);
  await chats.deleteChat(db, mom);
  assert.equal((await searchMessages(db, 'Hello')).length, 0);
  assert.equal((await db.getFirstAsync("SELECT COUNT(*) n FROM messages_fts WHERE messages_fts MATCH '\"Hello\"'")).n, 0);
});
```

- [ ] **Step 2: Run, expect FAIL** — `npm test -w apps/mobile`.
- [ ] **Step 3: Implement** the FTS table/triggers in `schema.js` and `searchMessages` in `search.js`.
- [ ] **Step 4: Run, expect PASS** — `npm test -w apps/mobile`.
- [ ] **Step 5: Note** — `04-search-fts.md`: web filters an in-memory array with a RegExp; mobile asks SQLite's index; trigram = substring; why 2-char queries need `LIKE`; escaping as a security habit.
- [ ] **Step 6: Commit** — `git commit -m "feat(mobile): FTS5 trigram search"`

### Task 7: Import pipeline (testable core)

**Files:**
- Create: `apps/mobile/src/import/detect.js`, `src/import/mediaMap.js`, `src/import/importChat.js`, `apps/mobile/test/helpers/tempFs.mjs`, `apps/mobile/test/import.test.mjs`

**Interfaces:**
- Consumes: Task 1 `parseChatText`, `PARSER_VERSION`; Task 5 `createChat`, `finishChat`, `deleteChat`, `insertMessages`, `toMessageRow`.
- Produces (`detect.js`):
  - `isZip(name, headBytes: Uint8Array) => boolean` — `.zip` extension, or the first bytes are `50 4B 03 04`.
  - `pickChatTxt(relativePaths: string[]) => string | null` — ignore `__MACOSX/` and dot-files; among `.txt` paths prefer basename `_chat.txt`, then a basename matching `/whatsapp chat/i`, else the first `.txt` in sorted order; none → `null`.
  - `chatTitleSource(sourceNames: string[], txtPath: string) => string` — the first source name matching `/whatsapp chat/i`, else the txt basename (the core parser cleans it into a chat name).
- Produces (`mediaMap.js`): `mediaTypeOf(name) => 'image' | 'video' | 'audio' | 'file'` (same extension lists as core); `buildMediaFiles(entries: Array<{ relPath, uri }>) => { [basename]: { url: uri, type, filename: basename } }`.
- Produces (`importChat.js`):
  - `class ImportError extends Error { code }` with codes `'NO_CHAT_TEXT'`, `'NO_MESSAGES'`.
  - `importChat({ db, files, fs, unzip, onProgress = () => {} }) => Promise<{ chatId }>` where `files: Array<{ uri, name, mimeType? }>`, and
    `fs = { chatsRoot(): string, makeDir(uri), copy(fromUri, toUri), readText(uri), readHead(uri, n): Promise<Uint8Array>, listFiles(dirUri): Promise<Array<{ relPath, uri }>> (recursive), remove(uri), join(dirUri, ...parts): string }`,
    `unzip(zipUri, destDirUri): Promise<void>`.
  - Progress events: `onProgress({ phase: 'copy' | 'unzip' | 'parse' | 'save' | 'done', done, total })`.
  - Flow (spec §5.3): createChat → `dir = fs.join(fs.chatsRoot(), String(chatId))` → zip → unzip into dir, other files → copy into dir → `pickChatTxt` → read → copy to `chat.txt` if named differently → `buildMediaFiles` (all files except the chat text) → `parseChatText(text, '', chatTitleSource(...), mediaFiles)` → zero messages throws `NO_MESSAGES` → `insertMessages(rows via toMessageRow)` → `finishChat` (counts, first/last ts over messages with ts, `lastPreview` = last message content, first 120 chars, `parserVersion: PARSER_VERSION`, `dateOrder`). On any error: `deleteChat` + `fs.remove(dir)`, rethrow.

- [ ] **Step 1: Write the failing tests** (the `tempFs` helper implements the `fs` interface over a temp folder with plain paths as URIs; the fake `unzip` writes a prepared `{ relPath: content }` map into the destination)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { openTestDb } from './helpers/nodeDb.mjs';
import { makeTempFs } from './helpers/tempFs.mjs';
import { initDb } from '../src/db/schema.js';
import { getChat, listChats } from '../src/db/chats.js';
import { getLatestPage } from '../src/db/messages.js';
import { importChat, ImportError } from '../src/import/importChat.js';
import { isZip, pickChatTxt } from '../src/import/detect.js';

const CHAT = '12/05/2024, 09:15 - Mom: Hi\n12/05/2024, 09:16 - Mom: IMG-1.jpg (file attached)\n12/05/2024, 09:17 - Me: nice';
async function setup() { const db = openTestDb(); await initDb(db); const fs = await makeTempFs(); return { db, fs }; }
const fakeUnzip = (fs, entries) => async (_zip, dest) => { for (const [p, c] of Object.entries(entries)) await fs.writeTestFile(fs.join(dest, p), c); };

test('single .txt share', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'WhatsApp Chat with Mom.txt'), CHAT);
  const { chatId } = await importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'WhatsApp Chat with Mom.txt', mimeType: 'text/plain' }] });
  const chat = await getChat(db, chatId);
  assert.equal(chat.name, 'Mom'); assert.equal(chat.status, 'ready'); assert.equal(chat.messageCount, 3);
  assert.equal(await fs.readText(fs.join(chat.chatDir, 'chat.txt')), CHAT);
});
test('zip with nested media, __MACOSX and an extra .txt', async () => {
  const { db, fs } = await setup();
  const zip = await fs.writeTestFile(fs.join(fs.tmp, 'export.bin'), 'PK\u0003\u0004rest');
  const unzip = fakeUnzip(fs, { '_chat.txt': CHAT, 'media/IMG-1.jpg': 'jpg', 'DOC-notes.txt': 'not chat', '__MACOSX/._chat.txt': 'junk' });
  const { chatId } = await importChat({ db, fs, unzip, files: [{ uri: zip, name: 'WhatsApp Chat with Mom', mimeType: 'application/octet-stream' }] // no .zip name: detected by PK header });
  const page = await getLatestPage(db, chatId, 10);
  const img = page.find((m) => m.mediaType === 'image');
  assert.equal(img.mediaPath, 'media/IMG-1.jpg');
  assert.equal((await getChat(db, chatId)).mediaCount >= 1, true);
});
test('multi-file share: txt + media copied and linked', async () => {
  const { db, fs } = await setup();
  const t = await fs.writeTestFile(fs.join(fs.tmp, 'WhatsApp Chat with Mom.txt'), CHAT);
  const j = await fs.writeTestFile(fs.join(fs.tmp, 'IMG-1.jpg'), 'jpg');
  const { chatId } = await importChat({ db, fs, unzip: null, files: [{ uri: t, name: 'WhatsApp Chat with Mom.txt' }, { uri: j, name: 'IMG-1.jpg' }] });
  assert.equal((await getLatestPage(db, chatId, 10)).find((m) => m.mediaType === 'image').mediaPath, 'IMG-1.jpg');
});
test('not a chat → NO_MESSAGES, nothing left behind', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'notes.txt'), 'just some notes');
  await assert.rejects(importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'notes.txt' }] }),
    (e) => e instanceof ImportError && e.code === 'NO_MESSAGES');
  assert.deepEqual(await listChats(db), []);
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) n FROM chats')).n, 0);
  assert.deepEqual(await fs.listFiles(fs.chatsRoot()), []);
});
test('zip without text → NO_CHAT_TEXT', async () => {
  const { db, fs } = await setup();
  const zip = await fs.writeTestFile(fs.join(fs.tmp, 'a.zip'), 'PK\u0003\u0004');
  await assert.rejects(importChat({ db, fs, unzip: fakeUnzip(fs, { 'IMG-1.jpg': 'x' }), files: [{ uri: zip, name: 'a.zip' }] }),
    (e) => e.code === 'NO_CHAT_TEXT');
});
test('progress phases in order', async () => {
  const { db, fs } = await setup();
  const src = await fs.writeTestFile(fs.join(fs.tmp, 'c.txt'), CHAT);
  const phases = [];
  await importChat({ db, fs, unzip: null, files: [{ uri: src, name: 'c.txt' }], onProgress: (p) => phases.push(p.phase) });
  assert.deepEqual([...new Set(phases)], ['copy', 'parse', 'save', 'done']);
});
test('detect helpers', () => {
  assert.equal(isZip('x.bin', new Uint8Array([0x50, 0x4b, 0x03, 0x04])), true);
  assert.equal(isZip('x.txt', new Uint8Array([0x31, 0x32])), false);
  assert.equal(pickChatTxt(['DOC-notes.txt', '__MACOSX/._chat.txt', 'sub/_chat.txt']), 'sub/_chat.txt');
  assert.equal(pickChatTxt(['a.jpg']), null);
});
```

- [ ] **Step 2: Run, expect FAIL** — `npm test -w apps/mobile`.
- [ ] **Step 3: Implement** `detect.js`, `mediaMap.js`, `importChat.js`, `test/helpers/tempFs.mjs` (`makeTempFs()` returns the `fs` interface plus `tmp` and `writeTestFile(path, content) => path`).
- [ ] **Step 4: Run, expect PASS** — `npm test -w apps/mobile`.
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): testable import pipeline (txt, zip, multi-file)"`

### Task 8: Theme

**Files:**
- Create: `apps/mobile/src/theme/units.js`, `src/theme/ThemeProvider.js`, `apps/mobile/test/theme.test.mjs`, `docs/mobile/notes/06-theming.md`

**Interfaces:**
- Produces (`units.js`, pure): `remToDp(value) => number` ('0.5rem' → 8, '0' → 0, 12 → 12, 'abc' → 0); `toRNStyle(cssStyle) => object`; `bubbleShape(bubbleKey, isMe) => object` (via core `getBubbleStyle`); `resolveMode(setting: 'system' | 'light' | 'dark', systemScheme: 'light' | 'dark' | null) => 'light' | 'dark'` (system + null → 'dark').
- Produces (`ThemeProvider.js`): `<ThemeProvider>` and `useTheme() => { mode, modeSetting, schemeKey, scheme, colors, primary, bubbleKey, bubbleShape(isMe), fontScale, setModeSetting, setSchemeKey, setBubbleKey, setFontScale }`. Persisted in `expo-sqlite/kv-store` under `settings.mode` (default 'system'), `settings.scheme` ('whatsapp'), `settings.bubble` ('default'), `settings.fontScale` (1; allowed 0.9, 1, 1.15, 1.3). Initial values read with `getItemSync` so there is no theme flash.

- [ ] **Step 1: Failing tests** for `remToDp`, `toRNStyle`, `bubbleShape('ios', true)` (equals `{ borderRadius: 18, borderBottomRightRadius: 4 }`) and the four `resolveMode` cases above.
- [ ] **Step 2: Run, expect FAIL**; **Step 3: Implement**; **Step 4: Run, expect PASS** — `npm test -w apps/mobile`.
- [ ] **Step 5: Note** — `06-theming.md`: web CSS variables/classes and `rem` vs RN style objects, dp, and a React context; why `getItemSync` here.
- [ ] **Step 6: Commit** — `git commit -m "feat(mobile): theme provider on core schemes and bubble styles"`

### Task 9: Root wiring, share intent and the import screen

**Files:**
- Create: `apps/mobile/src/import/nativeFs.js`, `src/import/pendingImport.js`, `apps/mobile/app/+native-intent.js`, `apps/mobile/app/import.js`, `docs/mobile/notes/05-import-pipeline.md`, `docs/mobile/notes/07-share-intent.md`
- Modify: `apps/mobile/app/_layout.js`

**Interfaces:**
- Consumes: Task 5 `DB_NAME`, `initDb`, `deleteStaleImports`; Task 7 `importChat`, `ImportError`; Task 8 `ThemeProvider`.
- Produces (`nativeFs.js`): `nativeFs` implementing Task 7's `fs` interface with `expo-file-system` (`Paths.document/chats` as `chatsRoot`); `nativeUnzip(zipUri, destDirUri)` with `react-native-zip-archive` `unzip` (paths without `file://`, URI-decoded).
- Produces (`pendingImport.js`): `setPendingImport(files)` / `takePendingImport() => files | null` (module-level slot; route params can only carry strings).
- Produces: root order `ShareIntentProvider` → `GestureHandlerRootView` → `SQLiteProvider(databaseName=DB_NAME, onInit=initDb)` → `ThemeProvider` → `Stack`. `import` is presented as a modal with `gestureEnabled: false`; the header back button is hidden while running.
- Produces: a `ShareIntentWatcher` inside the providers. When `hasShareIntent`: map `shareIntent.files` to `{ uri: path, name: fileName, mimeType }`. If there are no files but there is `shareIntent.text`, write it to `Paths.cache/WhatsApp Chat.txt` and use that. Then `setPendingImport`, `resetShareIntent()`, `router.push('/import')`. On start, run `deleteStaleImports` and remove the returned dirs.
- Produces (`+native-intent.js`): `redirectSystemPath({ path })` sends share-intent deep links to `/` (the watcher handles them) and passes other paths through. Use the share key helper exported by `expo-share-intent` (check its typings, `getShareExtensionKey`), following the library's `example/expo-router`.

- [ ] **Step 1: Implement** the files above. `app/import.js`: take the pending files once (no files → go back), run `importChat` with `nativeFs`/`nativeUnzip`, and show the phase and a progress bar. On success, `router.replace('/chat/<id>')`. On `ImportError`, show a message per code ("This file doesn't look like a WhatsApp chat export." / "No chat text found in this zip.") and offer **Close**.
- [ ] **Step 2: Verify bundle and tests** — `npx expo export --platform android …` bundles; `npm test` passes.
- [ ] **Step 3: Verify on phone (dev build, JS only, no rebuild)** — from WhatsApp, Export chat → **Without media** → share to WhatSave, and the import runs and opens the chat route (it can be a stub until Task 11). Repeat **Include media**. Share a random photo, and the "doesn't look like a chat" message appears with no chat left behind. Kill the app mid-import of a large zip and reopen: no half chat in the list.
- [ ] **Step 4: Notes** — `05-import-pipeline.md` (web `FileReader` + JSZip + `URL.createObjectURL` vs file URIs, native unzip, files on disk, dependency injection for tests); `07-share-intent.md` (web has no equivalent; Android intents, intent filters, why it needs a dev build, deep link → `+native-intent`).
- [ ] **Step 5: Commit** — `git commit -m "feat(mobile): root providers, share intent, import screen"`

### Task 10: Chats list (home)

**Files:**
- Modify: `apps/mobile/app/index.js`
- Create: `apps/mobile/src/components/ChatRow.js`

**Interfaces:**
- Consumes: `listChats`, `deleteChat` (+ `nativeFs.remove`), `setPendingImport`, `useTheme`, core `getColor`.
- Produces: home screen. Header title "WhatSave"; header-right buttons go to search (`/search`) and settings (`/settings`). The list reloads on focus (`useFocusEffect`). A row shows an avatar in the sender color, the name, `lastPreview` (1 line), the last date, and the message count. Tap opens `/chat/<id>`; long-press asks to delete (confirm, then `deleteChat` and remove the folder). An **Import** button opens `expo-document-picker` (`multiple: true`, `type: '*/*'`), then `setPendingImport` and `/import`. Empty state text: "No chats yet. In WhatsApp, open a chat → ⋮ → More → Export chat, then share it to WhatSave." In `__DEV__`, a small "Lab" link sits at the bottom.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — import via picker and via share; list order updates; delete removes the row and the folder (check that the "On disk" count goes down, or `Paths.document/chats` no longer has the id).
- [ ] **Step 3: Commit** — `git commit -m "feat(mobile): chats list home screen"`

### Task 11: Chat view — paging, text, open at a message

**Files:**
- Create: `apps/mobile/app/chat/[id]/index.js`, `src/chat/isMine.js`, `src/chat/useMessagePages.js`, `src/components/MessageBubble.js`, `src/components/MessageText.js`, `src/components/DatePill.js`, `apps/mobile/test/isMine.test.mjs`, `docs/mobile/notes/08-lists-and-paging.md`, `docs/mobile/notes/09-rich-text.md`

**Interfaces:**
- Consumes: Task 5 paging functions and `getChat`; Task 2 `tokenizeMessage`; Task 8 `useTheme`.
- Produces: `isMine(sender, myName) => boolean` — true when `sender === 'You'`, or `myName` is non-empty and equals `sender` ignoring case.
- Produces: `useMessagePages({ db, chatId, focusSeq = null, pageSize = 200 }) => { items, loadOlder, loadNewer, hasOlder, hasNewer, loading, focusIndex }`. `items` are newest first, for an inverted `FlatList`. With `focusSeq`, it starts from `getWindowAround(focusSeq, 100)`; otherwise from `getLatestPage`.
- Route file is `app/chat/[id]/index.js` (the spec's `chat/[id].js` moves into a folder so `info.js` can sit beside it).
- Produces: route `/chat/[id]?seq=<n>&q=<query>`. The header shows the chat name, plus buttons for in-chat search (`/search?chatId=<id>`) and info (`/chat/<id>/info`). The list is an inverted `FlatList` with `onEndReached` → `loadOlder`, and `onStartReached` (or the scroll offset near 0) → `loadNewer` when `hasNewer`. When `seq` is given, scroll to `focusIndex` (`scrollToIndex` with an `onScrollToIndexFailed` retry) and tint that bubble for 2 s; `q` highlights matches through `MessageText`.
- `MessageText({ text, query, style })` renders `tokenizeMessage` segments as nested `<Text>`. Bold → `fontWeight: '700'`, link → `Linking.openURL` on press, highlight → background `primary` at 35% opacity.
- `MessageBubble` uses `bubbleShape(isMe)`, `colors.msgOut/msgIn`, sender name in `getColor(sender)` for others in groups (more than 2 senders, from `getSenderStats`), the time label, and `fontScale` applied to font sizes. Media rendering arrives in Task 12; until then a media row shows its text content.

- [ ] **Step 1: Failing test** `isMine`: `('You', '') → true`, `('Mom', '') → false`, `('me', 'Me') → true`, `('Mom', 'Me') → false`.
- [ ] **Step 2: Run, expect FAIL**; **Step 3: Implement** everything above; **Step 4: Run, expect PASS** — `npm test -w apps/mobile`.
- [ ] **Step 5: Verify on phone** — the largest real chat opens instantly at the newest message; scrolling up loads older pages without jumps; links open; `*bold*` renders bold; Android back returns home.
- [ ] **Step 6: Notes** — `08-lists-and-paging.md` (web renders the whole array in the DOM; native virtualizes and pages from SQLite); `09-rich-text.md` (core used to return HTML strings for `dangerouslySetInnerHTML`; RN has no HTML, so segments become nested `<Text>`; one tokenizer for both apps).
- [ ] **Step 7: Commit** — `git commit -m "feat(mobile): chat view with paging, rich text, open-at-message"`

### Task 12: Media in bubbles

**Files:**
- Create: `apps/mobile/src/components/media/ImageAttachment.js`, `media/ImageViewer.js`, `media/VideoAttachment.js`, `media/VoiceNote.js`, `media/FileAttachment.js`, `docs/mobile/notes/10-media.md`
- Modify: `apps/mobile/src/components/MessageBubble.js`

**Interfaces:**
- Consumes: message row `mediaPath`, `mediaType`; `chat.chatDir`. File URI = `chatDir` joined with `mediaPath`.
- Produces: `image` → `expo-image` thumbnail (220×160, `contentFit="cover"`), tap → full-screen `ImageViewer` modal (`onRequestClose` closes). `video` → `expo-video` `VideoView` with native controls, the player created only when the bubble is on screen (lazy) and paused when off screen. `audio` → `expo-audio` play/pause button + elapsed/total time; only one voice note plays at a time. `file` → row with icon, filename and size; tap → `expo-sharing` `shareAsync(uri)`. A missing file (media omitted / not in zip) → the existing `📎 filename` text.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** with an "Include media" export: photos show and open full screen; a video plays; a voice note (`.opus`) plays and pauses; starting a second voice note stops the first; a PDF opens in another app; a long chat with many photos still scrolls smoothly.
- [ ] **Step 3: Note** — `10-media.md`: web Blob URLs and `<img>/<video>/<audio>` vs files on disk + native players; lazy players for memory.
- [ ] **Step 4: Commit** — `git commit -m "feat(mobile): images, video, voice notes and files in chat"`

### Task 13: Chat info

**Files:**
- Create: `apps/mobile/app/chat/[id]/info.js`
- Modify: `apps/mobile/app/_layout.js` (present `chat/[id]/info` as a modal)

**Interfaces:**
- Consumes: `getChat`, `getSenderStats`, `setMyName`, `deleteChat`, `nativeFs.remove`.
- Produces: shows name, message and media counts, first and last date, date order (`DMY`/`MDY`/`YMD`), and imported date. Under "Who are you?", each sender is a choice row with its message count; choosing one calls `setMyName`, and the chat view picks it up on focus. A **Delete chat** button (confirm) deletes the chat and goes to home with `router.dismissAll()`.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — choose "I am", go back, and your bubbles move to the right; delete removes the chat and returns home.
- [ ] **Step 3: Commit** — `git commit -m "feat(mobile): chat info with 'I am' and delete"`

### Task 14: Search screen

**Files:**
- Create: `apps/mobile/app/search.js`

**Interfaces:**
- Consumes: `searchMessages`, `MessageText`, `useTheme`.
- Produces: route `/search?chatId=<id>` (global when absent). Autofocused input; query debounced 250 ms; results list shows the chat name (global only), sender, time label, and content with highlights (`numberOfLines={3}`). Tap → `router.push('/chat/<chatId>?seq=<seq>&q=<query>')`. States: under 2 chars → hint "Type at least 3 letters (2 inside a chat)"; no results → "No messages found".

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — "ell" finds "hello" across chats; the in-chat search finds a 2-letter word; tapping a result opens the chat scrolled to it with the match highlighted; a query with `"` or `*` doesn't crash.
- [ ] **Step 3: Commit** — `git commit -m "feat(mobile): global and in-chat search"`

### Task 15: Settings

**Files:**
- Create: `apps/mobile/app/settings.js`

**Interfaces:**
- Consumes: `useTheme` setters, core `THEME_SCHEMES`, `bubbleStyles`.
- Produces: sections **Appearance** (mode System/Light/Dark; scheme from `THEME_SCHEMES` names; bubble style from `bubbleStyles` names), **Text size** (0.9 / 1 / 1.15 / 1.3), and a live preview of two bubbles (incoming and outgoing) using the current settings; **About**: app version (`expo-constants`) and "Your chats never leave this phone." Changes apply immediately and persist across restarts.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify on phone** — each setting changes the preview and the open chat; kill and reopen the app, and the settings are kept; with mode System, flipping the phone's dark mode changes the app.
- [ ] **Step 3: Commit** — `git commit -m "feat(mobile): settings screen"`

### Task 16: Phase 1 device checklist and wrap-up

**Files:**
- Create: `docs/mobile/phase-1-checklist.md`
- Modify: `README.md` (short "Mobile app" section: how to run the dev build, `npm run mobile:tunnel`, `npm test`)

- [ ] **Step 1: Write the checklist** from the phone-verification steps of Tasks 3–15 plus: fresh install → empty state; share the same export twice → two chats (expected for now); airplane mode on → everything still works (no network needed).
- [ ] **Step 2: Run it on the phone** with the owner; fix anything that fails in the task that owns it.
- [ ] **Step 3: Run all checks** — `npm test` (core + mobile pass), `npm run build` (web builds), `cd apps/mobile && npx expo-doctor` (passes).
- [ ] **Step 4: Commit** — `git commit -m "docs(mobile): phase 1 checklist and README"`
