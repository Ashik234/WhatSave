// Loads a chat's messages a page at a time from SQLite.
//
// `items` is NEWEST FIRST, the order an inverted FlatList wants: index 0 is
// drawn at the bottom, like a messaging app. So:
//   older messages (scrolling up)   -> appended to the END of items
//   newer messages (scrolling down) -> prepended to the START
//
// Normally the chat opens at the newest message (getLatestPage) and only
// older pages exist. Opened at a search hit (focusSeq), it starts from a
// window around that message, so both directions can load.
//
// focusPosition says where the screen should put that message: 'center'
// (search hits) or 'top' (jump to date: the date pill at the top). It is
// returned together with focusIndex, so both always belong to the same load.
// `loaded` ({ seq, position }) says which request the current items answer;
// the screen compares it with what it asked for before scrolling
// (src/chat/focusScroll.js).
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLatestPage, getNewerPage, getOlderPage, getWindowAround } from '../db/messages.js';

const WINDOW_HALF = 100;

export function useMessagePages({ db, chatId, focusSeq = null, focusPosition = 'center', pageSize = 200 }) {
  const [items, setItems] = useState([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [hasNewer, setHasNewer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [focusIndex, setFocusIndex] = useState(null);
  const [loaded, setLoaded] = useState(null); // { seq, position } of the window in items

  // The load functions read these refs instead of state, so they always see
  // the latest values without being re-created on every page (FlatList holds
  // on to the callbacks it was given).
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const busy = useRef(false); // one page request at a time
  const flags = useRef({ hasOlder, hasNewer });
  flags.current = { hasOlder, hasNewer };

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const rows = focusSeq != null
        ? await getWindowAround(db, chatId, focusSeq, WINDOW_HALF)
        : await getLatestPage(db, chatId, pageSize);
      // seq numbers start at 0 for every chat, so the oldest page ends at 0.
      const older = rows.length > 0 && rows[rows.length - 1].seq > 0;
      const newer = focusSeq != null && rows.length > 0
        && (await getNewerPage(db, chatId, rows[0].seq, 1)).length > 0;
      if (!alive) return;
      setItems(rows);
      setHasOlder(older);
      setHasNewer(newer);
      setFocusIndex(focusSeq != null ? Math.max(0, rows.findIndex((r) => r.seq === focusSeq)) : null);
      setLoaded({ seq: focusSeq, position: focusPosition });
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [db, chatId, focusSeq, focusPosition, pageSize]);

  const loadOlder = useCallback(async () => {
    const current = itemsRef.current;
    if (busy.current || !flags.current.hasOlder || current.length === 0) return;
    busy.current = true;
    try {
      const rows = await getOlderPage(db, chatId, current[current.length - 1].seq, pageSize);
      setItems((prev) => [...prev, ...rows]);
      setHasOlder(rows.length > 0 && rows[rows.length - 1].seq > 0);
    } finally {
      busy.current = false;
    }
  }, [db, chatId, pageSize]);

  const loadNewer = useCallback(async () => {
    const current = itemsRef.current;
    if (busy.current || !flags.current.hasNewer || current.length === 0) return;
    busy.current = true;
    try {
      const rows = await getNewerPage(db, chatId, current[0].seq, pageSize);
      setItems((prev) => [...rows, ...prev]);
      setHasNewer(rows.length === pageSize);
      // Everything shifted by rows.length; keep the focus pointing at the
      // same message for any later scrollToIndex.
      setFocusIndex((i) => (i == null ? i : i + rows.length));
    } finally {
      busy.current = false;
    }
  }, [db, chatId, pageSize]);

  return {
    items, loadOlder, loadNewer, hasOlder, hasNewer, loading, focusIndex, loaded,
    focusPosition: loaded?.position ?? focusPosition,
  };
}
