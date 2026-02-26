import { ArrowLeft, Calendar, X, Image } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function FilterDrawer({ open, onClose, dateRange, onDateRangeChange, onClearFilter, messages, mediaOnly, onMediaOnlyChange }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minDate, setMinDate] = useState('');
  const [maxDate, setMaxDate] = useState('');
  const [showMediaOnly, setShowMediaOnly] = useState(false);

  useEffect(() => {
    // Calculate min and max dates from messages
    if (messages.length > 0) {
      const dates = messages
        .filter(m => m.type === 'msg' && m.timestamp)
        .map(m => new Date(m.timestamp));
      
      if (dates.length > 0) {
        const min = new Date(Math.min(...dates));
        const max = new Date(Math.max(...dates));
        setMinDate(min.toISOString().split('T')[0]);
        setMaxDate(max.toISOString().split('T')[0]);
      }
    }
  }, [messages]);

  useEffect(() => {
    if (dateRange.start) {
      setStartDate(new Date(dateRange.start).toISOString().split('T')[0]);
    } else {
      setStartDate('');
    }
    if (dateRange.end) {
      setEndDate(new Date(dateRange.end).toISOString().split('T')[0]);
    } else {
      setEndDate('');
    }
  }, [dateRange]);

  useEffect(() => {
    setShowMediaOnly(mediaOnly);
  }, [mediaOnly]);

  const handleApply = () => {
    const start = startDate ? new Date(startDate).setHours(0, 0, 0, 0) : null;
    const end = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : null;
    
    if (start && end && start > end) {
      alert('Start date must be before end date');
      return;
    }
    
    onDateRangeChange(start, end);
    onMediaOnlyChange(showMediaOnly);
    onClose();
  };

  const handleClear = () => {
    setStartDate('');
    setEndDate('');
    setShowMediaOnly(false);
    onClearFilter();
  };

  const hasFilter = dateRange.start || dateRange.end || mediaOnly;
  const mediaCount = messages.filter(m => m.type === 'msg' && m.hasMedia).length;

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>Filter Messages</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Date Range</h4>
          </div>
          
          <p className="text-gray-400 text-sm mb-4">
            Filter messages between specific dates
          </p>

          {/* Start Date */}
          <div className="mb-4">
            <label className="block text-gray-400 text-sm mb-2">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={minDate}
              max={maxDate}
              className="w-full h-[42px] rounded-xl border border-gray-700 bg-bg-input text-gray-200 px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          {/* End Date */}
          <div className="mb-6">
            <label className="block text-gray-400 text-sm mb-2">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={minDate}
              max={maxDate}
              className="w-full h-[42px] rounded-xl border border-gray-700 bg-bg-input text-gray-200 px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          {/* Media Filter */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Image size={20} className="text-primary" />
              <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Media Filter</h4>
            </div>
            
            <div 
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                showMediaOnly 
                  ? 'bg-primary/10 border-primary' 
                  : 'bg-bg-input border-gray-700 hover:border-primary/50'
              }`}
              onClick={() => setShowMediaOnly(!showMediaOnly)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    showMediaOnly ? 'bg-primary border-primary' : 'border-gray-500'
                  }`}>
                    {showMediaOnly && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <div className="text-gray-200 font-medium">Show only media messages</div>
                    <div className="text-xs text-gray-400 mt-0.5">{mediaCount} messages with media</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Active Filter Display */}
          {hasFilter && (
            <div className="mb-6 p-4 bg-primary/10 border border-primary/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-primary text-sm font-semibold">Active Filters</span>
                <button
                  onClick={handleClear}
                  className="text-primary hover:text-primary/80 transition-colors"
                  title="Clear all filters"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="text-gray-300 text-sm space-y-1">
                {dateRange.start && (
                  <div>• From: {new Date(dateRange.start).toLocaleDateString()}</div>
                )}
                {dateRange.end && (
                  <div>• To: {new Date(dateRange.end).toLocaleDateString()}</div>
                )}
                {mediaOnly && (
                  <div>• Media messages only</div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleClear}
              className="flex-1 py-3 px-4 bg-transparent border border-gray-700 text-gray-300 rounded-xl hover:bg-white/5 transition-colors"
            >
              Clear All
            </button>
            <button
              onClick={handleApply}
              className="flex-1 py-3 px-4 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-medium"
            >
              Apply Filters
            </button>
          </div>

          {/* Info */}
          <div className="mt-6 p-4 bg-bg-input rounded-lg border border-gray-700">
            <div className="text-gray-400 text-xs mb-2 uppercase tracking-wide">Info</div>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Combine date range and media filters</li>
              <li>• Media includes images, videos, documents, etc.</li>
              <li>• "[Media omitted]" messages are counted as media</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
