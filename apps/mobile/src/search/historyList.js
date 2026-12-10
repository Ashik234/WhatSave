// The search history list rule, as a pure function (no storage), so it can
// be tested in Node. history.js stores the result in kv-store.
//
// Web (SearchToolbar): [query, ...history.filter(q => q !== query)], capped
// at 10. Same idea, plus: whitespace is trimmed, one or two letters typed
// by accident aren't kept, and "Goa" / "goa" count as the same search.

// Returns a new list; the one passed in is not changed.
export function pushHistory(list, query, max = 10) {
  const q = (query ?? '').trim();
  if (q.length < 2) return list;
  const lower = q.toLowerCase();
  // The new spelling goes first; an older entry that differs only in
  // upper/lower case is dropped.
  return [q, ...list.filter((x) => x.toLowerCase() !== lower)].slice(0, max);
}
