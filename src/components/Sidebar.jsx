import { useState } from 'react';
import UploadPanel from './UploadPanel';
import ChatList from './ChatList';
import ProfileDrawer from './ProfileDrawer';
import StatsDrawer from './StatsDrawer';
import InfoDrawer from './InfoDrawer';

export default function Sidebar({ open, onClose, onFileLoad, stats, messages, profileImage, onProfileImageChange, onThemeToggle, showToast }) {
  const [activeDrawer, setActiveDrawer] = useState(null);
  const [chatLoaded, setChatLoaded] = useState(false);

  const handleLoad = async (file, displayName) => {
    await onFileLoad(file, displayName);
    setChatLoaded(true);
  };

  return (
    <aside className={`sidebar ${open ? 'active' : ''}`} id="sidebar">
      <header className="sidebar-header">
        <div className="profile-thumb" onClick={() => setActiveDrawer('profile')} title="My Profile">
          <img src={profileImage} alt="Me" />
        </div>
        <div className="sidebar-nav">
          <button onClick={() => setActiveDrawer('stats')} title="Analytics">
            <i className="ph ph-chart-pie-slice"></i>
          </button>
          <button onClick={() => setActiveDrawer('info')} title="App Info">
            <i className="ph ph-info"></i>
          </button>
          <button onClick={onThemeToggle} title="Toggle Theme">
            <i className="ph ph-moon-stars"></i>
          </button>
        </div>
      </header>

      <div className="sidebar-content">
        {!chatLoaded ? (
          <UploadPanel onLoad={handleLoad} showToast={showToast} />
        ) : (
          <ChatList onSelect={onClose} />
        )}
      </div>

      <div className="sidebar-footer">
        <p>Created by <a href="https://parassharma.com" target="_blank" rel="noopener noreferrer">Paras Sharma</a></p>
      </div>

      <ProfileDrawer 
        open={activeDrawer === 'profile'} 
        onClose={() => setActiveDrawer(null)}
        profileImage={profileImage}
        onImageChange={onProfileImageChange}
        showToast={showToast}
      />
      <StatsDrawer 
        open={activeDrawer === 'stats'} 
        onClose={() => setActiveDrawer(null)}
        stats={stats}
      />
      <InfoDrawer 
        open={activeDrawer === 'info'} 
        onClose={() => setActiveDrawer(null)}
      />
    </aside>
  );
}
