import { useState } from 'react';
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
      <header className="chat-header">
        <button className="mobile-menu" onClick={onMenuToggle}>
          <i className="ph ph-list"></i>
        </button>
        <div className="header-profile">
          <img src={profileImage} className="header-pfp" alt="Profile" />
          <div className="header-info">
            <h3>{chatInfo.name}</h3>
            <p>{chatInfo.meta}</p>
          </div>
        </div>
        <div className="header-tools">
          <button onClick={onSearchToggle}><i className="ph ph-magnifying-glass"></i></button>
          <div className="menu-container">
            <button onClick={() => setMenuOpen(!menuOpen)}>
              <i className="ph ph-dots-three-vertical"></i>
            </button>
            <div className={`dropdown-menu ${menuOpen ? 'show' : ''}`}>
              <button className="menu-item" onClick={handleDateJump}>
                <i className="ph ph-calendar-blank"></i> Go to Date
              </button>
              <div className="menu-item" onClick={jumpToBottom}>
                <i className="ph ph-arrow-down"></i> Jump to Bottom
              </div>
            </div>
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
