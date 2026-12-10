// Search filters: the plain-data side (no SQL, no React).
//
// On the web, filters live in component state and are applied with
// messages.filter(...) over the whole chat array on every change. Here a
// filters object is just data: src/db/search.js turns it into WHERE clauses,
// the search screen shows it as chips, and saved searches (phase 2, step 7)
// store it as JSON. Keeping it plain data is what lets all three share it.
//
// Shape (also what saved searches store):
//   sender  string | null   in-chat search only (senders differ per chat)
//   from    ms | null       start of the first picked day (local time)
//   to      ms | null       END of the last picked day, so the day is included
//   media   boolean         messages with media, file present or not
//   links   boolean         messages with a link

export const EMPTY_FILTERS = Object.freeze({
  sender: null,
  from: null,
  to: null,
  media: false,
  links: false,
});

// Accepts a partial object (an older saved search may lack a key).
export function hasFilters(f) {
  if (!f) return false;
  return Boolean(f.sender) || f.from != null || f.to != null || f.media === true || f.links === true;
}

// Timestamps in the database are local-time milliseconds (the parser builds
// them with new Date(y, m, d, h, min)), so day bounds are built the same way.
// new Date(y, m, d + 1) handles month ends and DST days: it is "next local
// midnight", whatever the length of the day.
export function dayStart(date) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function dayEnd(date) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - 1;
}

// Same format as the dates on search results ("3 May 2024", or "May 3, 2024"
// on a US-English phone: the phone's locale decides).
export function formatDay(ts) {
  return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

// One chip per active filter, always in this order. A chip's key is the
// filters key it removes: { ...f, [key]: EMPTY_FILTERS[key] }.
export function filterChips(f) {
  if (!f) return [];
  const chips = [];
  if (f.sender) chips.push({ key: 'sender', label: f.sender });
  if (f.from != null) chips.push({ key: 'from', label: `From ${formatDay(f.from)}` });
  if (f.to != null) chips.push({ key: 'to', label: `To ${formatDay(f.to)}` });
  if (f.media === true) chips.push({ key: 'media', label: 'Media only' });
  if (f.links === true) chips.push({ key: 'links', label: 'Links only' });
  return chips;
}
