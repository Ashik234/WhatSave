// Jump to date: which message should the chat open at for a picked day?
//
// The web app has no timestamps to search on: it walks its "date" rows and
// parses their labels back into dates (always as day/month, so US exports
// land on the wrong day). Here every message row already has a real `ts`,
// parsed at import with the chat's detected date order, so the question is
// one lookup on the (chat_id, ts) index from schema v2.
// See docs/mobile/notes/12-jump-to-date.md.
//
// Rule: the FIRST message on or after the picked day. If that day has no
// messages it's the next day that does (exact = false, the screen says so).
// After the last message: the last message (exact = false).
// Messages without a ts (system lines) are never picked.

import { dayEnd } from '../search/filters.js';

// dayStartMs = local midnight of the picked day (filters.dayStart).
// Returns { seq, ts, exact } or null when the chat has no timestamped message.
//   seq   where to open: the day's date row when it sits right before the
//         message, so the date pill shows at the top of the screen
//   ts    the found message's time (for "showing 5 May" in the toast)
//   exact whether that message is on the picked day
export async function findSeqForDay(db, chatId, dayStartMs) {
  let hit = await db.getFirstAsync(
    `SELECT seq, ts FROM messages
     WHERE chat_id = ? AND kind = 'msg' AND ts >= ?
     ORDER BY ts, seq LIMIT 1`,
    [chatId, dayStartMs]
  );
  let after = false;
  if (!hit) {
    // Picked a day after the chat ends: open at the last message.
    hit = await db.getFirstAsync(
      `SELECT seq, ts FROM messages
       WHERE chat_id = ? AND kind = 'msg' AND ts IS NOT NULL
       ORDER BY ts DESC, seq DESC LIMIT 1`,
      [chatId]
    );
    if (!hit) return null;
    after = true;
  }

  // Both bounds: the fallback message is BEFORE the picked day, so "earlier
  // than the day's end" alone would wrongly call it exact.
  const exact = hit.ts >= dayStartMs && hit.ts <= dayEnd(dayStartMs);

  let seq = hit.seq;
  if (!after) {
    // The parser puts a date row before each day's first message. Opening
    // there puts the date pill on screen. (Not for the "after the end"
    // case: there the user asked for a day past it, and the last message
    // itself is the answer.)
    const prev = await db.getFirstAsync(
      'SELECT kind FROM messages WHERE chat_id = ? AND seq = ?',
      [chatId, hit.seq - 1]
    );
    if (prev?.kind === 'date') seq = hit.seq - 1;
  }
  return { seq, ts: hit.ts, exact };
}
