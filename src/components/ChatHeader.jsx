import { useState } from 'react';
import { Menu, Search, MoreVertical, Calendar, ArrowDown } from 'lucide-react';
import DateSheet from './DateSheet';

export default function ChatHeader({ chatInfo, onMenuToggle, onSearchToggle, messages, showToast, profileImage }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);

  const handleDateJump = () => {
    setMenuOpen(false);
    if (messages.length === 0) {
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
      <header className="h-[60px] bg-bg-header backdrop-blur-md px-4 flex items-center justify-between z-20 border-b border-gray-700">
        <button 
          className="md:hidden bg-transparent border-none text-gray-200 text-2xl mr-3 cursor-pointer"
          onClick={onMenuToggle}
        >
          <Menu size={24} />
        </button>
        <div className="flex items-center gap-3 cursor-pointer overflow-hidden flex-1">
          <img src={profileImage} className="w-10 h-10 rounded-full object-cover border border-gray-700" alt="Profile" />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium whitespace-nowrap overflow-hidden text-ellipsis text-gray-200">{chatInfo.name}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{chatInfo.meta}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={onSearchToggle}
            className="bg-transparent border-none text-gray-400 text-xl cursor-pointer p-2 rounded-full hover:bg-white/5 hover:text-gray-200"
          >
            <Search size={20} />
          </button>
          <div className="relative inline-block">
            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="bg-transparent border-none text-gray-400 text-xl cursor-pointer p-2 rounded-full hover:bg-white/5 hover:text-gray-200"
            >
              <MoreVertical size={20} />
            </button>
            {menuOpen && (
              <div className="absolute top-full right-0 w-[200px] bg-bg-sidebar shadow-2xl rounded-md py-2 z-[100] border border-gray-700 animate-[scaleIn_0.1s_ease-out]">
                <button 
                  className="w-full py-2.5 px-5 text-gray-200 cursor-pointer text-sm flex items-center gap-3 border-0 bg-transparent text-left hover:bg-bg-input"
                  onClick={handleDateJump}
                >
                  <Calendar size={18} /> Go to Date
                </button>
                <div 
                  className="w-full py-2.5 px-5 text-gray-200 cursor-pointer text-sm flex items-center gap-3 hover:bg-bg-input"
                  onClick={jumpToBottom}
                >
                  <ArrowDown size={18} /> Jump to Bottom
                </div>
              </div>
            )}
          </div>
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
