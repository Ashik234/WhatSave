// Only one voice note plays at a time: starting one pauses the previous.
// A module-level variable is enough, there's only ever one "current" player.
let current = null;

export function claimAudio(player) {
  if (current && current !== player) {
    try { current.pause(); } catch { /* already released */ }
  }
  current = player;
}

export function releaseAudio(player) {
  if (current === player) current = null;
}
