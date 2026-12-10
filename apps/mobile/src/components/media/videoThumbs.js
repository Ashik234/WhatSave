// Still frames for video tiles in the media gallery.
//
// expo-video can grab a frame from a video: player.generateThumbnailsAsync().
// That needs a player, and every player holds a native decoder. A grid can
// show dozens of videos, so:
//   - one thumbnail at a time (a queue), each from a short-lived player that
//     is released right after;
//   - small (maxWidth = the tile size), not full resolution;
//   - remembered per file, so scrolling back doesn't make it again.
// A video the phone can't decode gives null: the tile stays dark with a
// play icon. See docs/mobile/notes/15-grids-and-viewers.md.
import { createVideoPlayer } from 'expo-video';

const MAX_CACHED = 200;
const cache = new Map(); // uri -> Promise<VideoThumbnail | null>
let queue = Promise.resolve();

async function makeThumb(uri, size) {
  // createVideoPlayer, not useVideoPlayer: this player lives outside any
  // component, so nothing releases it for us. release() in finally does.
  const player = createVideoPlayer(uri);
  try {
    const [thumb] = await player.generateThumbnailsAsync(0, { maxWidth: size, maxHeight: size });
    return thumb ?? null;
  } finally {
    player.release();
  }
}

export function getVideoThumb(uri, size) {
  if (cache.has(uri)) return cache.get(uri);
  const result = queue.then(() => makeThumb(uri, size)).catch(() => null);
  queue = result.then(() => undefined); // the next one waits for this one
  cache.set(uri, result);
  // A Map keeps insertion order: drop the oldest when it grows too big.
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
  return result;
}
