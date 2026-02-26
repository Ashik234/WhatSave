import { ArrowLeft, ChevronUp, ChevronDown } from 'lucide-react';

export default function SearchToolbar({ query, onQueryChange, onClose, onNav, resultCount, currentIndex }) {
  return (
    <div className="h-[60px] bg-bg-header border-b border-gray-700 flex items-center px-4 gap-4 z-[19] animate-[slideDown_0.2s_ease]">
      <div className="flex-1 bg-bg-input h-10 rounded-lg flex items-center px-3 gap-2.5">
        <button 
          onClick={onClose}
          className="bg-transparent border-none text-gray-400 cursor-pointer text-xl"
        >
          <ArrowLeft size={20} />
        </button>
        <input 
          type="text" 
          placeholder="Search messages..." 
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          autoFocus
          className="bg-transparent border-none flex-1 text-gray-200 text-sm outline-none"
        />
      </div>
      <div className="flex gap-1 items-center text-gray-400 text-sm whitespace-nowrap">
        <span>{resultCount > 0 ? `${currentIndex + 1}/${resultCount}` : resultCount === 0 && query ? 'No matches' : ''}</span>
        <button 
          onClick={() => onNav('up')}
          className="bg-transparent border-none text-gray-200 cursor-pointer text-xl p-1 rounded-full hover:bg-white/5"
        >
          <ChevronUp size={20} />
        </button>
        <button 
          onClick={() => onNav('down')}
          className="bg-transparent border-none text-gray-200 cursor-pointer text-xl p-1 rounded-full hover:bg-white/5"
        >
          <ChevronDown size={20} />
        </button>
      </div>
    </div>
  );
}
