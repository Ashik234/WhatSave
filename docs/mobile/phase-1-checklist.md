# WhatSave mobile — Phase 1 device checklist

Run on the phone with the **development build** installed and
`npm run mobile:tunnel` running (or the emulator with `npm run mobile`).
Tick each line; anything that fails goes back to the task that owns it.

## Setup

- [ ] Fresh install (or Settings → Apps → WhatSave → Clear storage): the home
      screen shows the empty state and "No export handy? Try a sample chat".
- [ ] Airplane mode **on** for everything below the import section: the app
      needs no network (only Metro needs it in development).

## Import (Tasks 7, 9, 10)

- [ ] WhatsApp → chat → ⋮ → More → Export chat → **Without media** → WhatSave:
      progress, then the chat opens.
- [ ] Same with **Include media**: photos, videos and voice notes are linked
      (Chat info → Media files > 0).
- [ ] Import with the **Import** button (file picker), picking a `.zip`.
- [ ] Import with the picker, picking a `.txt` plus some photos together.
- [ ] Share a random photo → "This file doesn't look like a WhatsApp chat
      export." → Close; no new chat in the list.
- [ ] Start importing a large media export, swipe the app away mid-import,
      reopen: no half chat in the list; "On disk" count unchanged (dev footer).
- [ ] Share the **same** export twice → two separate chats (expected for now).
- [ ] Settings → **Add sample chat** → "Goa Trip" with 4 photos, a video, a
      voice note and a PDF.

## Chats list (Task 10)

- [ ] Newest activity first; avatar, name, last message, date, count.
- [ ] Long-press → Delete → row gone, "On disk" count down by one.

## Chat view (Tasks 11, 12)

- [ ] The largest chat opens instantly at the newest message.
- [ ] Scrolling up loads older messages with no jumps.
- [ ] `*bold*` is bold; links open the browser.
- [ ] Date pills read Today / Yesterday / "6 December 2024".
- [ ] Group chat: sender names in colour, once per run of messages.
- [ ] Photos show; tap → full screen; back closes it.
- [ ] A video plays with controls; scrolling it off screen pauses it.
- [ ] A voice note (`.opus`) plays and pauses; starting a second stops the first.
- [ ] A PDF opens in another app.
- [ ] A chat with many photos scrolls smoothly.
- [ ] Android back returns to the list.

## Chat info (Task 13)

- [ ] Counts, first/last date, date format and imported date look right.
- [ ] "Who are you?" → pick yourself → back: your messages are on the right.
- [ ] "None of these" puts everything back on the left.
- [ ] Delete chat → confirm → back on the list, chat gone.

## Search (Task 14)

- [ ] From the list: "ell" finds "hello" across chats, with chat names.
- [ ] Inside a chat: a 2-letter word is found; 1 letter shows the hint.
- [ ] Tapping a result opens the chat at that message, tinted, match highlighted;
      scrolling works in both directions from there.
- [ ] Queries with `"`, `*`, `(`, `NOT` don't crash.

## Settings (Task 15)

- [ ] Theme / Colors / Bubbles / Text size change the preview and open chats at once.
- [ ] Kill and reopen the app: settings are kept.
- [ ] Theme "System" follows the phone's dark-mode switch.

## Checks on the PC

- [ ] `npm test` — core and mobile tests pass.
- [ ] `npm run build` — the web app builds.
- [ ] `cd apps/mobile && npx expo-doctor` — all checks pass.
