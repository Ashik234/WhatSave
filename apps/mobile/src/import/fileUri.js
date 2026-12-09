// Building file:// URIs that survive any file name. Pure, tested in Node.
//
// On Android, expo-file-system hands every URI to java.net.URI, which rejects
// raw "[", "]", "|" and a bare "%", and reads "#" / "?" as the start of a
// fragment / query (silently pointing at another file). WhatsApp names
// exports after contacts and groups ("John [Work]", "Mom | Home", "100% Gang",
// "Team #1"), so names must be percent-encoded, one path segment at a time.
//
// encodeURIComponent keeps exactly the characters Android's own
// Uri.fromFile keeps (letters, digits, - _ . ! ~ * ' ( )), so these URIs match
// the ones a directory listing returns.

const encodeSegments = (path) => path.split('/').map(encodeURIComponent).join('/');

// A RAW path from a share ("/data/…/WhatsApp Chat with John [Work].zip" or
// "file://" + that raw path, which is what expo-share-intent gives) -> a
// properly encoded file:// URI. content:// URIs are passed through untouched.
export function toFileUri(rawPathOrUri) {
  const s = String(rawPathOrUri);
  if (/^content:\/\//i.test(s)) return s;
  return `file://${encodeSegments(s.replace(/^file:\/\//i, ''))}`;
}

// A child of an already-encoded directory URI. Each part is a raw name, or a
// raw relative path with "/" (e.g. "media/IMG 1.jpg" from a zip listing).
export function childUri(dirUri, ...parts) {
  const names = parts.flatMap((p) => String(p).split('/')).filter((p) => p !== '');
  return [String(dirUri).replace(/\/+$/, ''), ...names.map(encodeURIComponent)].join('/');
}
