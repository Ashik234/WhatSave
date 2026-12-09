// Turning the web's CSS values into React Native style values.
//
// The web keeps sizes as CSS strings: '0.5rem', '4px'. React Native has no
// CSS units at all: a style number is a size in dp (density-independent
// pixels), and strings like '0.5rem' are rejected. 1rem on the web is 16px by
// default, and 1 CSS px is roughly 1 dp, so 1rem -> 16 dp.
//
// Pure functions, no react-native imports, so they run in Node tests.

import { getBubbleStyle } from '@whatsave/core';

const REM = 16;
const LENGTH = /^(-?\d*\.?\d+)(rem|px)?$/;

// '0.5rem' -> 8, '4px' -> 4, '0' -> 0, 12 -> 12, anything else -> 0.
export function remToDp(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const m = String(value ?? '').trim().match(LENGTH);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' ? n * REM : n;
}

// A CSS-style object -> an RN style object. Lengths become numbers; anything
// that is not a length (colors, keywords) is kept as it is.
export function toRNStyle(cssStyle) {
  const out = {};
  for (const [key, value] of Object.entries(cssStyle ?? {})) {
    const isLength = typeof value === 'number' || LENGTH.test(String(value).trim());
    out[key] = isLength ? remToDp(value) : value;
  }
  return out;
}

// Corner radii for a message bubble, from the same table the web uses.
// Unknown keys fall back to 'default' inside getBubbleStyle.
export function bubbleShape(bubbleKey, isMe) {
  return toRNStyle(getBubbleStyle(bubbleKey, isMe));
}

// 'system' follows the phone's setting. Before the phone reports one
// (systemScheme null), use dark, which is WhatsApp's look and the splash color.
export function resolveMode(setting, systemScheme) {
  if (setting === 'light' || setting === 'dark') return setting;
  return systemScheme === 'light' ? 'light' : 'dark';
}
