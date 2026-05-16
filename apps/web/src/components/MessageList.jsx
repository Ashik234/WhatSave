import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Bookmark, Music } from 'lucide-react';
import { CopyIcon } from '@/components/ui/copy';
import { Button } from '@/components/ui/button';
import { formatMessageContent, getColor } from '../utils/helpers';
import { getBubbleStyle } from '../config/bubbleStyles';
import MediaModal from './MediaModal';
import LinkPreview from './LinkPreview';
import Toast from './Toast';

export default function MessageList({ messages, searchQuery, highlightId, showLinkPreviews, bubbleStyle = 'default', selectionMode = false, selectedMessages = [], onToggleSelect }) {
  const highlightRef = useRef(null);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [hoveredMessageId, setHoveredMessageId] = useState(null);
  const [bookmarkedMessages, setBookmarkedMessages] = useState(() => {
    const saved = localStorage.getItem('bookmarkedMessages');
    return saved ? JSON.parse(saved) : [];
  });
  const [toast, setToast] = useState({ show: false, message: '' });

  useEffect(() => {
    if (highlightId !== undefined && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlightId]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && selectedMedia) {
        setSelectedMedia(null);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [selectedMedia]);

  let lastSender = null;

  const copyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setToast({ show: true, message: 'Message copied to clipboard' });
    } catch (err) {
      setToast({ show: true, message: 'Failed to copy message' });
    }
  };

  const toggleBookmark = (messageId) => {
    const newBookmarks = bookmarkedMessages.includes(messageId)
      ? bookmarkedMessages.filter(id => id !== messageId)
      : [...bookmarkedMessages, messageId];
    
    setBookmarkedMessages(newBookmarks);
    localStorage.setItem('bookmarkedMessages', JSON.stringify(newBookmarks));
    
    const action = newBookmarks.includes(messageId) ? 'Bookmarked' : 'Bookmark removed';
    setToast({ show: true, message: action });
  };

  const openMediaModal = (mediaFile, mediaType) => {
    setSelectedMedia({
      url: mediaFile.url,
      filename: mediaFile.filename,
      type: mediaType
    });
  };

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
            onClick={() => openMediaModal(mediaFile, 'image')}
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
            className="max-w-full rounded-lg cursor-pointer"
            style={{ maxHeight: '300px' }}
            onClick={(e) => {
              if (e.target.paused) {
                openMediaModal(mediaFile, 'video');
              }
            }}
          >
            Your browser does not support the video tag.
          </video>
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <span>{mediaFile.filename}</span>
          </div>
        </div>
      );
    }

    if (mediaType === 'audio') {
      return (
        <div className="mt-2 mb-1 p-3 bg-black/10 rounded-lg">
          <div className="flex items-center gap-3 mb-2">
            <Music size={24} className="text-primary flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{mediaFile.filename}</div>
            </div>
          </div>
          <audio 
            src={mediaFile.url}
            controls
            className="w-full"
            style={{ height: '40px' }}
          >
            Your browser does not support the audio tag.
          </audio>
        </div>
      );
    }

    if (mediaType === 'file') {
      const isPDF = mediaFile.filename.toLowerCase().endsWith('.pdf');
      const isVCF = mediaFile.filename.toLowerCase().endsWith('.vcf') || mediaFile.filename.toLowerCase().endsWith('.vcard');
      const isDoc = /\.(doc|docx|xls|xlsx|ppt|pptx|txt|rtf|odt|ods|odp)$/i.test(mediaFile.filename);
      const isArchive = /\.(zip|rar|7z|tar|gz)$/i.test(mediaFile.filename);
      const isTextFile = /\.(txt|csv|json|xml|log|md)$/i.test(mediaFile.filename);
      const isPreviewable = isPDF || isTextFile;
      
      return (
        <div 
          className={`mt-2 mb-1 p-3 bg-black/10 rounded-lg flex items-center gap-3 ${isPreviewable ? 'cursor-pointer hover:bg-black/20 transition-colors' : ''}`}
          onClick={() => {
            if (isPreviewable && mediaFile.url) {
              openMediaModal(mediaFile, 'pdf');
            } else if (mediaFile.url) {
              // Download file
              const a = document.createElement('a');
              a.href = mediaFile.url;
              a.download = mediaFile.filename;
              a.click();
            }
          }}
        >
          <FileText size={32} className="text-gray-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{mediaFile.filename}</div>
            {mediaFile.size > 0 && (
              <div className="text-xs text-gray-400">
                {(mediaFile.size / 1024).toFixed(1)} KB
              </div>
            )}
            {isPreviewable && mediaFile.url && (
              <div className="text-xs text-primary mt-1">Click to preview</div>
            )}
            {isVCF && (
              <div className="text-xs text-gray-400 mt-1">Contact Card</div>
            )}
            {isDoc && (
              <div className="text-xs text-gray-400 mt-1">Document</div>
            )}
            {isArchive && (
              <div className="text-xs text-gray-400 mt-1">Archive</div>
            )}
            {mediaFile.url && !isPreviewable && (
              <div className="text-xs text-primary mt-1">Click to download</div>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <div className="flex flex-col w-full">
        {messages.map((item, index) => {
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
          const isBookmarked = bookmarkedMessages.includes(item.id);
          const isSelected = selectedMessages.includes(item.id);
          
          // Calculate message number (excluding date separators)
          const messageNumber = messages.slice(0, index).filter(m => m.type === 'msg').length + 1;
          
          // Get bubble style
          const currentBubbleStyle = getBubbleStyle(bubbleStyle, item.isMe);
          
          lastSender = item.sender;

          return (
            <div 
              key={item.id}
              id={`msg-${item.id}`}
              ref={isHighlighted ? highlightRef : null}
              className={`flex flex-col max-w-[65%] md:max-w-[min(65%,690px)] mb-0.5 relative group ${
                item.isMe ? 'self-end items-end' : 'self-start items-start'
              } ${isFirst ? 'mt-1.5' : ''} ${isBookmarked ? 'bookmarked' : ''} ${selectionMode ? 'cursor-pointer' : ''}`}
              onMouseEnter={() => setHoveredMessageId(item.id)}
              onMouseLeave={() => setHoveredMessageId(null)}
              onClick={() => selectionMode && onToggleSelect?.(item.id)}
            >
              {/* Selection checkbox */}
              {selectionMode && (
                <div className={`absolute -top-2 ${item.isMe ? 'left-0' : 'right-0'} z-10`}>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'bg-primary border-primary' 
                      : 'bg-gray-700 border-gray-500 group-hover:border-primary'
                  }`}>
                    {isSelected && (
                      <Check size={14} className="text-white" />
                    )}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              {!selectionMode && hoveredMessageId === item.id && (
                <div className={`absolute -top-2 ${item.isMe ? 'right-0' : 'left-0'} flex gap-1 z-10 opacity-0 group-hover:opacity-100 transition-all`}>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleBookmark(item.id)}
                    className={`bg-gray-700 hover:bg-gray-600 text-gray-200 p-1.5 rounded-full shadow-lg h-7 w-7 ${isBookmarked ? 'text-yellow-400' : ''}`}
                    title={isBookmarked ? "Remove bookmark" : "Bookmark message"}
                  >
                    <Bookmark size={14} fill={isBookmarked ? "currentColor" : "none"} />
                  </Button>
                  {item.content && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyMessage(item)}
                      className="bg-gray-700 hover:bg-gray-600 text-gray-200 p-1.5 rounded-full shadow-lg h-7 w-7"
                      title="Copy message"
                    >
                      <CopyIcon size={14} />
                    </Button>
                  )}
                </div>
              )}
              
              <div className={`rounded-lg relative text-sm leading-[19px] text-gray-200 shadow-sm min-w-[80px] break-words border-0 w-fit max-w-full block py-1.5 px-2 transition-all ${
                item.isMe 
                  ? 'bg-msg-out' 
                  : 'bg-msg-in'
              } ${isBookmarked ? 'ring-2 ring-yellow-400/50' : ''} ${isSelected ? 'ring-2 ring-primary' : ''}`}
              style={currentBubbleStyle}
              >
                {!item.isMe && isFirst && (
                  <div className="flex items-center gap-2 mb-0.5">
                    <div 
                      className="text-[12.8px] font-semibold leading-tight cursor-pointer"
                      style={{ color: getColor(item.sender) }}
                    >
                      {item.sender}
                    </div>
                    <span className="text-[10px] text-gray-500 font-normal">
                      #{messageNumber}
                    </span>
                  </div>
                )}
                
                {item.isMe && (
                  <div className="text-[10px] text-gray-500 mb-0.5 text-right">
                    #{messageNumber}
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

                {/* Render link previews */}
                {showLinkPreviews && item.links && item.links.length > 0 && (
                  <div className="mt-1">
                    {item.links.map((link, idx) => (
                      <LinkPreview key={idx} url={link} />
                    ))}
                  </div>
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

      {/* Media Modal */}
      {selectedMedia && (
        <MediaModal 
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
        />
      )}

      {/* Toast notification */}
      {toast.show && (
        <Toast 
          message={toast.message}
          onClose={() => setToast({ show: false, message: '' })}
        />
      )}
    </>
  );
}
