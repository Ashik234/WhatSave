import { useState } from 'react';
import { SettingsIcon } from '@/components/ui/settings';
import { ChartPieIcon } from '@/components/ui/chart-pie';
import { InfoIcon } from '@/components/ui/info';
import { MoonIcon } from '@/components/ui/moon';
import { FilterIcon } from '@/components/ui/filter';
import { Link2Icon } from '@/components/ui/link2';
import { BookmarkIcon } from '@/components/ui/bookmark';
import { ImageIcon } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import UploadPanel from './UploadPanel';
import ChatList from './ChatList';
import ProfileDrawer from './ProfileDrawer';
import StatsDrawer from './StatsDrawer';
import InfoDrawer from './InfoDrawer';
import SettingsDrawer from './SettingsDrawer';
import FilterDrawer from './FilterDrawer';
import LinksDrawer from './LinksDrawer';
import BookmarksDrawer from './BookmarksDrawer';
import MediaGalleryDrawer from './MediaGalleryDrawer';

export default function Sidebar({ open, onClose, onFileLoad, savedChats = [], onSelectSaved, onDeleteSaved, stats, messages, profileImage, onProfileImageChange, onThemeToggle, fontSize, onFontSizeChange, dateRange, onDateRangeChange, onClearDateFilter, mediaOnly, onMediaOnlyChange, showToast, showLinkPreviews, onLinkPreviewsChange, bookmarkedMessages, onRemoveBookmark, onJumpToMessage, scheme, onSchemeChange, availableSchemes, bubbleStyle, onBubbleStyleChange, fontFamily, onFontFamilyChange }) {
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
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('media')} 
            title="Media Gallery"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <ImageIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('bookmarks')} 
            title="Bookmarked Messages"
            className={`hover:bg-white/5 ${
              bookmarkedMessages.length > 0 ? 'text-yellow-400' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <BookmarkIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('links')} 
            title="Shared Links"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <Link2Icon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('filter')} 
            title="Filter Messages"
            className={`hover:bg-white/5 ${
              hasActiveFilter ? 'text-primary' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <FilterIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('stats')} 
            title="Analytics"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <ChartPieIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('settings')} 
            title="Settings"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <SettingsIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveDrawer('info')} 
            title="App Info"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <InfoIcon size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onThemeToggle} 
            title="Toggle Theme"
            className="text-gray-400 hover:text-gray-200 hover:bg-white/5"
          >
            <MoonIcon size={24} />
          </Button>
        </div>
      </header>

      <div className="flex-1 relative overflow-hidden">
        {!chatLoaded ? (
          <UploadPanel onLoad={handleLoad} showToast={showToast} />
        ) : (
          <ChatList
            onSelect={onClose}
            chats={savedChats}
            onSelectChat={(chat) => {
              onSelectSaved?.(chat);
              onClose();
            }}
            onDeleteChat={onDeleteSaved}
          />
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
      <MediaGalleryDrawer 
        open={activeDrawer === 'media'} 
        onClose={() => setActiveDrawer(null)}
        messages={messages}
      />
      <BookmarksDrawer 
        open={activeDrawer === 'bookmarks'} 
        onClose={() => setActiveDrawer(null)}
        messages={messages}
        bookmarkedIds={bookmarkedMessages}
        onRemoveBookmark={onRemoveBookmark}
        onJumpToMessage={onJumpToMessage}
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
        currentScheme={scheme}
        onSchemeChange={onSchemeChange}
        availableSchemes={availableSchemes}
        bubbleStyle={bubbleStyle}
        onBubbleStyleChange={onBubbleStyleChange}
        fontFamily={fontFamily}
        onFontFamilyChange={onFontFamilyChange}
      />
      <InfoDrawer 
        open={activeDrawer === 'info'} 
        onClose={() => setActiveDrawer(null)}
      />
    </aside>
  );
}
