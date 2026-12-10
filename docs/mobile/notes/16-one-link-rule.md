# 16 — One link rule

Code: `apps/mobile/app/chat/[id]/links.js` (screen),
`apps/mobile/src/chat/links.js` (`extractLinks`, `domainOf`, `groupByMonth`),
`apps/mobile/src/db/links.js` (`listLinkMessages`).
Tests: `apps/mobile/test/links.test.mjs`.

## The problem: three regexes that must agree

A link shows up in three places:

1. **The bubble**: `MessageText` makes it tappable.
2. **The Links list**: one row per link.
3. **The importer**: `has_link = 1` on the message, used by the search
   filter "Links only" and by this list.

The web app has one regex in the parser and another copy in
`LinksDrawer`. Today they happen to be the same text
(`/https?:\/\/[^\s<]+/`), but nothing keeps them that way. If someone
"improves" one, say by trimming a trailing `.` or `)`, the drawer and the
chat start disagreeing about where a link ends.

## Mobile: ask the bubble's tokenizer

`extractLinks` does not have a regex. It runs each message through
`tokenizeMessage` from `@whatsave/core`, the same function `MessageText`
calls, and keeps the segments that have an `href`:

```js
for (const s of tokenizeMessage(row.content ?? '')) {
  if (!s.href) continue;
  out.push({ url: s.href, domain: domainOf(s.href), ... });
}
```

So whatever the bubble links, the list lists, by construction. The test
`trailing punctuation is whatever the bubble tokenizer links` checks this.
It doesn't hard-code `"https://ex.com/page)."`. It asks the tokenizer and
compares. It was proven by breaking it: a "smarter" regex that dropped the
trailing `.` and `)` made that test fail.

## Why no links table

The importer could write each URL into a `links(chat_id, seq, url)` table.
We don't, because:

- `has_link` already marks the rows, and `listLinkMessages` reads only
  those (`WHERE chat_id = ? AND has_link = 1`). It's a few hundred rows
  even in a long chat.
- A table would freeze the link rule at import time. If the tokenizer
  changes, old chats would keep the old URLs until re-imported. Extracting
  when the screen opens always uses today's rule.
- One less migration, and one less table to keep in step on delete.

The importer and the tokenizer use the same pattern (`https?://[^\s<]+`),
so `has_link` never marks a row the tokenizer finds nothing in. If that ever
happened, the list would just skip the row.

## Domain without `new URL()`

The web's `getDomain` uses `new URL(url).hostname`. In React Native,
`URL` is a small polyfill: its `hostname` is a regex of its own. In Node
(where the tests run) it's the full WHATWG parser, which lowercases,
converts unicode domains and throws on some input. Same code, different
answers. `domainOf` uses one regex instead, so the phone and the tests
agree:

```js
const HOST = /^https?:\/\/(?:[^@/?#]*@)?([^:/?#]+)/i;
```

It skips `user:password@`, stops at `:port`, `/`, `?` or `#`, then
removes a leading `www.`. (Web's `replace('www.', '')` removes the
*first* `www.` anywhere; ours only at the start.) No host → show the URL.

## Months instead of "Today / This week"

The web drawer has filter tabs: All, Today, This Week, This Month,
counted back from *now*. For an exported chat that's almost always
empty: the export is a snapshot, often months or years old. The mobile
list groups by the month the message was sent, in a `SectionList`:

- `groupByMonth` keeps sections in the order their first link appears.
  The list comes newest first, so the months do too.
- The key is the local year and month (`getFullYear()`/`getMonth()`),
  like the chat's day separators. The title is
  `toLocaleDateString([], { month: 'long', year: 'numeric' })`, so it's in
  the phone's language. The tests compare against `monthTitle()` instead
  of the English "May 2024".
- Links with no time (`ts` NULL) go in a last "Unknown date" section.

`SectionList` is FlatList's sibling: the same virtualization, plus
section headers (`renderSectionHeader`, sticky by default on iOS, turned
on here for Android with `stickySectionHeadersEnabled`).

## Gestures

- Tap → `Linking.openURL(url)`. It rejects when no app can open the link;
  `.catch(() => {})` ignores that.
- Long-press → the shared `ActionSheet` (note 13) with the URL as its
  title: **Copy link** (`expo-clipboard`), **Show in chat** (`dismissTo`
  with a `jump` nonce, like Bookmarks, note 12), **Open**.

Chat info's **Links (n)** counts links, not link messages: it runs the
same `extractLinks`, so the number always matches the list.
