import { useState, useEffect } from 'react';
import Loader from './components/Loader';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import Toast from './components/Toast';
import { parseChat } from './utils/parser';

function App() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState({ total: 0, media: 0, senders: {} });
  const [chatInfo, setChatInfo] = useState({ name: 'Welcome', meta: 'Obsidian' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '' });
  const [profileImage, setProfileImage] = useState('https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png');

  useEffect(() => {
    setTimeout(() => setLoading(false), 800);
    if (window.innerWidth <= 800) setSidebarOpen(false);
  }, []);

  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2000);
  };

  const handleFileLoad = async (file, displayName) => {
    try {
      const result = await parseChat(file, displayName);
      setMessages(result.messages);
      setStats(result.stats);
      setChatInfo({
        name: result.chatName,
        meta: `${result.stats.total.toLocaleString()} messages`
      });
      if (window.innerWidth <= 800) setSidebarOpen(false);
    } catch (error) {
      showToast(`Error: ${error.message}`);
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className={`${theme === 'light' ? 'light-theme' : ''}`}>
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
          messages={messages}
          chatInfo={chatInfo}
          onMenuToggle={() => setSidebarOpen(true)}
          showToast={showToast}
          profileImage={profileImage}
        />
        <Toast show={toast.show} message={toast.message} />
      </div>
    </div>
  );
}

export default App;
