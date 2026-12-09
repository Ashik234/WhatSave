# 01 — Routing: react-router on web vs Expo Router on native

## What the web app does

`apps/web` is a single page. [App.jsx](../../../apps/web/src/App.jsx) holds the
state and decides what to show (sidebar, chat, drawers) with React state and
conditional rendering. The browser gives you a URL bar, back/forward buttons
and history for free; a router library maps `location.pathname` to
components when you need real pages.

## What native does instead

There is no URL bar. Screens live in a **stack**: opening a screen pushes it
on top, back pops it, and the Android back button and the iOS swipe-back
gesture do the popping. Exercise 5 built that by hand with React Navigation
(`NavigationContainer` + `Stack.Navigator` + `Stack.Screen`).

**Expo Router** is the same React Navigation underneath, but the routes come
from **files** in `apps/mobile/app/`, like Next.js pages:

| File | Route | Like on web |
|---|---|---|
| [app/_layout.js](../../../apps/mobile/app/_layout.js) | wraps every screen | the `<App>` shell around `<Routes>` |
| [app/index.js](../../../apps/mobile/app/index.js) | `/` | home page |
| [app/lab/index.js](../../../apps/mobile/app/lab/index.js) | `/lab` | `/lab` |
| [app/lab/[id].js](../../../apps/mobile/app/lab/[id].js) | `/lab/01` … | `/lab/:id` in react-router |

- `_layout.js` is the persistent shell. It renders a `<Stack>`, and every
  screen file renders inside it. Providers every screen needs (database,
  theme, share intent) get added here later.
- `<Link href="/lab">` and `router.push('/lab/03')` navigate; `[id]` becomes
  `useLocalSearchParams().id`.
- A screen sets its own header with `<Stack.Screen options={{ title }} />`
  rendered inside the screen. That's the file-based equivalent of the
  `options` prop from Exercise 5.

## Why `App.js` and `index.js` are gone

`package.json` now has `"main": "expo-router/entry"`. Expo Router's entry
registers the app and builds the navigator from `app/`, so there is no
hand-written root component any more. The exercise switcher in `App.js` was
replaced by the dev-only **Lab** (`/lab`), which lists all ten exercises.

## Gotchas found while porting

- **Every file under `app/` is a route.** The exercise list lives in
  [src/lab/exercises.js](../../../apps/mobile/src/lab/exercises.js), because
  putting it in `app/lab/` would have created a `/lab/exercises` screen.
- **Nested navigators.** Exercise 5 has its own `NavigationContainer`. Inside
  Expo Router that throws, so `/lab/05` wraps it in `NavigationIndependentTree`.
- **Dev-only screens.** `/lab` and `/lab/[id]` return `<Redirect href="/" />`
  when `__DEV__` is false, so a release build never shows them.
- **One React for the whole monorepo.** Expo Router can also render on the web,
  so installing it pulled in the newest `react-dom` (19.3.1), and with it a
  second React. Two Reacts in one app crash with "Invalid hook call". The root
  `package.json` now pins `react` and `react-dom` to 19.3.0 with npm
  `overrides`, the version Expo SDK 58 requires. `npx expo-doctor` is what
  caught it.
