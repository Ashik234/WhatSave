import { useState, useEffect } from 'react';
import Loader from './components/Loader';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import Toast from './components/Toast';
import { parseChat } from './utils/parser';

function App() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [fontSize, setFontSize] = useState(14); // Default font size
  const [messages, setMessages] = useState([]);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [stats, setStats] = useState({ total: 0, media: 0, senders: {} });
  const [chatInfo, setChatInfo] = useState({ name: 'Welcome', meta: 'Obsidian' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '' });
  const [profileImage, setProfileImage] = useState('https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png');

  useEffect(() => {
    setTimeout(() => setLoading(false), 800);
    if (window.innerWidth <= 800) setSidebarOpen(false);
    
    // Load saved font size from localStorage
    const savedFontSize = localStorage.getItem('fontSize');
    if (savedFontSize) {
      setFontSize(parseInt(savedFontSize));
    }
  }, []);

  useEffect(() => {
    // Save font size to localStorage whenever it changes
    localStorage.setItem('fontSize', fontSize.toString());
  }, [fontSize]);

  useEffect(() => {
    // Apply date range filter
    if (!dateRange.start && !dateRange.end) {
      setFilteredMessages(messages);
      return;
    }

    const filtered = messages.filter(msg => {
      if (msg.type === 'date') return true; // Keep date markers
      if (!msg.timestamp) return true; // Keep messages without timestamp
      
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

    setFilteredMessages(filtered);
    
    // Update stats for filtered messages
    const messageCount = filtered.filter(m => m.type === 'msg').length;
    showToast(`Showing ${messageCount} messages`);
  }, [dateRange, messages]);

  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2000);
  };

  const handleFileLoad = async (file, displayName) => {
    try {
      const result = await parseChat(file, displayName);
      setMessages(result.messages);
      setFilteredMessages(result.messages);
      setStats(result.stats);
      setChatInfo({
        name: result.chatName,
        meta: `${result.stats.total.toLocaleString()} messages`
      });
      setDateRange({ start: null, end: null }); // Reset filter
      if (window.innerWidth <= 800) setSidebarOpen(false);
    } catch (error) {
      showToast(`Error: ${error.message}`);
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleFontSizeChange = (newSize) => {
    setFontSize(newSize);
    showToast(`Font size: ${newSize}px`);
  };

  const handleDateRangeChange = (start, end) => {
    setDateRange({ start, end });
  };

  const clearDateFilter = () => {
    setDateRange({ start: null, end: null });
    showToast('Date filter cleared');
  };

  return (
    <div className={`${theme === 'light' ? 'light-theme' : ''}`} style={{ fontSize: `${fontSize}px` }}>
      <div className="flex h-screen w-screen overflow-hidden bg-bg-main max-w-[1600px] mx-auto relative shadow-2xl">
        {loading && <Loader />}
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onFileLoad={handleFileLoad}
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
          showToast={showToast}
        />
        {sidebarOpen && (
          <button 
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
        />
        <Toast show={toast.show} message={toast.message} />
      </div>
    </div>
  );
}

export default App;
