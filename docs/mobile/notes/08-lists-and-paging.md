# 08 — Long lists: virtualization and paging

Code: `apps/mobile/app/chat/[id]/index.js`, `src/chat/useMessagePages.js`,
`src/components/MessageBubble.js`.

## On the web

The web viewer has the whole chat in memory (one array), and its list renders
the messages into the DOM. A browser on a PC copes with a few thousand DOM
nodes.

## On the phone: two layers of "don't do everything"

### 1. Virtualization (FlatList)

`FlatList` draws only the rows near the screen, about `windowSize` screens'
worth (11 here: the visible one, plus 5 above and 5 below). Rows that scroll
far away are unmounted. The list never holds more than a few dozen views, no
matter how long the chat is.

That has consequences:

- A row's height isn't known until it's drawn, so **`scrollToIndex` can fail**
  for a far-away row. `onScrollToIndexFailed` jumps to an estimate
  (`averageItemLength * index`), then tries again once rows there have been
  drawn.
- **Rows re-render a lot**, so they're `memo()` components fed plain props.
  `renderItem` is a `useCallback`, and the bubble shape objects come from
  `useMemo`. A new object every render would defeat `memo`.

### 2. Paging from SQLite

Virtualization limits views. Paging also limits **data**: `useMessagePages`
keeps only the pages read so far.

```
open chat           getLatestPage(200)           seq 1199…1000
scroll up           getOlderPage(1000, 200)      seq  999… 800   appended
open at a hit       getWindowAround(600, 100)    seq  700… 500
  then scroll down  getNewerPage(700, 200)       seq  900… 701   prepended
```

Each is an index range read on `messages(chat_id, seq)` (note 03), so a page
costs the same in a 200-message chat and a 20,000-message one.

## Inverted lists

`<FlatList inverted>` flips the list. Item 0 is drawn at the **bottom**, and
the list starts scrolled to the bottom. With items **newest first**:

- the chat opens at the newest message with no scrolling or measuring;
- the list's **end** is the visual **top**, so `onEndReached` = "load older";
- the list's **start** is the visual bottom, so `onStartReached` = "load newer"
  (only needed after opening at a search hit).

Neighbours flip too: in `renderItem`, `items[index + 1]` is the **older**
message (the one drawn above), and `items[index - 1]` the newer one. That's
how the screen hides repeated sender names and finds a day's first message for
its date pill.

## Keeping the view still while adding rows

Appending older rows at the end doesn't move what's on screen. Prepending
newer rows at index 0 would push everything by their height. That's a jump.
`maintainVisibleContentPosition={{ minIndexForVisible: 0 }}` tells the list to
keep the first visible row where it is. It's only switched on when the chat was
opened at a message, because that's the only case where rows get prepended.

## Callbacks that read refs

`loadOlder` and `loadNewer` read the current items and flags from `useRef`s
instead of from state. That keeps the functions themselves stable (FlatList
holds on to them), while they still see the latest data. A `busy` ref stops a
second page request from starting while one is in flight. `onEndReached` can
fire several times in a row.
