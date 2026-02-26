import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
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
    <div className="flex flex-col w-full">
      {messages.map((item) => {
        if (item.type === 'date') {
          lastSender = null;
          return (
            <div 
              key={item.id} 
              id={`msg-${item.id}`}
              className="self-center bg-system-msg text-gray-400 text-xs py-1.5 px-3.5 rounded-lg my-2 uppercase font-semibold text-center shadow-sm border border-black/5 sticky top-2.5 z-50"
            >
              {item.content}
            </div>
          );
        }

        const isFirst = item.sender !== lastSender;
        const isHighlighted = item.id === highlightId;
        const content = formatMessageContent(item.content, searchQuery, isHighlighted);
        
        lastSender = item.sender;

        return (
          <div 
            key={item.id}
            id={`msg-${item.id}`}
            ref={isHighlighted ? highlightRef : null}
            className={`flex flex-col max-w-[65%] md:max-w-[min(65%,690px)] mb-0.5 relative ${
              item.isMe ? 'self-end items-end' : 'self-start items-start'
            } ${isFirst ? 'mt-1.5' : ''}`}
          >
            <div className={`rounded-lg relative text-sm leading-[19px] text-gray-200 shadow-sm min-w-[80px] break-words border-0 w-fit max-w-full block py-1.5 px-2 ${
              item.isMe 
                ? 'bg-msg-out rounded-tr-none' 
                : 'bg-msg-in rounded-tl-none'
            }`}>
              {!item.isMe && isFirst && (
                <div 
                  className="text-[12.8px] font-semibold mb-0.5 leading-tight cursor-pointer"
                  style={{ color: getColor(item.sender) }}
                >
                  {item.sender}
                </div>
              )}
              <span 
                className="inline whitespace-pre-wrap break-words"
                dangerouslySetInnerHTML={{ __html: content + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' }}
              />
              <div className="absolute right-2 bottom-1 inline-flex items-center gap-0.5 text-[11px] leading-none text-gray-500 opacity-95">
                <span>{item.time}</span>
                {item.isMe && (
                  <div className="flex">
                    <Check size={14} className="text-[#53bdeb]" />
                    <Check size={14} className="text-[#53bdeb] -ml-2" />
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
