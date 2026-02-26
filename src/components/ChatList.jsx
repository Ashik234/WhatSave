export default function ChatList({ onSelect }) {
  return (
    <div className="chat-list" id="chat-list-panel">
      <div className="search-bar-sidebar">
        <i className="ph ph-magnifying-glass"></i>
        <input type="text" placeholder="Search chats" disabled />
      </div>
      <div className="chat-item active" onClick={onSelect}>
        <div className="chat-item-avatar"></div>
        <div className="chat-item-info">
          <h4>Chat History</h4>
          <span>Active now</span>
        </div>
      </div>
    </div>
  );
}
