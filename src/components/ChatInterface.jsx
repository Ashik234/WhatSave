import { useState, useRef, useEffect } from 'react';
import ChatHeader from './ChatHeader';
import SearchToolbar from './SearchToolbar';
import MessageList from './MessageList';

export default function ChatInterface({ messages, chatInfo, onMenuToggle, showToast, profileImage }) {
  const [searchActive, setSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchPointer, setSearchPointer] = useState(-1);
  const viewportRef = useRef(null);

  const handleSearch = (query) => {
    setSearchQuery(query);
    const normalized = query.trim().toLowerCase();
    
    if (!normalized || normalized.length < 2) {
      setSearchResults([]);
      setSearchPointer(-1);
      return;
    }

    const results = messages
      .filter(m => m.type === 'msg' && m.content.toLowerCase().includes(normalized))
      .map(m => m.id);
    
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

  return (
    <main className="chat-interface">
      <div className="chat-bg"></div>
      
      <ChatHeader 
        chatInfo={chatInfo}
        onMenuToggle={onMenuToggle}
        onSearchToggle={toggleSearch}
        messages={messages}
        showToast={showToast}
        profileImage={profileImage}
      />

      {searchActive && (
        <SearchToolbar
          query={searchQuery}
          onQueryChange={handleSearch}
          onClose={toggleSearch}
          onNav={navSearch}
          resultCount={searchResults.length}
          currentIndex={searchPointer}
        />
      )}

      <div className="messages-viewport" ref={viewportRef}>
        {messages.length === 0 ? (
          <div className="empty-placeholder">
            <div className="illustration">
              <i className="ph-duotone ph-chat-teardrop-text"></i>
            </div>
            <h1>Obsidian</h1>
            <p>Load a chat file to view history, stats, and more.<br />Secure. Fast. Mobile-Ready.</p>
          </div>
        ) : (
          <MessageList 
            messages={messages}
            searchQuery={searchQuery}
            highlightId={searchResults[searchPointer]}
          />
        )}
      </div>

      <footer className="chat-footer">
        <button><i className="ph ph-smiley"></i></button>
        <button><i className="ph ph-plus"></i></button>
        <div className="fake-input">Type a message</div>
        <button><i className="ph ph-microphone"></i></button>
      </footer>
    </main>
  );
}
