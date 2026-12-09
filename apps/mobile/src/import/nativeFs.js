// The real file system behind importChat's `fs` interface, on expo-file-system.
// Tests use test/helpers/tempFs.mjs instead; importChat can't tell the two apart.
//
// Everything is a file:// URI string here, built with childUri (fileUri.js),
// which percent-encodes every name. Paths.join is NOT used for names: it
// leaves [ ] | unencoded, and Android's java.net.URI rejects them.
//
// URIs a listing returns are stored as-is: a message's media_path is the part
// of the file's URI after the chat folder, so a screen rebuilds the file's
// URI as `${chatDir}/${mediaPath}` (plain string concatenation; running it
// through an encoder again would encode the % signs a second time).

import { File, Directory, Paths } from 'expo-file-system';
import { unzip } from 'react-native-zip-archive';
import { childUri } from './fileUri.js';

async function listFiles(dirUri) {
  const out = [];
  function walk(dir, prefix) {
    if (!dir.exists) return;
    for (const item of dir.list()) {
      const rel = prefix ? `${prefix}/${item.name}` : item.name;
      if (item instanceof Directory) walk(item, rel);
      else out.push({ relPath: rel, uri: item.uri });
    }
  }
  walk(new Directory(dirUri), '');
  return out.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

export const nativeFs = {
  // <app documents>/chats: one folder per chat, named by its id.
  chatsRoot: () => childUri(Paths.document.uri, 'chats'),

  join: (dirUri, ...parts) => childUri(dirUri, ...parts),

  makeDir: async (uri) => {
    new Directory(uri).create({ intermediates: true, idempotent: true });
  },

  copy: async (fromUri, toUri) => {
    const target = new File(toUri);
    target.parentDirectory.create({ intermediates: true, idempotent: true });
    await new File(fromUri).copy(target, { overwrite: true });
  },

  readText: async (uri) => new File(uri).text(),

  // Only the first n bytes (to spot a zip), not the whole file.
  readHead: async (uri, n) => {
    const file = new File(uri);
    const length = Math.min(n, file.size ?? n);
    if (length <= 0) return new Uint8Array(0);
    const handle = file.open();
    try {
      return await handle.readBytes(length);
    } finally {
      handle.close();
    }
  },

  listFiles,

  // Deletes a folder (with everything in it) or a file; missing is fine.
  remove: async (uri) => {
    const dir = new Directory(uri);
    if (dir.exists) { dir.delete(); return; }
    const file = new File(uri);
    if (file.exists) file.delete();
  },
};

// react-native-zip-archive works with plain paths, not file:// URIs, and
// doesn't understand %20 and friends.
const toPath = (uri) => decodeURIComponent(uri.replace(/^file:\/\//, ''));

export async function nativeUnzip(zipUri, destDirUri) {
  await unzip(toPath(zipUri), toPath(destDirUri));
}

// Files a share hands us are copies in the app's cache (expo-share-intent
// copies them there). Once imported, they're only taking space.
export function removeCachedCopies(files) {
  const cache = Paths.cache.uri;
  for (const f of files ?? []) {
    try {
      if (f.uri?.startsWith(cache)) {
        const file = new File(f.uri);
        if (file.exists) file.delete();
      }
    } catch {
      // Not worth failing an import over.
    }
  }
}
