import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Smile, Plus, Mic, CheckSquare } from 'lucide-react';
import { ArrowUpIcon } from '@/components/ui/arrow-up';
import { ArrowDownIcon } from '@/components/ui/arrow-down';
import { Button } from '@/components/ui/button';
import ChatHeader from './ChatHeader';
import SearchToolbar from './SearchToolbar';
import MessageList from './MessageList';
import BulkOperationsToolbar from './BulkOperationsToolbar';
import Logo from './Logo';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export default function ChatInterface({ messages, chatInfo, onMenuToggle, showToast, profileImage, dateRange, mediaOnly, showLinkPreviews, bubbleStyle, onReload }) {
  const [searchActive, setSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchPointer, setSearchPointer] = useState(-1);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const viewportRef = useRef(null);
  const hasScrolledRef = useRef(false);
  const pullStartYRef = useRef(null);
  const PULL_THRESHOLD = 70;
  const PULL_MAX = 120;

  // Auto-scroll to bottom when messages are first loaded
  useEffect(() => {
    if (messages.length > 0 && viewportRef.current && !hasScrolledRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
      hasScrolledRef.current = true;
    }
  }, [messages]);

  // Reset scroll flag when chat changes (chatInfo changes)
  useEffect(() => {
    hasScrolledRef.current = false;
  }, [chatInfo]);

  // Handle scroll to show/hide scroll buttons
  const handleScroll = () => {
    if (viewportRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = viewportRef.current;
      setShowScrollTop(scrollTop > 500);
      setShowScrollBottom(scrollTop < scrollHeight - clientHeight - 500);
    }
  };

  const handleTouchStart = (e) => {
    if (isRefreshing) return;
    if (viewportRef.current && viewportRef.current.scrollTop === 0) {
      pullStartYRef.current = e.touches[0].clientY;
    } else {
      pullStartYRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    if (pullStartYRef.current == null || isRefreshing) return;
    const delta = e.touches[0].clientY - pullStartYRef.current;
    if (delta <= 0) {
      setPullDistance(0);
      return;
    }
    const damped = Math.min(PULL_MAX, delta * 0.5);
    setPullDistance(damped);
  };

  const handleTouchEnd = async () => {
    if (pullStartYRef.current == null) return;
    pullStartYRef.current = null;
    if (pullDistance >= PULL_THRESHOLD && onReload && !isRefreshing) {
      setIsRefreshing(true);
      try {
        await onReload();
      } finally {
        setPullDistance(0);
        setIsRefreshing(false);
      }
    } else {
      setPullDistance(0);
    }
  };

  const scrollToTop = () => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToBottom = () => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: viewportRef.current.scrollHeight, behavior: 'smooth' });
    }
  };

  const handleSearch = (query, filters = null) => {
    setSearchQuery(query);
    const normalized = query.trim().toLowerCase();
    
    if (!normalized || normalized.length < 2) {
      setSearchResults([]);
      setSearchPointer(-1);
      return;
    }

    let results = messages.filter(m => {
      if (m.type !== 'msg') return false;
      
      // Text search
      const matchesText = m.content.toLowerCase().includes(normalized);
      if (!matchesText) return false;

      // Apply advanced filters if provided
      if (filters) {
        // Sender filter
        if (filters.sender && m.sender !== filters.sender) {
          return false;
        }

        // Date range filter
        if (filters.dateFrom || filters.dateTo) {
          if (!m.timestamp) return false;
          const msgDate = new Date(m.timestamp);
          
          if (filters.dateFrom) {
            const fromDate = new Date(filters.dateFrom);
            if (msgDate < fromDate) return false;
          }
          
          if (filters.dateTo) {
            const toDate = new Date(filters.dateTo);
            toDate.setHours(23, 59, 59, 999); // End of day
            if (msgDate > toDate) return false;
          }
        }

        // Media filter
        if (filters.mediaOnly && !m.hasMedia) {
          return false;
        }

        // Links filter
        if (filters.hasLinks && (!m.links || m.links.length === 0)) {
          return false;
        }
      }

      return true;
    }).map(m => m.id);
    
    setSearchResults(results);
    setSearchPointer(results.length > 0 ? 0 : -1);
  };

  const navSearch = (dir) => {
    if (searchResults.length === 0) return;
    
    let newPointer = searchPointer;
    if (dir === 'up') newPointer--;
    else newPointer++;
    
    if (newPointer < 0) newPointer = searchResults.length - 1;
    if (newPointer >= searchResults.length) newPointer = 0;
    
    setSearchPointer(newPointer);
  };

  const toggleSearch = () => {
    setSearchActive(!searchActive);
    if (searchActive) {
      setSearchQuery('');
      setSearchResults([]);
      setSearchPointer(-1);
    }
  };

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    if (selectionMode) {
      setSelectedMessages([]);
    }
  };

  const toggleMessageSelection = (messageId) => {
    setSelectedMessages(prev => 
      prev.includes(messageId)
        ? prev.filter(id => id !== messageId)
        : [...prev, messageId]
    );
  };

  const selectAllMessages = () => {
    const allMessageIds = messages
      .filter(m => m.type === 'msg')
      .map(m => m.id);
    setSelectedMessages(allMessageIds);
  };

  const deselectAllMessages = () => {
    setSelectedMessages([]);
  };

  const handleBulkBookmark = () => {
    const existingBookmarks = JSON.parse(localStorage.getItem('bookmarkedMessages') || '[]');
    const newBookmarks = [...new Set([...existingBookmarks, ...selectedMessages])];
    localStorage.setItem('bookmarkedMessages', JSON.stringify(newBookmarks));
    
    showToast(`${selectedMessages.length} messages bookmarked`);
    setSelectionMode(false);
    setSelectedMessages([]);
  };

  const handleBulkExport = () => {
    const selectedMessagesData = messages.filter(m => selectedMessages.includes(m.id));
    
    // Create export text
    let exportText = `WhatsApp Chat Export - ${chatInfo.name}\n`;
    exportText += `Exported: ${new Date().toLocaleString()}\n`;
    exportText += `Messages: ${selectedMessages.length}\n`;
    exportText += `\n${'='.repeat(50)}\n\n`;
    
    selectedMessagesData.forEach(msg => {
      if (msg.type === 'msg') {
        const timestamp = msg.timestamp ? new Date(msg.timestamp).toLocaleString() : msg.time;
        exportText += `[${timestamp}] ${msg.sender}: ${msg.content}\n`;
      }
    });
    
    // Download as file
    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    showToast(`${selectedMessages.length} messages exported`);
    setSelectionMode(false);
    setSelectedMessages([]);
  };

  useKeyboardShortcuts([
    { key: '/', handler: () => { if (!searchActive) setSearchActive(true); } },
    { key: 'k', ctrl: true, handler: () => setSearchActive(a => !a) },
    { key: 'Escape', allowInInput: true, handler: () => {
        if (searchActive) { setSearchActive(false); setSearchQuery(''); setSearchResults([]); setSearchPointer(-1); return; }
        if (selectionMode) { setSelectionMode(false); setSelectedMessages([]); }
    } },
    { key: 'j', handler: () => { if (searchResults.length) navSearch('down'); } },
    { key: 'k', handler: () => { if (searchResults.length) navSearch('up'); } },
    { key: 's', handler: () => setSelectionMode(m => { if (m) setSelectedMessages([]); return !m; }) },
    { sequence: ['g', 'g'], handler: () => scrollToTop() },
    { key: 'G', shift: true, handler: () => scrollToBottom() },
  ]);

  const hasActiveFilter = (dateRange && (dateRange.start || dateRange.end)) || mediaOnly;
  const totalMessages = messages.filter(m => m.type === 'msg').length;

  return (
    <main className="flex-1 flex flex-col bg-bg-main relative border-l border-gray-700 z-10">
      <div 
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ 
          backgroundImage: 'url(https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png)' 
        }}
      />
      
      <ChatHeader 
        chatInfo={chatInfo}
        onMenuToggle={onMenuToggle}
        onSearchToggle={toggleSearch}
        messages={messages}
        showToast={showToast}
        profileImage={profileImage}
        onSelectionToggle={toggleSelectionMode}
        selectionMode={selectionMode}
      />

      {searchActive && (
        <SearchToolbar
          query={searchQuery}
          onQueryChange={(q) => handleSearch(q)}
          onClose={toggleSearch}
          onNav={navSearch}
          resultCount={searchResults.length}
          currentIndex={searchPointer}
          messages={messages}
          onAdvancedSearch={handleSearch}
        />
      )}

      {selectionMode && (
        <BulkOperationsToolbar
          selectedCount={selectedMessages.length}
          totalMessages={totalMessages}
          onSelectAll={selectAllMessages}
          onDeselectAll={deselectAllMessages}
          onBulkBookmark={handleBulkBookmark}
          onBulkExport={handleBulkExport}
          onCancel={toggleSelectionMode}
        />
      )}

      {/* Active Filter Banner */}
      {hasActiveFilter && (
        <div className="bg-primary/10 border-b border-primary/30 px-4 py-2 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 text-sm text-primary">
            <span className="font-medium">Active Filters:</span>
            <span>
              {dateRange.start && `From ${new Date(dateRange.start).toLocaleDateString()}`}
              {dateRange.start && dateRange.end && ' - '}
              {dateRange.end && `To ${new Date(dateRange.end).toLocaleDateString()}`}
              {(dateRange.start || dateRange.end) && mediaOnly && ' • '}
              {mediaOnly && 'Media only'}
            </span>
          </div>
          <span className="text-xs text-gray-400">
            {messages.filter(m => m.type === 'msg').length} messages
          </span>
        </div>
      )}

      <div
        className="flex-1 overflow-y-auto px-[5%] py-5 relative z-10 messages-viewport"
        ref={viewportRef}
        onScroll={handleScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        {(pullDistance > 0 || isRefreshing) && (
          <div
            className="absolute top-0 left-0 right-0 flex items-center justify-center pointer-events-none z-20"
            style={{
              height: `${isRefreshing ? PULL_THRESHOLD : pullDistance}px`,
              transition: pullStartYRef.current ? 'none' : 'height 0.2s ease',
            }}
          >
            <div className="flex flex-col items-center gap-1 text-primary">
              <svg
                width="22" height="22" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className={isRefreshing ? 'animate-spin' : ''}
                style={{
                  transform: isRefreshing ? 'none' : `rotate(${Math.min(360, (pullDistance / PULL_THRESHOLD) * 360)}deg)`,
                }}
              >
                <path d="M21 12a9 9 0 1 1-3-6.7" />
                <polyline points="21 4 21 10 15 10" />
              </svg>
              <span className="text-xs">
                {isRefreshing
                  ? 'Refreshing...'
                  : pullDistance >= PULL_THRESHOLD
                    ? 'Release to refresh'
                    : 'Pull to refresh'}
              </span>
            </div>
          </div>
        )}
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 p-5">
            <div className="mb-5">
              <Logo size={80} />
            </div>
            <h1 className="text-gray-200 font-light mb-2.5">WhatSave</h1>
            <p>Load a chat file to view history, stats, and more.<br />Secure. Fast. Mobile-Ready.</p>
          </div>
        ) : (
          <MessageList 
            messages={messages}
            searchQuery={searchQuery}
            highlightId={searchResults[searchPointer]}
            showLinkPreviews={showLinkPreviews}
            bubbleStyle={bubbleStyle}
            selectionMode={selectionMode}
            selectedMessages={selectedMessages}
            onToggleSelect={toggleMessageSelection}
          />
        )}

        {/* Scroll to Top Button */}
        {showScrollTop && (
          <Button
            onClick={scrollToTop}
            size="icon"
            className="fixed bottom-24 right-8 bg-primary hover:bg-primary/90 text-white p-3 rounded-full shadow-lg transition-all z-50 animate-fade-in"
            title="Scroll to top"
          >
            <ArrowUpIcon size={24} />
          </Button>
        )}

        {/* Scroll to Bottom Button */}
        {showScrollBottom && (
          <Button
            onClick={scrollToBottom}
            size="icon"
            className="fixed bottom-24 right-8 bg-primary hover:bg-primary/90 text-white p-3 rounded-full shadow-lg transition-all z-50 animate-fade-in"
            title="Scroll to bottom"
          >
            <ArrowDownIcon size={24} />
          </Button>
        )}
      </div>

      <footer className="h-[62px] bg-bg-header flex items-center px-3 gap-3 border-l border-gray-700 z-0">
        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200">
          <Smile size={26} />
        </Button>
        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200">
          <Plus size={26} />
        </Button>
        <div className="flex-1 bg-bg-input h-[42px] rounded-lg px-4 py-3 text-gray-400 cursor-text text-[15px]">
          Type a message
        </div>
        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200">
          <Mic size={26} />
        </Button>
      </footer>
    </main>
  );
}
