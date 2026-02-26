import { useEffect, useRef } from 'react';
import { Check, Download, FileText } from 'lucide-react';
import { formatMessageContent, getColor } from '../utils/helpers';

export default function MessageList({ messages, searchQuery, highlightId }) {
  const highlightRef = useRef(null);

  useEffect(() => {
    if (highlightId !== undefined && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlightId]);

  let lastSender = null;

  const renderMediaContent = (message) => {
    if (!message.mediaFile) return null;

    const { mediaFile, mediaType } = message;

    if (mediaType === 'image') {
      return (
        <div className="mt-2 mb-1">
          <img 
            src={mediaFile.url} 
            alt={mediaFile.filename}
            className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
            style={{ maxHeight: '300px', objectFit: 'contain' }}
            onClick={() => window.open(mediaFile.url, '_blank')}
            loading="lazy"
          />
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <span>{mediaFile.filename}</span>
          </div>
        </div>
      );
    }

    if (mediaType === 'video') {
      return (
        <div className="mt-2 mb-1">
          <video 
            src={mediaFile.url}
            controls
            className="max-w-full rounded-lg"
            style={{ maxHeight: '300px' }}
          >
            Your browser does not support the video tag.
          </video>
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <span>{mediaFile.filename}</span>
          </div>
        </div>
      );
    }

    if (mediaType === 'file') {
      return (
        <div className="mt-2 mb-1 p-3 bg-black/10 rounded-lg flex items-center gap-3">
          <FileText size={32} className="text-gray-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{mediaFile.filename}</div>
            {mediaFile.size > 0 && (
              <div className="text-xs text-gray-400">
                {(mediaFile.size / 1024).toFixed(1)} KB
              </div>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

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
              
              {/* Render media if available */}
              {renderMediaContent(item)}
              
              {/* Render text content if not a pure media message */}
              {!item.mediaFile && (
                <span 
                  className="inline whitespace-pre-wrap break-words"
                  dangerouslySetInnerHTML={{ __html: content + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' }}
                />
              )}
              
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
