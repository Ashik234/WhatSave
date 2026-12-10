# 13 — Long-press and bookmarks

Code: `apps/mobile/src/components/ActionSheet.js`,
`apps/mobile/src/components/MessageBubble.js` (`bookmarked`, `onLongPress`),
`apps/mobile/app/chat/[id]/index.js` (sheet, toggle, copy),
`apps/mobile/app/chat/[id]/bookmarks.js`, `apps/mobile/app/chat/[id]/info.js` (hub row),
`apps/mobile/src/db/bookmarks.js`, migration v3 in `src/db/schema.js`.
Tests: `apps/mobile/test/bookmarks.test.mjs`, `migrations.test.mjs`.

## Hover vs long-press

On the web, message actions appear when the mouse **hovers** over a bubble
(a bookmark icon, a checkbox for bulk select). A phone has no hover. The
native equivalent is a **long-press** that opens a menu, the way WhatsApp
does it:

- `MessageBubble` wraps the bubble in a `Pressable` with `onLongPress`.
  Taps on links, images and the voice-note button still reach those
  controls, because the innermost touchable takes the touch.
- A light **haptic** tick (`expo-haptics`) confirms the long-press was
  recognised, since nothing else moves under your finger.
- React Native has no built-in menu on Android, so `ActionSheet` is our own:
  a transparent `<Modal>` with a dimmed backdrop and a card of rows. Backdrop
  tap and the back button close it. The bookmarks list, media and links
  screens reuse it.

**Copy text** uses `expo-clipboard` (`Clipboard.setStringAsync`). Android 13
and newer show their own "Copied" confirmation, so the app only shows a
toast on older versions.

## Why a table, and why `(chat_id, seq)`

The web stores bookmarks as one `localStorage` array of message ids, shared
by every chat. Ids repeat across chats, so a bookmark made in one chat also
lights up a message in another chat (the "bookmark appears elsewhere" bug).

Here a bookmark is a row:

```sql
CREATE TABLE bookmarks (
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (chat_id, seq)
);
```

- **`chat_id`** makes it belong to one chat, which kills the cross-chat bug.
  A test bookmarks seq 1 in chat A and checks chat B's seq 1 stays clean.
- **`seq`, not `messages.id`:** `seq` is the message's position in the
  export (0, 1, 2…). If a chat is ever re-parsed (a future parser fix), its
  rows are rebuilt and every `id` changes, but the same message keeps the
  same `seq`. Bookmarks survive.
- **`PRIMARY KEY (chat_id, seq)`** makes "one bookmark per message" a rule of
  the table and doubles as the index for "this chat's bookmarks".
- **`ON DELETE CASCADE`**: deleting the chat deletes its bookmarks. Nothing
  is left over, which `localStorage` couldn't promise.

`toggleBookmark` tries a `DELETE` first; if a row went away the message
*was* bookmarked and we're done, otherwise it `INSERT`s. That avoids a
separate "is it bookmarked?" query.

## Keeping `memo()` effective

`MessageBubble` is wrapped in `memo()`: React skips re-rendering it when its
props are the same as last time (compared one by one with `===`). With
hundreds of bubbles on screen, that's what keeps scrolling smooth. Two
things would break it:

1. **Passing the whole Set** (`bookmarks={bookmarks}`). Every toggle makes a
   new Set, so *every* bubble would see a changed prop. Instead each bubble
   gets `bookmarked={bookmarks.has(item.seq)}`, a boolean that only changes
   for the toggled message.
2. **A new callback each render** (`onLongPress={() => …}`). A fresh
   function is never `===` the old one. The screen creates `onLongPress`
   once with `useCallback(…, [])`; it receives the message as an argument,
   so it needs no per-item closure.

The toggle builds a **new** Set (`new Set(prev)`, then add/delete) instead
of changing the old one, so React notices the state change.

To watch it happen: set `DEBUG_RENDERS = true` in `MessageBubble.js`, reload,
and toggle a bookmark. The Metro terminal should print one
`bubble render seq N` line, for that message only.

## Getting back to the chat

The list is opened from Chat info, which is a modal over the chat, so the
stack is: chats → chat → info → bookmarks. Tapping a bookmark calls
`router.dismissTo('/chat/[id]', { seq, jump })`: it pops screens until it
reaches the chat that's already there and gives it new params, instead of
pushing a second copy of the chat on top. The chat then opens at that
message the same way a search hit or a jump to date does (note 12).
