# 07 — Receiving shares: Android intents

Code: `apps/mobile/app/_layout.js` (`ShareIntentProvider`, `ShareIntentWatcher`),
`apps/mobile/app/+native-intent.js`, the `expo-share-intent` plugin in
`app.json`.

## The web has nothing like this

A web page can't appear in the phone's **Share** sheet. On the web, the user
saves the export somewhere, opens the site and picks the file. On Android,
WhatsApp → ⋮ → More → Export chat → **WhatSave** hands the file straight to
the app. That's the main reason to have a native app at all.

## Intents and intent filters

Android apps talk through **intents**: "I want to do ACTION with this DATA".
Sharing is the `SEND` action (one file) or `SEND_MULTIPLE` (several, e.g. a
chat `.txt` plus its photos).

The Share sheet lists every app whose **manifest** declares an **intent
filter** for that action and MIME type. The `expo-share-intent` config plugin
writes those filters into `AndroidManifest.xml` at build time, from `app.json`:

```json
["expo-share-intent", {
  "androidIntentFilters": ["*/*"],
  "androidMultiIntentFilters": ["*/*"],
  "disableIOS": true
}]
```

`*/*` accepts any type, because WhatsApp shares a chat as `text/plain`, a zip
as `application/zip`, and some phones send `application/octet-stream`.
`importChat` checks what actually arrived and rejects what isn't a chat.

## Why it needs a development build

The manifest is **native**. Expo Go is a prebuilt app with its own manifest,
and it can't gain new intent filters. Only a build of *our* app (EAS
development build, note 02) has them. Changing `app.json` plugins means a new
build. Changing JavaScript doesn't.

## From the native side to React

1. Android starts (or resumes) the app with the `SEND` intent.
2. `expo-share-intent`'s native module copies each shared file into the app's
   **cache** (the sending app's `content://` permission is temporary). It
   reports `{ path: 'file://…', fileName, mimeType }`.
3. `<ShareIntentProvider>` exposes it through `useShareIntentContext()`:
   `{ hasShareIntent, shareIntent, resetShareIntent }`.
4. `ShareIntentWatcher` (renders nothing) reacts to `hasShareIntent`. It maps
   the files, calls `resetShareIntent()` so the share isn't handled twice,
   stores the files with `setPendingImport` and does `router.push('/import')`.
   If an app shared plain **text** instead of a file, the text is written to
   `cache/WhatsApp Chat.txt` and imported like a file.

The watcher sits inside every provider, because it needs the router. The
import screen it opens needs the database and the theme.

## `+native-intent.js`

Expo Router turns every URL the app is opened with into a screen. A share
can also come in as a deep link like `whatsave://dataUrl=whatsaveShareKey`
(always on iOS's share extension). That matches no screen, so Expo Router
would show "Unmatched route".

`app/+native-intent.js` exports `redirectSystemPath({ path })`, which Expo
Router calls **before** matching. Share links (recognised with
`getShareExtensionKey()` from `expo-share-intent`) go to `/`. The watcher then
does the real work. Every other path passes through unchanged.

## Cold start vs warm start

- **Cold:** the app wasn't running. The provider reads the intent on launch,
  and `hasShareIntent` is true on the first render after it's ready.
- **Warm:** the app was in the background. The manifest's
  `launchMode="singleTask"` (set by the plugin) brings the same instance to
  the front, and the module emits the new intent.

The watcher's effect handles both the same way.
