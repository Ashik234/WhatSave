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
    <div className="date-sheet-backdrop open" onClick={onClose}>
      <div className="date-sheet" onClick={(e) => e.stopPropagation()}>
        <h3>Go to Date</h3>
        <p>Select a date to jump to the closest matching day in chat.</p>
        <input 
          type="date" 
          className="date-sheet-input"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
        <div className="date-sheet-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleApply}>Jump</button>
        </div>
      </div>
    </div>
  );
}
