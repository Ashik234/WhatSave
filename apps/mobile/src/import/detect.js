// Small decisions about what the user shared. Pure functions, no file access.

const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // "PK\3\4", the start of every zip

// Android share sheets often give a file without its real extension (or with
// none at all), so the first bytes are checked too.
export function isZip(name, headBytes) {
  if (/\.zip$/i.test(String(name ?? ''))) return true;
  if (!headBytes || headBytes.length < ZIP_MAGIC.length) return false;
  return ZIP_MAGIC.every((b, i) => headBytes[i] === b);
}

const basename = (p) => p.split('/').pop();

// Zips made on a Mac carry a __MACOSX/ folder of "._name" shadow files, and
// other tools leave dot-files. None of those is ever the chat.
function isJunk(relPath) {
  return relPath.startsWith('__MACOSX/') || relPath.split('/').some((part) => part.startsWith('.'));
}

export const isJunkPath = isJunk;

// Which .txt is the chat? iPhone exports call it _chat.txt, Android exports
// "WhatsApp Chat with <name>.txt". A shared document (DOC-notes.txt) can sit
// beside it, so those names win over any other .txt.
export function pickChatTxt(relativePaths) {
  const txts = relativePaths
    .filter((p) => /\.txt$/i.test(p) && !isJunk(p))
    .sort();
  if (txts.length === 0) return null;
  return (
    txts.find((p) => basename(p).toLowerCase() === '_chat.txt') ??
    txts.find((p) => /whatsapp chat/i.test(basename(p))) ??
    txts[0]
  );
}

// The core parser turns a file name into the chat's title ("WhatsApp Chat
// with Mom.txt" -> "Mom"). Inside a zip the text is often just _chat.txt, but
// the zip itself was named "WhatsApp Chat with Mom", so prefer that.
export function chatTitleSource(sourceNames, txtPath) {
  return sourceNames.find((n) => /whatsapp chat/i.test(String(n ?? ''))) ?? basename(txtPath);
}
