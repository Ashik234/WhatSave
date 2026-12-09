// Platform-neutral message formatting.
//
// The web app's formatMessageContent() returns an HTML string for
// dangerouslySetInnerHTML. React Native can't render HTML, so this returns
// plain data instead: a list of segments, each with its styling flags.
// Web can render segments as <strong>/<a>/<mark>, native as nested <Text>.
//
// Same rules as formatMessageContent: links first (https?://…), then *bold*
// (non-greedy, within a line) in the remaining text, then search highlights
// (case-insensitive, query of 2+ characters, matched literally).

const LINK = /https?:\/\/[^\s<]+/g;
const BOLD = /\*(.*?)\*/g;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function seg(text, bold = false, href = null, highlight = false) {
  return { text, bold, href, highlight };
}

// Split plain text into normal / bold segments.
function splitBold(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(BOLD)) {
    if (m.index > last) out.push(seg(text.slice(last, m.index)));
    if (m[1]) out.push(seg(m[1], true));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(seg(text.slice(last)));
  return out;
}

// Links first (so a URL's characters never start a bold span), bold in between.
function baseSegments(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    if (m.index > last) out.push(...splitBold(text.slice(last, m.index)));
    out.push(seg(m[0], false, m[0]));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(...splitBold(text.slice(last)));
  return out;
}

// Mark [start, end) ranges of the displayed text as highlighted,
// splitting segments at the range edges.
function applyHighlights(segments, ranges) {
  if (ranges.length === 0) return segments;
  const out = [];
  let offset = 0;
  for (const s of segments) {
    const start = offset;
    const end = offset + s.text.length;
    const cuts = new Set([start, end]);
    for (const [a, b] of ranges) {
      if (a > start && a < end) cuts.add(a);
      if (b > start && b < end) cuts.add(b);
    }
    const points = [...cuts].sort((x, y) => x - y);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const hit = ranges.some(([ra, rb]) => a >= ra && b <= rb);
      out.push(seg(s.text.slice(a - start, b - start), s.bold, s.href, hit));
    }
    offset = end;
  }
  return out;
}

function mergeNeighbors(segments) {
  const out = [];
  for (const s of segments) {
    const prev = out[out.length - 1];
    if (prev && prev.bold === s.bold && prev.href === s.href && prev.highlight === s.highlight) {
      prev.text += s.text;
    } else {
      out.push({ ...s });
    }
  }
  return out;
}

/**
 * @param {string} text Message content.
 * @param {string} [query] Search text to highlight (2+ characters after trim).
 * @returns {Array<{ text: string, bold: boolean, href: string | null, highlight: boolean }>}
 */
export function tokenizeMessage(text, query = '') {
  if (!text) return [];
  const segments = baseSegments(String(text));

  const q = (query || '').trim();
  const ranges = [];
  if (q.length >= 2) {
    const shown = segments.map((s) => s.text).join('');
    for (const m of shown.matchAll(new RegExp(escapeRegExp(q), 'giu'))) {
      ranges.push([m.index, m.index + m[0].length]);
    }
  }

  return mergeNeighbors(applyHighlights(segments, ranges));
}
