import { useState, useEffect } from 'react';
import Loader from './components/Loader';
import LoadingProgress from './components/LoadingProgress';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import Toast from './components/Toast';
import ShortcutsHelpModal from './components/ShortcutsHelpModal';
import { parseChat } from './utils/parser';
import { useTheme } from './hooks/useTheme';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { fontFamilies, DEFAULT_FONT_FAMILY } from './config/fontFamilies';
import { saveChat, loadLastChat, getAllChats, deleteChat } from './lib/storage'; // indexeddb storage helpers

function App() {
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState({ show: false, progress: 0, stage: '' });
  const { scheme, mode, setScheme, toggleMode, availableSchemes } = useTheme();
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState(DEFAULT_FONT_FAMILY);
  const [showLinkPreviews, setShowLinkPreviews] = useState(true);
  const [bubbleStyle, setBubbleStyle] = useState('default');
  const [messages, setMessages] = useState([]);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [mediaOnly, setMediaOnly] = useState(false);
  const [stats, setStats] = useState({ total: 0, media: 0, senders: {} });
  const [chatInfo, setChatInfo] = useState({ name: 'Welcome', meta: 'WhatSave' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '' });
  const [profileImage, setProfileImage] = useState('https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png');
  const [bookmarkedMessages, setBookmarkedMessages] = useState(() => {
    const saved = localStorage.getItem('bookmarkedMessages');
    return saved ? JSON.parse(saved) : [];
  });

  const [savedChats, setSavedChats] = useState([]);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  useKeyboardShortcuts([
    { key: '?', shift: true, handler: () => setShowShortcutsHelp(true) },
    { key: 'b', ctrl: true, handler: () => setSidebarOpen(o => !o) },
    { key: 't', handler: () => toggleMode() },
    { key: 'Escape', handler: () => { setSidebarOpen(false); setShowShortcutsHelp(false); }, allowInInput: true },
  ]);

  // try to restore last chat from indexedDB and load list
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        const [last, all] = await Promise.all([loadLastChat(), getAllChats()]);
        if (!cancelled) {
          if (last) {
            setMessages(last.messages || []);
            setFilteredMessages(last.messages || []);
            setStats(last.stats || { total: 0, media: 0, senders: {} });
            setChatInfo({
              name: last.chatName || 'Chat',
              meta: last.stats ? `${last.stats.total.toLocaleString()} messages` : ''
            });
            showToast('Loaded last chat from storage');
          }
          setSavedChats(all);
        }
      } catch (e) {
        console.error('error restoring chat', e);
      }
    }
    restore();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setTimeout(() => setLoading(false), 800);
    if (window.innerWidth <= 800) setSidebarOpen(false);
    
    const savedFontSize = localStorage.getItem('fontSize');
    if (savedFontSize) {
      setFontSize(parseInt(savedFontSize));
    }

    const savedLinkPreviews = localStorage.getItem('showLinkPreviews');
    if (savedLinkPreviews !== null) {
      setShowLinkPreviews(savedLinkPreviews === 'true');
    }

    const savedBubbleStyle = localStorage.getItem('bubbleStyle');
    if (savedBubbleStyle) {
      setBubbleStyle(savedBubbleStyle);
    }

    const savedFontFamily = localStorage.getItem('fontFamily');
    if (savedFontFamily && fontFamilies[savedFontFamily]) {
      setFontFamily(savedFontFamily);
    }
  }, []);

  useEffect(() => {
    const stack = (fontFamilies[fontFamily] || fontFamilies[DEFAULT_FONT_FAMILY]).stack;
    document.documentElement.style.setProperty('--app-font-family', stack);
    localStorage.setItem('fontFamily', fontFamily);
  }, [fontFamily]);

  useEffect(() => {
    localStorage.setItem('fontSize', fontSize.toString());
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('showLinkPreviews', showLinkPreviews.toString());
  }, [showLinkPreviews]);

  useEffect(() => {
    localStorage.setItem('bubbleStyle', bubbleStyle);
  }, [bubbleStyle]);

  useEffect(() => {
    // Apply filters
    let filtered = messages;

    // Date range filter
    if (dateRange.start || dateRange.end) {
      filtered = filtered.filter(msg => {
        if (msg.type === 'date') return true;
        if (!msg.timestamp) return true;
        
        const msgDate = new Date(msg.timestamp);
        const start = dateRange.start ? new Date(dateRange.start) : null;
        const end = dateRange.end ? new Date(dateRange.end) : null;

        if (start && end) {
          return msgDate >= start && msgDate <= end;
        } else if (start) {
          return msgDate >= start;
        } else if (end) {
          return msgDate <= end;
        }
        return true;
      });
    }

    // Media filter
    if (mediaOnly) {
      filtered = filtered.filter(msg => {
        if (msg.type === 'date') return true;
        return msg.hasMedia;
      });
    }

    setFilteredMessages(filtered);
    
    const messageCount = filtered.filter(m => m.type === 'msg').length;
    if (dateRange.start || dateRange.end || mediaOnly) {
      showToast(`Showing ${messageCount} messages`);
    }
  }, [dateRange, mediaOnly, messages]);

  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2000);
  };

  const handleFileLoad = async (file, displayName) => {
    try {
      setLoadingProgress({ show: true, progress: 0, stage: 'Starting...' });
      
      const result = await parseChat(file, displayName, (progress, stage) => {
        setLoadingProgress({ show: true, progress, stage });
      });
      
      setMessages(result.messages);
      setFilteredMessages(result.messages);
      setStats(result.stats);
      setChatInfo({
        name: result.chatName,
        meta: `${result.stats.total.toLocaleString()} messages`
      });
      setDateRange({ start: null, end: null });
      setMediaOnly(false);
      if (window.innerWidth <= 800) setSidebarOpen(false);

      // persist chat to indexedDB
      try {
        const saved = await saveChat({
          chatName: result.chatName,
          messages: result.messages,
          stats: result.stats,
          timestamp: Date.now()
        });
        // update local list
        setSavedChats(prev => {
          const others = prev.filter(c => c.id !== saved.id);
          return [saved, ...others];
        });
      } catch (ignore) {
        console.warn('failed to save chat', ignore);
      }
      
      // Hide progress after a short delay
      setTimeout(() => {
        setLoadingProgress({ show: false, progress: 0, stage: '' });
      }, 500);
    } catch (error) {
      setLoadingProgress({ show: false, progress: 0, stage: '' });
      showToast(`Error: ${error.message}`);
    }
  };

  const toggleTheme = () => {
    toggleMode();
  };

  const loadSavedChat = (chat) => {
    if (!chat) return;
    setMessages(chat.messages || []);
    setFilteredMessages(chat.messages || []);
    setStats(chat.stats || { total: 0, media: 0, senders: {} });
    setChatInfo({
      name: chat.chatName || 'Chat',
      meta: chat.stats ? `${chat.stats.total.toLocaleString()} messages` : ''
    });
    setDateRange({ start: null, end: null });
    setMediaOnly(false);
    if (window.innerWidth <= 800) setSidebarOpen(false);
    showToast(`Loaded '${chat.chatName || 'Chat'}'`);
  };

  const reloadCurrentChat = async () => {
    try {
      const last = await loadLastChat();
      if (!last) {
        showToast('No saved chat to reload');
        return;
      }
      setMessages(last.messages || []);
      setFilteredMessages(last.messages || []);
      setStats(last.stats || { total: 0, media: 0, senders: {} });
      setChatInfo({
        name: last.chatName || 'Chat',
        meta: last.stats ? `${last.stats.total.toLocaleString()} messages` : ''
      });
      setDateRange({ start: null, end: null });
      setMediaOnly(false);
      showToast('Chat reloaded');
    } catch (e) {
      console.error('reload failed', e);
      showToast('Reload failed');
    }
  };

  const removeSavedChat = async (id) => {
    try {
      await deleteChat(id);
      setSavedChats(prev => prev.filter(c => c.id !== id));
      showToast('Chat removed');
    } catch (e) {
      console.error('delete failed', e);
    }
  };

  const handleFontSizeChange = (newSize) => {
    setFontSize(newSize);
    showToast(`Font size: ${newSize}px`);
  };

  const handleDateRangeChange = (start, end) => {
    setDateRange({ start, end });
  };

  const handleMediaOnlyChange = (value) => {
    setMediaOnly(value);
  };

  const clearDateFilter = () => {
    setDateRange({ start: null, end: null });
    setMediaOnly(false);
    showToast('Filters cleared');
  };

  const handleRemoveBookmark = (messageId) => {
    const newBookmarks = bookmarkedMessages.filter(id => id !== messageId);
    setBookmarkedMessages(newBookmarks);
    localStorage.setItem('bookmarkedMessages', JSON.stringify(newBookmarks));
    showToast('Bookmark removed');
  };

  const handleJumpToMessage = (messageId) => {
    const element = document.getElementById(`msg-${messageId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Briefly highlight the message
      element.style.transition = 'background-color 0.3s';
      element.style.backgroundColor = 'rgba(0, 150, 255, 0.2)';
      setTimeout(() => {
        element.style.backgroundColor = '';
      }, 1500);
    }
  };

  return (
    <div style={{ fontSize: `${fontSize}px` }}>
      <div className="flex h-screen w-screen overflow-hidden bg-bg-main max-w-[1600px] mx-auto relative shadow-2xl">
        {loading && <Loader />}
        {loadingProgress.show && (
          <LoadingProgress 
            progress={loadingProgress.progress} 
            stage={loadingProgress.stage} 
          />
        )}
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onFileLoad={handleFileLoad}
          savedChats={savedChats}
          onSelectSaved={loadSavedChat}
          onDeleteSaved={removeSavedChat}
          stats={stats}
          messages={messages}
          profileImage={profileImage}
          onProfileImageChange={setProfileImage}
          onThemeToggle={toggleTheme}
          fontSize={fontSize}
          onFontSizeChange={handleFontSizeChange}
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
          onClearDateFilter={clearDateFilter}
          mediaOnly={mediaOnly}
          onMediaOnlyChange={handleMediaOnlyChange}
          showToast={showToast}
          showLinkPreviews={showLinkPreviews}
          onLinkPreviewsChange={setShowLinkPreviews}
          bookmarkedMessages={bookmarkedMessages}
          onRemoveBookmark={handleRemoveBookmark}
          onJumpToMessage={handleJumpToMessage}
          scheme={scheme}
          onSchemeChange={setScheme}
          availableSchemes={availableSchemes}
          bubbleStyle={bubbleStyle}
          onBubbleStyleChange={setBubbleStyle}
          fontFamily={fontFamily}
          onFontFamilyChange={setFontFamily}
        />
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/40 z-[999] md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        )}
        <ChatInterface
          messages={filteredMessages}
          chatInfo={chatInfo}
          onMenuToggle={() => setSidebarOpen(true)}
          showToast={showToast}
          profileImage={profileImage}
          fontSize={fontSize}
          dateRange={dateRange}
          mediaOnly={mediaOnly}
          showLinkPreviews={showLinkPreviews}
          bubbleStyle={bubbleStyle}
          onReload={reloadCurrentChat}
        />
        <Toast show={toast.show} message={toast.message} />
        <ShortcutsHelpModal open={showShortcutsHelp} onClose={() => setShowShortcutsHelp(false)} />
      </div>
    </div>
  );
}

export default App;
