# 15 — Grids and swipe viewers

Code: `apps/mobile/app/chat/[id]/media.js` (tabs, grid, docs),
`apps/mobile/src/components/media/MediaViewer.js` (swipe viewer),
`apps/mobile/src/components/media/videoThumbs.js` (video still frames),
`apps/mobile/src/db/media.js` (`listMedia`, `countMedia`).
Tests: `apps/mobile/test/media.test.mjs`.

## Web: render them all

`MediaGalleryDrawer` filters the whole message array for images and videos
and renders every one into a CSS grid. The browser handles it, but with
thousands of photos it decodes thousands of images, and the page gets
heavy.

## Mobile: a grid is still a virtualized list

`<FlatList numColumns={3}>` is the same virtualized list as the chat: it
only creates the rows near the screen and recycles the rest. With
`numColumns`, FlatList packs 3 items into each row and virtualizes rows.

- **Fixed cell size.** Each tile is `(screen width - gaps) / 3` square, so
  every row has the same height. That lets `getItemLayout` say where row N
  is without measuring the rows above it. With `numColumns`, the index
  passed to `getItemLayout` is the **row** index, not the item index.
- **`numColumns` can't change** on a mounted list, so the Docs tab (one
  column) uses a different `key`, and React builds a new list.
- **Paging from SQLite.** `listMedia` returns 60 rows at a time, newest
  first, and the next page starts below the last `seq` (keyset paging, no
  `OFFSET`). The query only takes rows with `media_path IS NOT NULL`:
  "[Media omitted]" has no file to show.

## Thumbnails, not full images (memory)

An anti-goal of the app is "opening a big chat crashes on memory". A
12-megapixel photo decoded at full size is around 48 MB of memory. A grid of
30 of those would crash a phone.

- **Photos:** `expo-image` decodes each image at the size of the view it's
  drawn in (a ~130 px tile), and caches the result. The full file is only
  decoded at full size in the viewer, one at a time.
- **Videos:** `expo-video` can grab a frame with
  `player.generateThumbnailsAsync(time, { maxWidth, maxHeight })`. It needs a
  player, and each player holds a hardware decoder, so `videoThumbs.js`
  makes one thumbnail at a time from a short-lived player
  (`createVideoPlayer`, then `release()`), at tile size, and remembers it.
  If a video can't be decoded, the tile stays dark with a play badge.

## The swipe viewer

`MediaViewer` is a full-screen `<Modal>` with a **horizontal** FlatList:

- `pagingEnabled`: every item is one screen wide, so a fling stops exactly
  on the next item. That's the whole "swipe between photos" feature.
- `getItemLayout` (width × index) + `initialScrollIndex`: opens at the
  tapped item immediately, without drawing the ones before it.
- `windowSize={3}`: only the current page and its neighbours exist.
- **Only the visible video has a player.** `onViewableItemsChanged` tracks
  the page on screen; other video pages show a play icon. Swiping away
  unmounts the player, which stops it and releases the decoder.

The top bar has **Share** (Android's share sheet via `expo-sharing`, the
same `shareFile` the file bubbles use) and **Show in chat**, which goes back
to the chat at that message with `router.dismissTo` (note 13).

## No "download"

The web offers downloads because the files are inside the browser's
storage. Here they're already files in the app's folder on the phone.
Share is how you send one to another app or save it elsewhere.
