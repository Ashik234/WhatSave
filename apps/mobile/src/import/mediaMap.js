// Builds the `mediaFiles` map the core parser expects:
//   { 'IMG-1.jpg': { url, type: 'image', filename: 'IMG-1.jpg' } }
// On the web, `url` is a blob: URL made from the zip. Here it is the file's
// URI on the phone, inside the chat's own folder.
//
// The extension lists are the same as in @whatsave/core's parser (parseChat).

const IMAGE = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.tif', '.heic', '.heif'];
const VIDEO = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.3gp'];
const AUDIO = ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.opus', '.flac'];

export function mediaTypeOf(name) {
  const dot = String(name).lastIndexOf('.');
  const ext = dot === -1 ? '' : String(name).slice(dot).toLowerCase();
  if (IMAGE.includes(ext)) return 'image';
  if (VIDEO.includes(ext)) return 'video';
  if (AUDIO.includes(ext)) return 'audio';
  return 'file';
}

// Messages name attachments by file name only ("IMG-1.jpg (file attached)"),
// so the map is keyed by basename even when the file sits in a subfolder.
export function buildMediaFiles(entries) {
  const map = {};
  for (const { relPath, uri } of entries) {
    const filename = relPath.split('/').pop();
    map[filename] = { url: uri, type: mediaTypeOf(filename), filename };
  }
  return map;
}
