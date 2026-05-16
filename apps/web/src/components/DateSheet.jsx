import { useState } from 'react';
import { parseExportDateLabel } from '../utils/helpers';

export default function DateSheet({ open, onClose, messages, showToast }) {
  const [selectedDate, setSelectedDate] = useState('');

  const handleApply = () => {
    if (!selectedDate) {
      showToast('Select a date');
      return;
    }

    const targetDate = new Date(`${selectedDate}T00:00:00`);
    if (isNaN(targetDate.getTime())) {
      showToast('Invalid date format');
      return;
    }

    targetDate.setHours(0, 0, 0, 0);
    const targetMs = targetDate.getTime();
    
    let bestIndex = -1;
    let bestMs = -Infinity;

    for (let i = 0; i < messages.length; i++) {
      const entry = messages[i];
      if (entry.type !== 'date') continue;

      const parsed = parseExportDateLabel(entry.content);
      if (!parsed) continue;

      const ms = parsed.getTime();
      if (ms === targetMs) {
        bestIndex = i;
        break;
      }
      if (ms <= targetMs && ms > bestMs) {
        bestMs = ms;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) {
      showToast('No valid date markers found in chat');
      onClose();
      return;
    }

    const el = document.getElementById(`msg-${messages[bestIndex].id}`);
    if (el) {
      el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      showToast(`Jumped to ${messages[bestIndex].content}`);
    }

    onClose();
  };

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 z-[1400] bg-black/45 flex items-center justify-center p-5"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-[420px] bg-bg-sidebar border border-gray-700 rounded-2xl shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-1.5 text-gray-200">Go to Date</h3>
        <p className="text-gray-400 text-sm mb-3">Select a date to jump to the closest matching day in chat.</p>
        <input 
          type="date" 
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-full h-[42px] rounded-xl border border-gray-700 bg-bg-input text-gray-200 px-2.5 py-2 mb-3.5 text-base outline-none focus:border-primary"
        />
        <div className="flex gap-2.5 justify-end">
          <button 
            className="btn-secondary !w-auto !mt-0 !min-w-[96px] !py-2.5 !px-4"
            onClick={onClose}
          >
            Cancel
          </button>
          <button 
            className="btn-primary !w-auto !mt-0 !min-w-[96px] !py-2.5 !px-4"
            onClick={handleApply}
          >
            Jump
          </button>
        </div>
      </div>
    </div>
  );
}
