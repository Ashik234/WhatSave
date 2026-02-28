import { ArrowLeft, Bookmark, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BookmarksDrawer({ open, onClose, messages, bookmarkedIds, onRemoveBookmark, onJumpToMessage }) {
  const bookmarkedMessages = messages.filter(m => m.type === 'msg' && bookmarkedIds.includes(m.id));

  const handleJumpToMessage = (messageId) => {
    onJumpToMessage(messageId);
    onClose();
  };

  const clearAllBookmarks = () => {
    if (window.confirm('Remove all bookmarks?')) {
      bookmarkedIds.forEach(id => onRemoveBookmark(id));
    }
  };

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <h3>Bookmarked Messages</h3>
          <p className="text-xs text-gray-400 font-normal mt-1">
            {bookmarkedMessages.length} {bookmarkedMessages.length === 1 ? 'message' : 'messages'}
          </p>
        </div>
        {bookmarkedMessages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllBookmarks}
            className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
          >
            Clear All
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {bookmarkedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 p-8">
            <Bookmark size={64} className="mb-4 opacity-30" />
            <h4 className="text-lg text-gray-300 mb-2">No Bookmarks Yet</h4>
            <p className="text-sm">
              Hover over any message and click the bookmark icon to save it here for quick access.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarkedMessages.map((msg) => (
              <div
                key={msg.id}
                className="bg-bg-input border border-gray-700 rounded-lg p-4 hover:border-primary/50 transition-colors cursor-pointer group"
                onClick={() => handleJumpToMessage(msg.id)}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-primary">
                        {msg.sender}
                      </span>
                      <span className="text-xs text-gray-500">
                        {msg.time}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-3 whitespace-pre-wrap break-words">
                      {msg.content || '[Media]'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveBookmark(msg.id);
                    }}
                    className="text-gray-400 hover:text-red-400 hover:bg-red-400/10 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 h-8 w-8"
                    title="Remove bookmark"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
                
                {msg.hasMedia && (
                  <div className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                    <span>📎</span>
                    <span>Contains media</span>
                  </div>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                    <span>🔗</span>
                    <span>{msg.links.length} {msg.links.length === 1 ? 'link' : 'links'}</span>
                  </div>
                )}

                <div className="text-xs text-primary mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  Click to jump to message
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
