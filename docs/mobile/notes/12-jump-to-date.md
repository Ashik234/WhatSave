# 12 — Jump to date: parsing labels vs one indexed lookup

Code: `apps/mobile/src/db/jump.js` (`findSeqForDay`),
`apps/mobile/app/chat/[id]/index.js` (calendar button, scrolling),
`apps/mobile/src/chat/useMessagePages.js` (`focusPosition`).
Tests: `apps/mobile/test/jump.test.mjs`.

## Web: parse the date labels back

`DateSheet.jsx` loops over every `type === 'date'` row of the loaded chat and
turns its label ("12/05/2024") back into a `Date` with `parseExportDateLabel`.
That parser always reads labels as **day/month**, so in a US export
("05/12/2024" = 12 May) it jumps to the wrong day. It also picks the closest
day *before* the one you asked for.

## Mobile: every row already has a time

At import, core parses each message line with the chat's **detected** date
order (DMY or MDY, `packages/core/src/dateOrder.js`) and the row stores a
real timestamp in `ts`. So "where does 3 May start?" is a database question:

```sql
SELECT seq, ts FROM messages
WHERE chat_id = ? AND kind = 'msg' AND ts >= ?   -- ? = local midnight of 3 May
ORDER BY ts, seq LIMIT 1
```

The `(chat_id, ts)` index from schema v2 makes it a jump to the first
matching entry instead of a scan. No labels are parsed, and US exports land
on the right day.

### The rule, and the edges

- **First message on or after the picked day.** If 3 May has none, you get
  the next day that does, and a toast says "No messages on 3 May — showing
  5 May". You never land somewhere you didn't ask for without being told.
- **Open at the date row.** The parser puts a date row right before each
  day's first message. If it's there (`seq - 1` is `kind = 'date'`), the
  chat opens at it, so the date pill is the first thing at the top.
- **After the last message:** the last message with a time, with the toast.
  The picker already stops at the chat's last day, so this is mostly a
  safety net.
- **No time (`ts` NULL):** system lines without a time are never picked.
  A chat with no timed messages at all returns `null`.
- **`exact` checks both ends of the day.** "Before the end of the picked
  day" alone would call the after-the-end fallback exact, since that
  message is earlier still. A test pins this.

## Reusing "open at a message"

Phase 1 already opens a chat at a search hit: the `seq` param makes
`useMessagePages` load a window around that message, and the screen scrolls
to it. Jump to date reuses that path with `router.setParams`, which updates
the current screen's params instead of pushing a new screen:

```js
router.setParams({ seq: String(found.seq), at: 'top', jump: String(Date.now()) });
```

- `at: 'top'` puts the row at the top instead of the middle.
- `jump` is a nonce. Picking the same day twice gives the same `seq`, and
  an unchanged param wouldn't trigger anything, so the screen remembers the
  last `seq|jump` it scrolled to, not "already scrolled once".

### Inverted list, inverted positions

`scrollToIndex({ viewPosition })` says where the row should end up: 0 = top
edge, 1 = bottom edge, 0.5 = middle. The chat list is **inverted** (drawn
upside down, then flipped), so the numbers flip too: in this list,
`viewPosition: 1` puts the row at the **top** of the screen.

## Native piece

The calendar is `DateTimePickerAndroid.open(...)`, Android's own dialog, with
`minimumDate`/`maximumDate` set to the chat's first and last message.
`onValueChange` runs only when the user presses OK.

## Review fix: the second jump

The final review found that a **second** jump (or "Show in chat" from
Bookmarks, Links or Media) could land about 100 messages after the target.
Why: when the route params change, the first render with the new `seq`
still holds the **old** window. The hook's reload is an effect, so
`loading` only becomes true on a later render, and `focusIndex` still points
into the old items. The scroll effect ran on that first render, remembered
the new target as done, and so never scrolled when the right window arrived.

The fix: the hook now returns `loaded` (`{ seq, position }`), which says
which request the current items answer. `shouldScrollToFocus`
(`src/chat/focusScroll.js`) only scrolls when that matches what the screen
asked for. It's a pure function, so `test/focusScroll.test.mjs` walks
through the renders one by one. The general lesson: state that an effect
will update is **stale for one render**. Compare it with what you asked for
before acting on it.
