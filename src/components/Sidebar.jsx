import { useState } from 'react';
import { ChartPie, Info, Moon, Settings, Filter, Link2 } from 'lucide-react';
import UploadPanel from './UploadPanel';
import ChatList from './ChatList';
import ProfileDrawer from './ProfileDrawer';
import StatsDrawer from './StatsDrawer';
import InfoDrawer from './InfoDrawer';
import SettingsDrawer from './SettingsDrawer';
import FilterDrawer from './FilterDrawer';
import LinksDrawer from './LinksDrawer';

export default function Sidebar({ open, onClose, onFileLoad, stats, messages, profileImage, onProfileImageChange, onThemeToggle, fontSize, onFontSizeChange, dateRange, onDateRangeChange, onClearDateFilter, mediaOnly, onMediaOnlyChange, showToast, showLinkPreviews, onLinkPreviewsChange }) {
  const [activeDrawer, setActiveDrawer] = useState(null);
  const [chatLoaded, setChatLoaded] = useState(false);

  const handleLoad = async (file, displayName) => {
    await onFileLoad(file, displayName);
    setChatLoaded(true);
  };

  const hasActiveFilter = dateRange.start || dateRange.end || mediaOnly;

  return (
    <aside className={`w-[400px] min-w-[320px] bg-bg-sidebar border-r border-gray-700 flex flex-col transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] md:translate-x-0 ${
      open ? 'translate-x-0' : '-translate-x-full'
    } fixed md:relative h-full z-[1000]`}>
      <header className="h-[60px] bg-bg-header backdrop-blur-md px-4 py-2.5 flex justify-between items-center flex-shrink-0">
        <div 
          className="cursor-pointer transition-opacity hover:opacity-80"
          onClick={() => setActiveDrawer('profile')} 
          title="My Profile"
        >
          <img src={profileImage} alt="Me" className="w-10 h-10 rounded-full object-cover" />
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveDrawer('links')} 
            title="Shared Links"
            className="bg-transparent border-none text-gray-400 text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 hover:text-gray-200"
          >
            <Link2 size={24} />
          </button>
          <button 
            onClick={() => setActiveDrawer('filter')} 
            title="Filter Messages"
            className={`bg-transparent border-none text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 ${
              hasActiveFilter ? 'text-primary' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Filter size={24} />
          </button>
          <button 
            onClick={() => setActiveDrawer('stats')} 
            title="Analytics"
            className="bg-transparent border-none text-gray-400 text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 hover:text-gray-200"
          >
            <ChartPie size={24} />
          </button>
          <button 
            onClick={() => setActiveDrawer('settings')} 
            title="Settings"
            className="bg-transparent border-none text-gray-400 text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 hover:text-gray-200"
          >
            <Settings size={24} />
          </button>
          <button 
            onClick={() => setActiveDrawer('info')} 
            title="App Info"
            className="bg-transparent border-none text-gray-400 text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 hover:text-gray-200"
          >
            <Info size={24} />
          </button>
          <button 
            onClick={onThemeToggle} 
            title="Toggle Theme"
            className="bg-transparent border-none text-gray-400 text-2xl cursor-pointer p-2 rounded-full transition-colors hover:bg-white/5 hover:text-gray-200"
          >
            <Moon size={24} />
          </button>
        </div>
      </header>

      <div className="flex-1 relative overflow-hidden">
        {!chatLoaded ? (
          <UploadPanel onLoad={handleLoad} showToast={showToast} />
        ) : (
          <ChatList onSelect={onClose} />
        )}
      </div>

      <div className="p-3 text-center text-[11px] text-gray-500 border-t border-gray-700 bg-bg-sidebar">
        <p>Created by <a href="https://github.com/Ashik234" target="_blank" rel="noopener noreferrer" className="text-gray-400 no-underline hover:underline">Ashik</a></p>
      </div>

      <ProfileDrawer 
        open={activeDrawer === 'profile'} 
        onClose={() => setActiveDrawer(null)}
        profileImage={profileImage}
        onImageChange={onProfileImageChange}
        showToast={showToast}
      />
      <LinksDrawer 
        open={activeDrawer === 'links'} 
        onClose={() => setActiveDrawer(null)}
        messages={messages}
        showToast={showToast}
      />
      <FilterDrawer 
        open={activeDrawer === 'filter'} 
        onClose={() => setActiveDrawer(null)}
        dateRange={dateRange}
        onDateRangeChange={onDateRangeChange}
        onClearFilter={onClearDateFilter}
        messages={messages}
        mediaOnly={mediaOnly}
        onMediaOnlyChange={onMediaOnlyChange}
      />
      <StatsDrawer 
        open={activeDrawer === 'stats'} 
        onClose={() => setActiveDrawer(null)}
        stats={stats}
      />
      <SettingsDrawer 
        open={activeDrawer === 'settings'} 
        onClose={() => setActiveDrawer(null)}
        fontSize={fontSize}
        onFontSizeChange={onFontSizeChange}
        showLinkPreviews={showLinkPreviews}
        onLinkPreviewsChange={onLinkPreviewsChange}
      />
      <InfoDrawer 
        open={activeDrawer === 'info'} 
        onClose={() => setActiveDrawer(null)}
      />
    </aside>
  );
}
