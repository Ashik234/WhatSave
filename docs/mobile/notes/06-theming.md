# 06 — Theming: CSS variables vs style objects and context

Code: `apps/mobile/src/theme/units.js`, `apps/mobile/src/theme/ThemeProvider.js`.
Tests: `apps/mobile/test/theme.test.mjs`.

## On the web

The web app themes with CSS:

- `THEME_SCHEMES` from `@whatsave/core` is written into **CSS variables** on
  `<html>` (`--bg-main`, `--msg-out`, …), plus a `dark`/`light` class.
- Every element reads them with `var(--bg-main)`. The browser's **cascade**
  passes them down the whole page, so changing one variable repaints
  everything.
- Sizes are CSS strings: `'0.5rem'`, `'4px'`.

## On React Native

None of that exists:

| Web | React Native |
|---|---|
| CSS files, classes | style **objects**: `{ backgroundColor: '#0b141a' }` |
| cascade / inheritance | none (except text style inside nested `<Text>`) |
| `var(--x)` | a plain JS value you pass in |
| `rem`, `px`, `%`, `vh` | numbers in **dp**, plus `'50%'` strings |

**dp** (density-independent pixels): `width: 100` looks the same physical size
on a low-res and a high-res phone. The phone multiplies by its pixel density.
A CSS px on the web plays the same role, so `1px → 1dp` and
`1rem (16px) → 16dp`.

### Reusing the web's tables: `units.js`

The bubble shapes in `@whatsave/core` are CSS strings, so they're converted:

```js
remToDp('0.5rem')  // 8
toRNStyle({ borderRadius: '1.125rem', borderBottomRightRadius: '0.25rem' })
                   // { borderRadius: 18, borderBottomRightRadius: 4 }
bubbleShape('ios', true)   // same, via core's getBubbleStyle
```

Colors (`'#005c4b'`, `'rgba(…)'`) are valid in RN as they are.

## Context instead of the cascade

With no cascade, the theme has to reach components some other way. React's
**context** does that: one provider near the root holds the value, and any
component below it can read it.

```jsx
// app/_layout.js (Task 9)
<ThemeProvider>
  <Stack />
</ThemeProvider>

// any screen
const { colors, bubbleShape } = useTheme();
<View style={[styles.bubble, bubbleShape(isMe), { backgroundColor: isMe ? colors.msgOut : colors.msgIn }]} />
```

When a setting changes, the provider's value changes, and React re-renders the
components that use it. That's the RN equivalent of "change the variable,
everything repaints".

`useTheme()` returns:
`mode` (`'light' | 'dark'`), `modeSetting` (`'system' | 'light' | 'dark'`),
`schemeKey`, `scheme`, `colors` (the scheme's tokens for the current mode),
`primary`, `bubbleKey`, `bubbleShape(isMe)`, `fontScale`, and a setter for each
setting.

The value is wrapped in `useMemo`, so the object stays the same between
renders unless a setting changes. Otherwise every render of the provider
would create a new object and re-render every reader.

React 19 lets you render the context itself as the provider:
`<ThemeContext value={…}>`. Older code writes `<ThemeContext.Provider value={…}>`.

### Following the phone's dark mode

`useColorScheme()` from `react-native` returns the phone's `'light' | 'dark'`
and re-renders when the user flips it. `resolveMode(setting, system)` picks:
the user's choice if it's `light` or `dark`; otherwise the phone's; dark if the
phone hasn't reported yet. (`app.json` has `userInterfaceStyle: "automatic"`,
and `expo-system-ui` is installed for that.)

## Saving settings: why `getItemSync`

Settings live in `expo-sqlite/kv-store`, a small key-value store (like the
web's `localStorage`) inside SQLite:

| key | default | allowed |
|---|---|---|
| `settings.mode` | `system` | system, light, dark |
| `settings.scheme` | `whatsapp` | keys of `THEME_SCHEMES` |
| `settings.bubble` | `default` | keys of `bubbleStyles` |
| `settings.fontScale` | `1` | 0.9, 1, 1.15, 1.3 |

Saved values are **read synchronously** (`getItemSync`) inside the `useState`
initializer, so the very first frame already has the user's theme. With the
async `getItem`, the first render would use the defaults, then switch a moment
later: a visible flash. A synchronous read of a handful of tiny keys is fast
enough to do once at startup.

Writes use the async `setItem`. The state has already changed on screen, so
there's no need to wait for the disk.

An unknown or old value (say a scheme removed in a later version) falls back
to the default instead of crashing.
