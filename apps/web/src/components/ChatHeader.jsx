import { useState } from 'react';
import { MoreVertical, Calendar, ArrowDown, CheckSquare } from 'lucide-react';
import { MenuIcon } from '@/components/ui/menu';
import { SearchIcon } from '@/components/ui/search';
import { Button } from '@/components/ui/button';
import DateSheet from './DateSheet';

export default function ChatHeader({ chatInfo, onMenuToggle, onSearchToggle, messages, showToast, profileImage, onSelectionToggle, selectionMode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);

  // Check if chat is loaded
  const hasChatLoaded = messages && messages.length > 0;

  const handleDateJump = () => {
    setMenuOpen(false);
    if (!hasChatLoaded) {
      showToast('Load a chat first');
      return;
    }
    setDateSheetOpen(true);
  };

  const jumpToBottom = () => {
    setMenuOpen(false);
    const viewport = document.querySelector('.messages-viewport');
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  };

  return (
    <>
      <header className="z-20 h-[60px] bg-bg-header backdrop-blur-md px-4 flex items-center justify-between border-b border-gray-700 relative">
        <Button 
          variant="ghost"
          size="icon"
          className="md:hidden bg-transparent border-none text-gray-200 hover:bg-white/5"
          onClick={onMenuToggle}
        >
          <MenuIcon size={24} />
        </Button>
        <div className="flex items-center gap-3 cursor-pointer overflow-hidden flex-1">
          <img src={profileImage} className="w-10 h-10 rounded-full object-cover border border-gray-700" alt="Profile" />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium whitespace-nowrap overflow-hidden text-ellipsis text-gray-200">{chatInfo.name}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{chatInfo.meta}</p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {hasChatLoaded && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={onSearchToggle}
                className="bg-transparent border-none text-gray-400 hover:text-gray-200 hover:bg-white/5 p-2 flex-shrink-0"
                title="Search"
              >
                <SearchIcon size={20} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onSelectionToggle}
                className={`border-none p-2 flex-shrink-0 ${
                  selectionMode 
                    ? 'bg-primary/20 text-primary hover:bg-primary/30' 
                    : 'bg-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`}
                title="Select messages"
              >
                <CheckSquare size={20} />
              </Button>
              <div className="relative inline-block flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="bg-transparent border-none text-gray-400 hover:text-gray-200 hover:bg-white/5 p-2"
                  title="More options"
                >
                  <MoreVertical size={20} />
                </Button>
                {menuOpen && (
                  <div className="absolute top-full right-0 w-[200px] bg-bg-sidebar shadow-2xl rounded-md py-2 z-[100] border border-gray-700 animate-[scaleIn_0.1s_ease-out]">
                    <Button 
                      variant="ghost"
                      className="w-full justify-start py-2.5 px-5 text-gray-200 text-sm flex items-center gap-3 hover:bg-bg-input"
                      onClick={handleDateJump}
                    >
                      <Calendar size={18} /> Go to Date
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start py-2.5 px-5 text-gray-200 text-sm flex items-center gap-3 hover:bg-bg-input"
                      onClick={jumpToBottom}
                    >
                      <ArrowDown size={18} /> Jump to Bottom
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      <DateSheet 
        open={dateSheetOpen}
        onClose={() => setDateSheetOpen(false)}
        messages={messages}
        showToast={showToast}
      />
    </>
  );
}
