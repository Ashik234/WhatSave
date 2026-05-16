import { X } from 'lucide-react';
import { SHORTCUT_LIST } from '@/hooks/useKeyboardShortcuts';

export default function ShortcutsHelpModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[1000] flex items-center justify-center p-4 animate-[fadeIn_0.15s_ease]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div
        className="bg-bg-sidebar border border-gray-700 rounded-lg shadow-2xl max-w-md w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 sticky top-0 bg-bg-sidebar">
          <h2 className="text-gray-200 font-medium">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 p-1 rounded"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <ul className="p-4 space-y-2">
          {SHORTCUT_LIST.map((item) => (
            <li key={item.description} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-gray-300">{item.description}</span>
              <span className="flex gap-1 flex-shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 bg-bg-input border border-gray-700 rounded text-xs text-gray-200 font-mono"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <div className="px-4 pb-4 text-xs text-gray-500">
          Shortcuts disabled while typing in inputs.
        </div>
      </div>
    </div>
  );
}
