import { ArrowLeft, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SearchToolbar({ query, onQueryChange, onClose, onNav, resultCount, currentIndex }) {
  return (
    <div className="h-[60px] bg-bg-header border-b border-gray-700 flex items-center px-4 gap-4 z-[19] animate-[slideDown_0.2s_ease]">
      <div className="flex-1 bg-bg-input h-10 rounded-lg flex items-center px-3 gap-2.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-200 h-8 w-8"
        >
          <ArrowLeft size={20} />
        </Button>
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
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNav('up')}
          className="text-gray-200 hover:bg-white/5 h-8 w-8"
        >
          <ChevronUp size={20} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNav('down')}
          className="text-gray-200 hover:bg-white/5 h-8 w-8"
        >
          <ChevronDown size={20} />
        </Button>
      </div>
    </div>
  );
}
