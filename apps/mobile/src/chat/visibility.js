// Which messages are on screen right now, for the media that should only be
// "live" while visible (video players).
//
// FlatList reports visible rows through onViewableItemsChanged. Putting that
// in React state would re-render the whole list on every scroll. Instead it
// goes into a tiny store, and only the components that ask about their own
// message (useIsVisible) re-render when their answer changes.
// useSyncExternalStore is React's hook for reading such an outside store.
import { createContext, useContext, useSyncExternalStore } from 'react';

export function createVisibilityStore() {
  let visible = new Set();
  const listeners = new Set();
  return {
    setVisible(ids) {
      visible = new Set(ids);
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isVisible: (id) => visible.has(id),
  };
}

export const VisibilityContext = createContext(null);

const noSubscribe = () => () => {};

// Without a store (e.g. used outside a chat list), everything counts as visible.
export function useIsVisible(id) {
  const store = useContext(VisibilityContext);
  return useSyncExternalStore(
    store ? store.subscribe : noSubscribe,
    () => (store ? store.isVisible(id) : true),
  );
}
