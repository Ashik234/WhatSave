// Small pure helpers for media messages. No react-native imports (tested in Node).

const MEDIA_NAME = /\.(jpg|jpeg|png|gif|webp|bmp|tiff|tif|heic|heif|mp4|mov|avi|mkv|webm|m4v|3gp|mp3|m4a|wav|aac|ogg|opus|flac|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf|odt|ods|odp|zip|rar|7z|tar|gz|vcf|vcard|ics|csv|json|xml)$/i;

// A media message's text is "IMG-1.jpg (file attached)" plus an optional
// caption on the following lines (or, in some exports, just "IMG-1.jpg").
// Same rules as the core parser uses to find the attachment.
export function splitMediaContent(content) {
  const text = String(content ?? '');
  const newline = text.indexOf('\n');
  const first = newline === -1 ? text : text.slice(0, newline);
  const rest = newline === -1 ? '' : text.slice(newline + 1);

  const attached = first.match(/^(.+?)\s*\(file attached\)$/i);
  if (attached) return { fileName: attached[1].trim(), caption: rest };
  const bare = first.trim();
  if (MEDIA_NAME.test(bare) && !bare.includes(' ')) return { fileName: bare, caption: rest };
  return { fileName: null, caption: text };
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

// Seconds -> "m:ss".
export function formatDuration(seconds) {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
