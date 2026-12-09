// The app's theme, shared through React context.
//
// The web app sets CSS variables on <html> and every element reads them with
// var(--bg-main). React Native has no CSS and no cascade: each component gets
// its colors as plain values in a style object. So the theme lives in a React
// context, and any component calls useTheme() to read it. When a setting
// changes, the provider re-renders and every component using it updates.
//
// Colors and bubble shapes come from @whatsave/core, the same tables the web
// uses, so both apps look the same.
//
// Settings are saved in expo-sqlite's key-value store. They're read with
// getItemSync while the provider first renders, so the very first frame is
// already in the right colors (no flash of the default theme). An async read
// would show the defaults for a moment, then switch.

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { THEME_SCHEMES, DEFAULT_SCHEME, bubbleStyles } from '@whatsave/core';
import { bubbleShape as shapeFor, resolveMode } from './units.js';

const MODES = ['system', 'light', 'dark'];
export const FONT_SCALES = [0.9, 1, 1.15, 1.3];

const KEYS = {
  mode: 'settings.mode',
  scheme: 'settings.scheme',
  bubble: 'settings.bubble',
  fontScale: 'settings.fontScale',
};

// Read a saved value, falling back to the default if it's missing or no
// longer valid (for example a scheme removed in a later version).
function readSetting(key, isValid, fallback, parse = (v) => v) {
  try {
    const raw = Storage.getItemSync(key);
    if (raw == null) return fallback;
    const value = parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  // Fire and forget: the state is already updated, the write can finish later.
  Storage.setItem(key, String(value)).catch(() => {});
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme(); // 'light' | 'dark' | null; re-renders on change

  const [modeSetting, setModeState] = useState(() =>
    readSetting(KEYS.mode, (v) => MODES.includes(v), 'system'));
  const [schemeKey, setSchemeState] = useState(() =>
    readSetting(KEYS.scheme, (v) => v in THEME_SCHEMES, DEFAULT_SCHEME));
  const [bubbleKey, setBubbleState] = useState(() =>
    readSetting(KEYS.bubble, (v) => v in bubbleStyles, 'default'));
  const [fontScale, setFontScaleState] = useState(() =>
    readSetting(KEYS.fontScale, (v) => FONT_SCALES.includes(v), 1, Number));

  const setModeSetting = useCallback((v) => {
    if (!MODES.includes(v)) return;
    setModeState(v); save(KEYS.mode, v);
  }, []);
  const setSchemeKey = useCallback((v) => {
    if (!(v in THEME_SCHEMES)) return;
    setSchemeState(v); save(KEYS.scheme, v);
  }, []);
  const setBubbleKey = useCallback((v) => {
    if (!(v in bubbleStyles)) return;
    setBubbleState(v); save(KEYS.bubble, v);
  }, []);
  const setFontScale = useCallback((v) => {
    if (!FONT_SCALES.includes(v)) return;
    setFontScaleState(v); save(KEYS.fontScale, v);
  }, []);

  const mode = resolveMode(modeSetting, systemScheme);

  // useMemo keeps the same object between renders unless a setting changed,
  // so components reading the theme don't re-render for nothing.
  const value = useMemo(() => {
    const scheme = THEME_SCHEMES[schemeKey];
    return {
      mode,
      modeSetting,
      schemeKey,
      scheme,
      colors: scheme[mode],
      primary: scheme.primary,
      bubbleKey,
      bubbleShape: (isMe) => shapeFor(bubbleKey, isMe),
      fontScale,
      setModeSetting,
      setSchemeKey,
      setBubbleKey,
      setFontScale,
    };
  }, [mode, modeSetting, schemeKey, bubbleKey, fontScale,
    setModeSetting, setSchemeKey, setBubbleKey, setFontScale]);

  // React 19: a context object can be rendered directly as its provider.
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme() must be used inside <ThemeProvider>');
  return theme;
}
