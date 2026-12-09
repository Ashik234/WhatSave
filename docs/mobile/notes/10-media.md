# 10 — Media: files on disk and native players

Code: `apps/mobile/src/components/media/` (`ImageAttachment`, `ImageViewer`,
`VideoAttachment`, `VoiceNote`, `FileAttachment`, `audioFocus`),
`src/components/MessageBubble.js`, `src/chat/visibility.js`,
`src/chat/mediaContent.js`.

## On the web

The zip is unpacked into memory. Each file becomes a `Blob`, and
`URL.createObjectURL(blob)` gives a `blob:` URL. Then plain HTML does the rest:

```html
<img src="blob:…">   <video src="blob:…" controls>   <audio src="blob:…" controls>
```

The browser decodes, buffers and draws. It also drops off-screen media when it
needs memory.

## On the phone

The files are real files in the chat's folder (note 05). Each media type has
its own native component:

| type | component | library |
|---|---|---|
| image | `<Image source={{ uri }}>` | `expo-image` |
| video | `<VideoView player={…} nativeControls>` | `expo-video` |
| audio | `useAudioPlayer(uri)` + our own buttons | `expo-audio` |
| other | open in another app | `expo-sharing` |

A message stores `media_path` relative to its chat folder. The chat screen
builds the URI with plain concatenation, `${chatDir}/${mediaPath}`. The path
is already URI-encoded (`%20` for spaces), so `Paths.join` would encode it a
second time.

### Players are native objects: create few, release them

There's no `<video src>` that the browser manages for you. `useVideoPlayer`
and `useAudioPlayer` create **native players** that hold decoders and buffers
outside JavaScript memory. The hooks release them when the component
unmounts. Because FlatList unmounts far-away rows (note 08), most players are
freed by scrolling away.

Video is the heavy one, so `VideoAttachment` goes further:

1. Never seen on screen → just a placeholder, no player.
2. Seen → create the player. `VideoView` shows its first frame and native
   controls (play, seek, fullscreen).
3. Scrolled off screen → `player.pause()`.
4. Row unmounted → released.

"Is it on screen?" comes from FlatList's `onViewableItemsChanged`. That's
stored in a tiny external store, and each video reads only its own answer
through `useSyncExternalStore` (`useIsVisible(id)`). Putting the visible set in
React state would re-render every bubble on every scroll.

`surfaceType="textureView"` makes the Android video surface move with the
list. The default `SurfaceView` is faster, but it's drawn in a separate layer
and can lag behind while scrolling.

### One voice note at a time

On the web, every `<audio>` element plays on its own. Here `audioFocus.js`
keeps a module-level "current player". Pressing play on one voice note pauses
the previous. A voice note that finished starts again from 0.

`.opus` (WhatsApp voice notes) plays natively on Android, with no conversion.

### Images

`expo-image` caches decoded images and supports `recyclingKey`. FlatList
reuses row views, and without the key a recycled row can briefly show the
previous photo. Full screen is a React Native `<Modal>`. `onRequestClose` is
Android's back button.

### Other files

A PDF or document isn't rendered in the app. `Sharing.shareAsync(uri, { mimeType })`
opens Android's chooser, so the phone's PDF viewer or office app can open it.
That's the native equivalent of a download link.

## Text around media

A media message's text is `IMG-1.jpg (file attached)` plus an optional caption
on the next lines. `splitMediaContent` separates them. The attachment line is
replaced by the media, and the caption is shown under it. If the file wasn't in
the export ("Without media"), the bubble shows `📎 IMG-1.jpg` instead.
