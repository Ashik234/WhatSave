// Expo Router calls redirectSystemPath for every URL the OS opens the app
// with, before matching it to a screen. A share can arrive as a deep link like
//   whatsave://dataUrl=whatsaveShareKey
// (that's how the iOS share extension wakes the app). That isn't a screen, so
// it's sent to "/", and the ShareIntentWatcher in app/_layout.js picks the
// shared files up from expo-share-intent. Any other URL passes through.
//
// Follows expo-share-intent's example/expo-router.
import { getShareExtensionKey } from 'expo-share-intent';

export function redirectSystemPath({ path }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/';
    return path;
  } catch {
    return '/';
  }
}
