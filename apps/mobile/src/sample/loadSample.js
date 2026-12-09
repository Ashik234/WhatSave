// Turns the bundled sample chat into the same kind of file list a share
// gives us, so "Try a sample chat" goes through the real import pipeline.
//
// require() on an image/video/pdf doesn't load the file: Metro replaces it
// with an asset id. expo-asset turns that id into a real file on the phone
// (downloaded from Metro in development, unpacked from the app in release).
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { SAMPLE_CHAT_FILENAME, SAMPLE_CHAT_TEXT, SAMPLE_MEDIA_NAMES } from './sampleChatText.js';

// Must be literal require() calls: Metro finds assets by reading the code.
const MEDIA_MODULES = {
  'IMG-20241206-WA0001.jpg': require('../../assets/sample/IMG-20241206-WA0001.jpg'),
  'IMG-20241206-WA0002.jpg': require('../../assets/sample/IMG-20241206-WA0002.jpg'),
  'VID-20241207-WA0003.mp4': require('../../assets/sample/VID-20241207-WA0003.mp4'),
  'IMG-20241207-WA0004.jpg': require('../../assets/sample/IMG-20241207-WA0004.jpg'),
  'AUD-20241207-WA0005.m4a': require('../../assets/sample/AUD-20241207-WA0005.m4a'),
  'IMG-20241208-WA0006.jpg': require('../../assets/sample/IMG-20241208-WA0006.jpg'),
  'Goa itinerary.pdf': require('../../assets/sample/goa-itinerary.pdf'),
};

// Returns [{ uri, name, mimeType }] for setPendingImport.
export async function prepareSampleFiles() {
  // Our own copies in cache/sample: the import deletes the shared files from
  // the cache afterwards, and expo-asset's own cached files must survive that
  // (it remembers them and would hand out a deleted path next time).
  const dir = new Directory(Paths.cache, 'sample');
  dir.create({ intermediates: true, idempotent: true });

  const text = new File(dir, SAMPLE_CHAT_FILENAME);
  text.create({ overwrite: true });
  await text.write(SAMPLE_CHAT_TEXT);
  const files = [{ uri: text.uri, name: SAMPLE_CHAT_FILENAME, mimeType: 'text/plain' }];

  for (const name of SAMPLE_MEDIA_NAMES) {
    const [asset] = await Asset.loadAsync(MEDIA_MODULES[name]);
    const copy = new File(dir, name);
    await new File(asset.localUri).copy(copy, { overwrite: true });
    files.push({ uri: copy.uri, name });
  }
  return files;
}
