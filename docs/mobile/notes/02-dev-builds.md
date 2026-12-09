# 02 — Shipping code: a web bundle vs a native app + JS bundle

## What the web app does

`npm run build` turns `apps/web` into static files (HTML, JS, CSS). Any
browser can run them. The browser already contains everything the app
might call: file reading, IndexedDB, video, audio, the clipboard. Deploying
means uploading files.

## What native does instead

A React Native app has two parts:

1. **The native binary** (an APK on Android): Java/Kotlin/C++ code compiled
   for the phone. It contains the JavaScript engine (Hermes) and every
   **native module** the app can call: SQLite, the file system, the video
   player, unzip, share-intent handling.
2. **The JavaScript bundle**: your React code, which Metro builds from
   `apps/mobile`. In development it's served live from your PC
   (`npm run mobile:tunnel`); in a release it's packed inside the APK.

JS can only call native modules that were **compiled into the binary**.

## Expo Go vs a development build

- **Expo Go** is a ready-made binary from the Play Store with a fixed set of
  Expo modules inside. That's why the exercises "just worked" by scanning a
  QR code, and why it can't run WhatSave any more: `expo-share-intent` (to
  appear in WhatsApp's share menu) and `react-native-zip-archive` (native
  unzip) aren't in it.
- **A development build** is our own binary: the same idea as Expo Go, but
  with exactly the native modules in
  [apps/mobile/package.json](../../../apps/mobile/package.json) and our own
  app id `io.github.ashik234.whatsave`. It still loads the JS live from the
  PC, so editing a screen reloads in a second, as before.

## How the binary is made here

- [app.json](../../../apps/mobile/app.json) **describes** the native project:
  the package name, the plugins and their options (`enableFTS` for SQLite,
  the share filters `*/*`, no microphone permission). Nobody edits
  `android/` by hand. `npx expo prebuild` generates it from `app.json`, and
  that's why `/android` is in `.gitignore` (Expo calls this "Continuous
  Native Generation").
- [eas.json](../../../apps/mobile/eas.json) defines the **development** build
  profile: a debug APK with the dev client inside, for installing directly
  on the phone.
- **EAS Build** runs the native compile in Expo's cloud, so this Windows PC
  doesn't need Android Studio. `npx eas-cli build --profile development
  --platform android` uploads the repo, builds, and returns a link to the APK.

## When do I need a new build?

| Change | New build? |
|---|---|
| Any JS: screens, styles, logic, `@whatsave/core` | No. It reloads live. |
| Adding or upgrading a package with native code (`npx expo install …` says "native module") | **Yes** |
| Changing a plugin option or anything native in `app.json` (package, permissions, intent filters) | **Yes** |
| Upgrading the Expo SDK | **Yes** |

That's why this task installed every native package Phase 1 needs at once
(SQLite FTS, share intent, zip, video, audio, sharing, system UI): one
build now, no rebuilds while building the screens.

## A thing we caught

Following the phone's dark mode (`"userInterfaceStyle": "automatic"`)
worked in Expo Go but needs the `expo-system-ui` native module in our own
build. `npx expo prebuild` warned about it, so it went into this build. It's
a good habit: run prebuild locally and read its warnings before spending a
cloud build.
