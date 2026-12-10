# 14 — Stats: counted once vs asked every time

Code: `apps/mobile/src/db/stats.js` (`getChatStats`),
`apps/mobile/app/chat/[id]/stats.js`, `apps/mobile/src/components/BarRow.js`.
Tests: `apps/mobile/test/stats.test.mjs`.

## Web: count at import, keep the result

The web parser counts messages, media and messages per sender while it
reads the file, and stores the totals inside the chat object
(`chat.stats`). `StatsDrawer` just displays them. That's fast, but the
numbers are a snapshot: if the messages ever changed (a parser fix, a
re-import), the stored stats would quietly disagree with them.

## Mobile: aggregate queries when the screen opens

The messages are rows in SQLite, and SQL can summarise rows itself:

```sql
-- totals: one pass over this chat's rows
SELECT COUNT(*) AS messages, COALESCE(SUM(has_media), 0) AS media,
       COALESCE(SUM(has_link), 0) AS links
FROM messages WHERE chat_id = ? AND kind = 'msg';

-- per month
SELECT strftime('%Y-%m', ts / 1000, 'unixepoch', 'localtime') AS month, COUNT(*)
FROM messages WHERE chat_id = ? AND kind = 'msg' AND ts IS NOT NULL
GROUP BY month ORDER BY month;
```

- `SUM(has_media)` works because the flags are 0/1, so summing them counts
  the 1s. `COALESCE(..., 0)` because `SUM` over zero rows is `NULL`, not 0.
- `GROUP BY` puts rows in buckets and `COUNT(*)` counts each bucket. Weekday
  (`%w`, 0 = Sunday) and hour (`%H`) are the same query with another format.
- The five queries run together (`Promise.all`); even a large chat answers in
  well under a second. Nothing is stored, so nothing can go stale.

### Time zones: `'localtime'`

`ts` is milliseconds, built by the parser from the chat's local times.
`strftime` wants seconds, so `ts / 1000` with `'unixepoch'`, and then
`'localtime'` converts to the phone's time zone, the same one JavaScript's
`Date` uses. Without it, SQLite works in UTC and every hour bucket on an
Indian phone moves by 5½ hours. The test compares each bucket against
`new Date(ts).getDay()` / `.getHours()`, so it passes in any time zone, and
it fails if `'localtime'` is removed.

### Empty months are filled in JS

`GROUP BY` only returns months that have messages. A chart that skips quiet
months would look busier than the chat was, so `fillMonths` walks from the
first month to the last and adds the missing ones with 0.

## Charts without a library

Each bar is a `View` with a percentage size: `width: '42%'` for the sender
and weekday bars (`BarRow`), `height: '42%'` for the month and hour columns.
React Native's flexbox accepts percentages like CSS does. For a few dozen
bars that's all a chart needs, and there's nothing to install or rebuild.
Long month strips sit in a horizontal `ScrollView`.
