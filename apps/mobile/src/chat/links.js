// Turning link messages into the Links list. Pure functions: no database,
// no React, so Node tests run them as they are.
//
// The URLs come from @whatsave/core's tokenizeMessage, the same function
// MessageText uses to make links tappable in a bubble. If the list used its
// own regex, a URL ending in ")." could be one thing in the chat and
// another in the list. Calling the tokenizer means they always agree.
// See docs/mobile/notes/16-one-link-rule.md.
import { tokenizeMessage } from '@whatsave/core';

// "https://www.youtube.com/watch?v=1" -> "youtube.com".
// A regex, not new URL(...).hostname: React Native's URL class is a small
// polyfill whose hostname is itself a regex, while Node's follows the
// WHATWG standard (it lowercases, decodes punycode, throws on some input).
// Our own regex gives the same answer on the phone and in the tests.
// Skips "user:password@" and stops at the port, path, query or hash.
const HOST = /^https?:\/\/(?:[^@/?#]*@)?([^:/?#]+)/i;

export function domainOf(url) {
  const m = url.match(HOST);
  if (!m) return url;
  return m[1].replace(/^www\./i, '');
}

// rows: [{ seq, sender, content, ts }] -> one entry per URL, in list order,
// and inside one message in the order the URLs appear in the text.
export function extractLinks(rows) {
  const out = [];
  for (const row of rows) {
    for (const s of tokenizeMessage(row.content ?? '')) {
      if (!s.href) continue;
      out.push({ url: s.href, domain: domainOf(s.href), sender: row.sender, ts: row.ts, seq: row.seq });
    }
  }
  return out;
}

// "May 2024" in the phone's language. Section titles use this, and the
// tests compare against it rather than hard-coding English.
export function monthTitle(ts) {
  return new Date(ts).toLocaleDateString([], { month: 'long', year: 'numeric' });
}

const UNKNOWN = 'Unknown date';

// links -> [{ title, data }] for a SectionList. Sections appear in the order
// their first link appears (the list is newest first, so months run newest
// first too). Links without a time (ts NULL) go in one last section.
export function groupByMonth(links) {
  const sections = new Map();
  const unknown = [];
  for (const link of links) {
    if (link.ts == null) {
      unknown.push(link);
      continue;
    }
    const d = new Date(link.ts);
    const key = `${d.getFullYear()}-${d.getMonth()}`; // local month, like the chat
    if (!sections.has(key)) sections.set(key, { title: monthTitle(link.ts), data: [] });
    sections.get(key).data.push(link);
  }
  const out = [...sections.values()];
  if (unknown.length > 0) out.push({ title: UNKNOWN, data: unknown });
  return out;
}
