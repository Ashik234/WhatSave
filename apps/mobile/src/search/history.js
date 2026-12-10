// Recent searches, kept across app restarts in kv-store (expo-sqlite's
// localStorage-like key/value store; the theme settings live there too).
//
// One list shared by every search screen, all-chats and in-chat alike, the
// way the web keeps one 'searchHistory' array in localStorage. It's a short
// list of strings, read and written whole, owned by no chat: exactly what a
// key/value store is for. Saved searches, which belong to a chat, get a
// table instead. See docs/mobile/notes/17-kv-vs-tables.md.
import Storage from 'expo-sqlite/kv-store';
import { pushHistory } from './historyList.js';

const KEY = 'searchHistory';

// Always resolves to an array of strings, whatever is (or isn't) stored.
export async function loadHistory() {
  try {
    const value = JSON.parse((await Storage.getItem(KEY)) ?? '[]');
    return Array.isArray(value) ? value.filter((q) => typeof q === 'string') : [];
  } catch {
    return [];
  }
}

// Adds a query (the rules are in pushHistory) and returns the new list, so
// the screen can show it without reading it back.
export async function recordSearch(query) {
  const next = pushHistory(await loadHistory(), query);
  await Storage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function clearHistory() {
  await Storage.removeItem(KEY);
}
