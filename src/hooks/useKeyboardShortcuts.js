import { useEffect, useRef } from 'react';

const isTypingTarget = (target) => {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
};

const matchesBinding = (event, binding) => {
  if (binding.key.toLowerCase() !== event.key.toLowerCase()) return false;
  if (!!binding.ctrl !== (event.ctrlKey || event.metaKey)) return false;
  if (!!binding.shift !== event.shiftKey) return false;
  if (!!binding.alt !== event.altKey) return false;
  return true;
};

export function useKeyboardShortcuts(bindings, { enabled = true } = {}) {
  const bindingsRef = useRef(bindings);
  bindingsRef.current = bindings;

  useEffect(() => {
    if (!enabled) return;

    const lastKeyRef = { key: '', time: 0 };

    const onKeyDown = (event) => {
      const list = bindingsRef.current || [];
      const typing = isTypingTarget(event.target);

      for (const binding of list) {
        if (!binding) continue;
        if (typing && !binding.allowInInput) continue;

        if (binding.sequence) {
          const [first, second] = binding.sequence;
          if (event.key === second && lastKeyRef.key === first && Date.now() - lastKeyRef.time < 800) {
            event.preventDefault();
            binding.handler(event);
            lastKeyRef.key = '';
            return;
          }
          continue;
        }

        if (matchesBinding(event, binding)) {
          event.preventDefault();
          binding.handler(event);
          lastKeyRef.key = '';
          return;
        }
      }

      lastKeyRef.key = event.key;
      lastKeyRef.time = Date.now();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}

export const SHORTCUT_LIST = [
  { keys: ['/', 'Ctrl+K'], description: 'Open search' },
  { keys: ['Esc'], description: 'Close search / drawer / exit selection mode' },
  { keys: ['Ctrl+B'], description: 'Toggle sidebar' },
  { keys: ['j'], description: 'Next search result' },
  { keys: ['k'], description: 'Previous search result' },
  { keys: ['g g'], description: 'Scroll to top' },
  { keys: ['Shift+G'], description: 'Scroll to bottom' },
  { keys: ['s'], description: 'Toggle selection mode' },
  { keys: ['t'], description: 'Toggle dark/light mode' },
  { keys: ['?'], description: 'Show this shortcuts help' },
];
