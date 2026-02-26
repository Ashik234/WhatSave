import { useEffect, useRef } from 'react';
import { formatMessageContent, getColor } from '../utils/helpers';

export default function MessageList({ messages, searchQuery, highlightId }) {
  const highlightRef = useRef(null);

  useEffect(() => {
    if (highlightId !== undefined && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlightId]);

  let lastSender = null;

  return (
    <div className="message-list">
      {messages.map((item, idx) => {
        if (item.type === 'date') {
          lastSender = null;
          return (
            <div key={item.id} className="system-msg sticky-date">
              {item.content}
            </div>
          );
        }

        const isFirst = item.sender !== lastSender;
        const tailClass = isFirst ? (item.isMe ? 'tail-out' : 'tail-in') : '';
        const rowClass = `msg-row ${item.isMe ? 'sent' : 'received'} ${isFirst ? 'tail' : ''} ${tailClass}`;
        
        lastSender = item.sender;

        const isHighlighted = item.id === highlightId;
        const content = formatMessageContent(item.content, searchQuery, isHighlighted);

        return (
          <div 
            key={item.id} 
            className={rowClass}
            ref={isHighlighted ? highlightRef : null}
          >
            <div className="bubble">
              {!item.isMe && isFirst && (
                <div className="sender" style={{ color: getColor(item.sender) }}>
                  {item.sender}
                </div>
              )}
              <span className="msg-text" dangerouslySetInnerHTML={{ __html: content }} />
              <div className="meta">
                <span>{item.time}</span>
                {item.isMe && <i className="ph-bold ph-checks" style={{ color: '#53bdeb' }}></i>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
