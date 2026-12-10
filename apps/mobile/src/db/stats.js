// Chat statistics, computed by SQLite when the Stats screen opens.
//
// Web: stats are counted in JS over the whole message array once, at import,
// and stored inside the chat object, so they go stale if the messages ever
// change. Here every number is an aggregate query (COUNT / SUM / GROUP BY)
// over the chat's rows, run on open: always in step with the data.
// See docs/mobile/notes/14-stats-as-queries.md.
//
// Time buckets: ts is milliseconds of LOCAL time (that's how the parser
// builds it). strftime wants seconds, so ts / 1000 with 'unixepoch', then
// 'localtime' converts to the phone's time zone, the same one JS Date uses.
// Rows without a ts (system lines) are left out of the time buckets.

import { getSenderStats } from './chats.js';

const LOCAL = "ts / 1000, 'unixepoch', 'localtime'";

// "2024-01" -> "2024-02" (and "2024-12" -> "2025-01").
function nextMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

// SQL returns only months that have messages. A chart with gaps squeezed
// out would lie about quiet months, so fill every month from first to last.
function fillMonths(rows) {
  if (rows.length === 0) return [];
  const counts = new Map(rows.map((r) => [r.month, r.count]));
  const out = [];
  const last = rows[rows.length - 1].month;
  for (let m = rows[0].month; ; m = nextMonth(m)) {
    out.push({ month: m, count: counts.get(m) ?? 0 });
    if (m === last) break;
  }
  return out;
}

// strftime('%w') gives '0'..'6' (0 = Sunday), '%H' gives '00'..'23'.
function buckets(rows, size) {
  const out = Array(size).fill(0);
  for (const r of rows) out[r.bucket] = r.count;
  return out;
}

export async function getChatStats(db, chatId) {
  const where = "chat_id = ? AND kind = 'msg'";
  const timed = `${where} AND ts IS NOT NULL`;

  const [totals, senders, months, weekdays, hours] = await Promise.all([
    // SUM over zero rows is NULL, hence COALESCE.
    db.getFirstAsync(
      `SELECT COUNT(*) AS messages, COALESCE(SUM(has_media), 0) AS media,
              COALESCE(SUM(has_link), 0) AS links
       FROM messages WHERE ${where}`,
      [chatId]
    ),
    getSenderStats(db, chatId),
    db.getAllAsync(
      `SELECT strftime('%Y-%m', ${LOCAL}) AS month, COUNT(*) AS count
       FROM messages WHERE ${timed} GROUP BY month ORDER BY month`,
      [chatId]
    ),
    db.getAllAsync(
      `SELECT CAST(strftime('%w', ${LOCAL}) AS INTEGER) AS bucket, COUNT(*) AS count
       FROM messages WHERE ${timed} GROUP BY bucket`,
      [chatId]
    ),
    db.getAllAsync(
      `SELECT CAST(strftime('%H', ${LOCAL}) AS INTEGER) AS bucket, COUNT(*) AS count
       FROM messages WHERE ${timed} GROUP BY bucket`,
      [chatId]
    ),
  ]);

  return {
    messages: totals?.messages ?? 0,
    media: totals?.media ?? 0,
    links: totals?.links ?? 0,
    senders,
    byMonth: fillMonths(months),
    byWeekday: buckets(weekdays, 7),
    byHour: buckets(hours, 24),
  };
}
