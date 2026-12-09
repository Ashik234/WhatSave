# 05 — Import: from a shared file to rows on disk

Code: `apps/mobile/src/import/` (`importChat.js`, `detect.js`, `mediaMap.js`,
`nativeFs.js`, `pendingImport.js`) and `apps/mobile/app/import.js`.
Tests: `apps/mobile/test/import.test.mjs`.

## On the web

`parseChat(file)` in `@whatsave/core` does it all in the browser's memory:

1. The user picks a file with `<input type="file">`.
2. `FileReader` / JSZip reads the zip **into memory**.
3. Each media file becomes a `Blob`, and `URL.createObjectURL(blob)` gives a
   `blob:` URL an `<img>` can show.
4. The parsed chat (with those URLs) is saved in IndexedDB.

`blob:` URLs die when the tab closes, and the whole zip has to fit in memory.

## On the phone

Files live **on disk**, in the app's private documents folder, one folder per
chat:

```
<documents>/chats/7/
  chat.txt                 the chat text, under a fixed name
  _chat.txt                the original name from the zip
  IMG-20240512-WA0001.jpg
  media/...                zips can have subfolders
```

A message's `media_path` is the file's path **relative to the chat folder**
(`IMG-….jpg`, `media/IMG-….jpg`). A screen shows it with
`${chatDir}/${mediaPath}`. Those `file://` URIs keep working after a restart,
unlike `blob:` URLs.

Unzipping happens in **native code** (`react-native-zip-archive`), straight
from file to folder. The zip never passes through JavaScript memory, which is
what makes a 500 MB "Include media" export possible.

## The flow (`importChat`)

```
createChat (status 'importing', hidden from the list)
setChatDir                       recorded first, so a crash can be cleaned up
for each shared file:
  zip?  (.zip name or "PK\3\4" first bytes)  -> unzip into the folder
  else                                        -> copy into the folder
pickChatTxt         _chat.txt > "WhatsApp Chat…" > first .txt; skip __MACOSX/
copy it to chat.txt
buildMediaFiles     every other file, keyed by file name
parseChatText       the SAME parser the web uses
no messages?        -> ImportError NO_MESSAGES
insertMessages      batches of 500, one transaction
finishChat          counts, first/last time, preview; status 'ready'
```

On any error: delete the chat row (messages cascade) and the folder, then
rethrow. If the app is **killed** instead, there's no `catch`. Then the root
layout's `openDb` (`SQLiteProvider onInit`) runs `deleteStaleImports` on the
next launch. That removes every chat still marked `'importing'`, and their
folders.

## Dependency injection: why it runs on the PC

`importChat` never imports `expo-file-system` or the zip library. It takes
them as arguments:

```js
importChat({ db, files, fs, unzip, onProgress })
```

| argument | in the app | in tests |
|---|---|---|
| `db` | expo-sqlite | `node:sqlite` (`test/helpers/nodeDb.mjs`) |
| `fs` | `nativeFs` (expo-file-system) | `makeTempFs()` (a temp folder) |
| `unzip` | `nativeUnzip` (react-native-zip-archive) | a fake that writes files |

So the whole pipeline (zip detection, picking the text, media linking, error
cleanup) is tested by `npm test` on the PC. Only the thin `nativeFs` adapter
needs the phone.

## Passing files to the import screen

The share arrives in the root layout. The import runs on `/import`. Expo
Router params are strings in a URL, so the file list goes through a small
module-level slot instead: `setPendingImport(files)`, then
`takePendingImport()`, which also empties it. A second visit can't re-run the
same import.

## The import screen

- It's a **modal** (`presentation: 'modal'`), with swipe-to-dismiss off and the
  Android back button ignored while it runs. Leaving mid-import would orphan
  the work.
- `onProgress({ phase, done, total })` drives the label and the bar.
- In development, React's Strict Mode runs effects twice. A `useRef` flag makes
  sure the import starts once.
- Afterwards, the shared copies in the cache are deleted. The chat folder has
  its own copies.
