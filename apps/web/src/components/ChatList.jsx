import { Search } from 'lucide-react';

export default function ChatList({ onSelect, chats = [], onSelectChat, onDeleteChat }) {
  return (
    <div className="p-2.5 h-full overflow-y-auto flex flex-col">
      <div className="bg-bg-input py-2 px-3 rounded-lg flex items-center gap-3 mb-4 border-b border-transparent focus-within:border-primary">
        <Search size={20} className="text-gray-400" />
        <input 
          type="text" 
          placeholder="Search chats" 
          disabled 
          className="bg-transparent border-none flex-1 text-gray-200 outline-none"
        />
      </div>
      {chats.length === 0 ? (
        <div 
          className="flex gap-4 p-3 bg-transparent rounded-xl cursor-pointer transition-colors hover:bg-bg-header bg-bg-header items-center"
          onClick={onSelect}
        >
          <div className="w-12 h-12 rounded-full bg-gray-600 flex-shrink-0"></div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-base mb-1 whitespace-nowrap overflow-hidden text-ellipsis text-gray-200">
              Chat History
            </h4>
            <span className="text-sm text-gray-400">Active now</span>
          </div>
        </div>
      ) : (
        chats.map(chat => (
          <div key={chat.id} className="flex items-center justify-between gap-2 p-3 hover:bg-bg-header rounded-xl">
            <div
              className="flex gap-4 cursor-pointer flex-1"
              onClick={() => onSelectChat?.(chat)}
            >
              <div className="w-12 h-12 rounded-full bg-gray-600 flex-shrink-0"></div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-base mb-1 whitespace-nowrap overflow-hidden text-ellipsis text-gray-200">
                  {chat.chatName || 'Chat'}
                </h4>
                <span className="text-sm text-gray-400">
                  {chat.stats?.total ? `${chat.stats.total.toLocaleString()} msgs` : ''}
                </span>
              </div>
            </div>
            {onDeleteChat && (
              <button
                className="text-red-400 hover:text-red-500 text-sm"
                onClick={() => onDeleteChat(chat.id)}
              >
                Delete
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}
