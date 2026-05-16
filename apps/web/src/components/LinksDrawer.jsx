import { ArrowLeft, Link2, ExternalLink, Copy, Calendar } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function LinksDrawer({ open, onClose, messages, showToast }) {
  const [links, setLinks] = useState([]);
  const [filter, setFilter] = useState('all'); // all, today, week, month

  useEffect(() => {
    if (messages.length > 0) {
      extractLinks();
    }
  }, [messages]);

  const extractLinks = () => {
    const urlRegex = /(https?:\/\/[^\s<]+)/g;
    const extractedLinks = [];

    messages.forEach(msg => {
      if (msg.type === 'msg' && msg.content) {
        const urls = msg.content.match(urlRegex);
        if (urls) {
          urls.forEach(url => {
            extractedLinks.push({
              url: url,
              sender: msg.sender,
              time: msg.time,
              timestamp: msg.timestamp,
              isMe: msg.isMe,
              messageId: msg.id
            });
          });
        }
      }
    });

    setLinks(extractedLinks.reverse()); // Most recent first
  };

  const copyLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied');
    } catch {
      showToast('Could not copy link');
    }
  };

  const getDomain = (url) => {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return 'Invalid URL';
    }
  };

  const getFilteredLinks = () => {
    if (filter === 'all') return links;

    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    return links.filter(link => {
      if (!link.timestamp) return true;
      
      const diff = now - link.timestamp;
      
      if (filter === 'today') return diff < day;
      if (filter === 'week') return diff < 7 * day;
      if (filter === 'month') return diff < 30 * day;
      
      return true;
    });
  };

  const filteredLinks = getFilteredLinks();
  const uniqueDomains = [...new Set(links.map(l => getDomain(l.url)))].length;

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>Shared Links</h3>
      </div>
      
      <div className="p-5 overflow-y-auto flex-1">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-bg-input p-4 rounded-xl border border-gray-700 text-center">
            <div className="text-2xl font-light text-primary mb-1">{links.length}</div>
            <div className="text-xs text-gray-400 uppercase tracking-wide">Total Links</div>
          </div>
          <div className="bg-bg-input p-4 rounded-xl border border-gray-700 text-center">
            <div className="text-2xl font-light text-primary mb-1">{uniqueDomains}</div>
            <div className="text-xs text-gray-400 uppercase tracking-wide">Unique Domains</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-5 overflow-x-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-bg-input text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Links List */}
        {filteredLinks.length === 0 ? (
          <div className="text-center py-12">
            <Link2 size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">No links found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLinks.map((link, index) => (
              <div
                key={`${link.messageId}-${index}`}
                className="bg-bg-input border border-gray-700 rounded-xl p-4 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <Link2 size={18} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-200">
                        {getDomain(link.url)}
                      </span>
                      <span className="text-xs text-gray-500">•</span>
                      <span className="text-xs text-gray-400">{link.time}</span>
                    </div>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline break-all line-clamp-2"
                    >
                      {link.url}
                    </a>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-gray-500">
                        Shared by {link.isMe ? 'You' : link.sender}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => copyLink(link.url)}
                      className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                      title="Copy link"
                    >
                      <Copy size={16} className="text-gray-400" />
                    </button>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                      title="Open link"
                    >
                      <ExternalLink size={16} className="text-gray-400" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info */}
        {links.length > 0 && (
          <div className="mt-6 p-4 bg-bg-input rounded-lg border border-gray-700">
            <div className="text-gray-400 text-xs mb-2 uppercase tracking-wide">Info</div>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Links are extracted from all messages</li>
              <li>• Click to open in new tab</li>
              <li>• Use copy button to copy to clipboard</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
