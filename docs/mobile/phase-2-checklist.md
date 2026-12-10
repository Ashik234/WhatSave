# WhatSave mobile — Phase 2 device checklist

Run on the phone with the **phase 2 development build** installed
(datetimepicker + expo-clipboard) and `npm run mobile:tunnel` running.
Tick each line; anything that fails goes back to the task that owns it.

## Upgrade (run first)

A phone that ran phase 1 has a schema v1 database with real chats in it.
Opening it with this build runs the v2, v3 and v4 migrations once.
Install over it (**don't** clear the app's storage or uninstall):

- [ ] The app opens; every phase 1 chat is still in the list, same names
      and previews.
- [ ] An old chat opens and scrolls; its photos still show.
- [ ] Search (all chats and inside an old chat) still finds old messages.
- [ ] Inside an old chat: empty box + **Media only** finds its media,
      including `[Media omitted]` (the v2 backfill).
- [ ] Bookmark a message in an old chat; Chat info shows Bookmarked 1,
      Links, Stats and Media open.
- [ ] Delete an old chat: it goes away with no error, and the rest stay.

## Filters (Tasks 2–4)

In-chat search (open a chat → search):

- [ ] Filter button (sliders icon) right of the search box opens the panel;
      backdrop tap and the back button close it.
- [ ] Empty search box + **Media only** → media messages, newest first,
      including `[Media omitted]` ones.
- [ ] Add a **Sender** → the list narrows to that person.
- [ ] **From** / **To** open Android's date dialog; days outside the chat are
      greyed out; To can't be before From.
- [ ] Each active filter shows as a chip under the search box; tapping a
      chip's ✕ removes only that filter. **Clear all** in the panel removes all.
- [ ] Filter button is tinted while any filter is on.
- [ ] A 2-letter query + **Links only** finds only messages with links.
- [ ] Filters that match nothing → "No messages match these filters".
- [ ] Tapping a result opens the chat at that message.

Global search (chat list → search):

- [ ] No Sender row in the panel.
- [ ] **Links only** + a 3-letter query finds links across chats.
- [ ] From/To limits span all chats.

## Jump to date (Task 5)

- [ ] Calendar button in the chat header (left of search) opens Android's
      date dialog; days before the first / after the last message are greyed out.
- [ ] Jump to a day in the middle of the largest chat: that day's **date pill
      sits at the top** of the screen.
- [ ] After the jump, scrolling up (older) and down (newer) both load more.
- [ ] Jump again to another day from the same screen: it scrolls again.
- [ ] Jump to the **same** day twice (scroll away in between): it scrolls back.
- [ ] A day with no messages → toast "No messages on … — showing …" and the
      next day with messages is at the top.
- [ ] A US-format (month/day) chat lands on the right day.

## Bookmarks (Tasks 6–7)

- [ ] Long-press a message → light vibration + sheet with **Bookmark** and
      **Copy text**; backdrop tap / back button close it.
- [ ] Bookmark → a small bookmark icon appears next to that message's time,
      and only there. Scrolling stays smooth.
- [ ] (Optional, dev) `DEBUG_RENDERS = true` in `MessageBubble.js`: one
      `bubble render seq N` line per toggle.
- [ ] Long-press a bookmarked message → **Remove bookmark** → icon gone.
- [ ] **Copy text** → paste into another app: same text.
- [ ] A short tap on a link / image / voice note still opens or plays it.
      (Long-press works on the text and the bubble around it; on an image
      or player the inner control takes the touch.)
- [ ] Chat info → **In this chat → Bookmarked messages (n)** shows the right count.
- [ ] The list shows newest message first; tap one → back in the chat, at
      that message (no second copy of the chat: back goes to the chat list).
- [ ] Long-press in the list → **Remove bookmark**; back in the chat, its
      icon is gone.
- [ ] A bookmark in chat A never shows in chat B.
- [ ] Delete a chat with bookmarks → re-import it: no bookmarks.

## Stats (Task 8)

- [ ] Chat info → **In this chat → Stats** opens the stats screen.
- [ ] Messages and Media tiles match Chat info's Messages / Media files
      counts (Media can be higher: it also counts "[Media omitted]").
- [ ] "Who talks most": one bar per person, colours like the bubbles; the %
      add up to about 100.
- [ ] "Per month" shows every month from first to last, quiet months as
      empty columns; a long chat scrolls sideways.
- [ ] "Busiest day" sentence names a day and hour that look right for the chat.
- [ ] The largest chat's stats open in under a second.

## Media gallery (Task 9)

- [ ] Chat info → **Media, docs and voice notes (n)** opens the gallery.
- [ ] Sample chat ("Goa Trip"): **Photos 4**, **Videos 1**, **Docs 2**
      (the voice note + the PDF).
- [ ] Photos: 3-column grid, newest first. Videos: tiles show a still frame
      (or a dark tile) with a play badge.
- [ ] A big media export: the grid scrolls smoothly and keeps loading more.
- [ ] Tap a photo → full screen; swipe left/right through the others.
- [ ] Videos tab → tap → it plays; swipe away → it stops (sound stops too).
- [ ] Viewer **Share** opens Android's share sheet.
- [ ] Viewer **Show in chat** → back in the chat at that message.
- [ ] Docs: tap the PDF → share/open sheet (open it in a PDF app).

## Links (Task 10)

- [ ] Chat info → **In this chat → Links (n)**; n = number of rows in the list.
- [ ] Links are grouped by month (newest first), in the phone's language;
      each row: domain (bold, no `www.`), the URL, sender · date.
- [ ] A message with two links gives two rows.
- [ ] A link ending in `.` or `)` in the chat: the list shows exactly the
      part that is tappable (blue) in the bubble.
- [ ] Tap a row → the link opens in the browser / app.
- [ ] Long-press → **Copy link** (paste it somewhere to check),
      **Show in chat** (back in the chat at that message), **Open**.
- [ ] A chat with no links: Chat info shows **Links 0**;
      the screen says "No links in this chat".

## Saved searches and history (Task 11)

- [ ] Search with nothing typed: the screen shows the hint (first time),
      later **Recent** and **Saved** sections.
- [ ] Search "goa", open a result, go back and clear the box → "goa" is
      under **Recent**. Search "GOA" and open a result → one entry, "GOA".
- [ ] Tap a Recent entry → it is typed into the box and searched.
- [ ] **Clear** empties Recent.
- [ ] In a chat's search: type a query, turn on **Media only**, tap the
      **star** → name it "Goa photos" → "Search saved".
- [ ] Clear the box and the filter → "Goa photos" is under **Saved**, with
      its query and "Media only" under the name.
- [ ] Tap it → both the query and the Media only chip come back.
- [ ] The all-chats search and another chat's search don't show it.
- [ ] Long-press it → **Delete saved search** → gone.
- [ ] Save another one, close the app fully (swipe it away), reopen →
      Recent and Saved are still there.
- [ ] Delete a chat that has a saved search → no error; its search is gone.
