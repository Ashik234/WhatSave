# WhatSave mobile — Phase 2 device checklist

Run on the phone with the **phase 2 development build** installed
(datetimepicker + expo-clipboard) and `npm run mobile:tunnel` running.
Tick each line; anything that fails goes back to the task that owns it.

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
