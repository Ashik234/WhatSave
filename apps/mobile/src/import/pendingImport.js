// Hands the shared files from the share watcher (in the root layout) to the
// import screen.
//
// Why not route params? Expo Router params end up in a URL, so they can only
// be strings. A list of file objects would have to be JSON-encoded into the
// URL, and would be replayed if the route were ever restored. A module-level
// slot is simpler: one import at a time, taken once.

let pending = null;

export function setPendingImport(files) {
  pending = files;
}

// Returns the files and empties the slot, so a re-render or a second visit
// to /import can't start the same import twice.
export function takePendingImport() {
  const files = pending;
  pending = null;
  return files;
}
