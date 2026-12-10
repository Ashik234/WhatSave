// When should the chat screen scroll to its focus message (a search hit, a
// jump to date, "Show in chat")? Pure, so Node tests can walk through it
// render by render.
//
// The trap this guards against: when the route params change (a second jump
// to another day), the FIRST render with the new seq still holds the OLD
// window. The paging hook's reload is an effect, so `loading` only turns true
// on a later render, and `focusIndex` still points into the old items. If the
// screen scrolled then, it would mark the new target as done using the old
// index, and never scroll when the right window arrived.
//
// So the hook reports which request the loaded window belongs to (`loaded`:
// { seq, position }), and we only scroll when it matches the one asked for.
// `target` is `${seq}|${jump nonce}`: a new nonce for the same seq and
// position (same day picked again) needs no reload and scrolls at once.
export function shouldScrollToFocus({
  loading, loaded, focusSeq, focusPosition, focusIndex, target, lastTarget,
}) {
  if (loading || focusIndex == null || loaded == null) return false;
  if (loaded.seq !== focusSeq || loaded.position !== focusPosition) return false;
  return target !== lastTarget;
}
