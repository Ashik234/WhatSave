import { ArrowLeft } from 'lucide-react';

export default function StatsDrawer({ open, onClose, stats }) {
  const senderList = Object.entries(stats.senders || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>Analytics</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <div className="grid grid-cols-2 gap-3 mb-8">
          <div className="bg-bg-input p-5 rounded-xl text-center border border-gray-700">
            <span className="block text-[26px] text-primary font-light mb-1">{stats.total.toLocaleString()}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide">Messages</span>
          </div>
          <div className="bg-bg-input p-5 rounded-xl text-center border border-gray-700">
            <span className="block text-[26px] text-primary font-light mb-1">{stats.media.toLocaleString()}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide">Media</span>
          </div>
        </div>
        
        <div className="text-primary text-xs font-semibold mb-4">ACTIVITY BREAKDOWN</div>
        <div className="flex flex-col gap-4">
          {senderList.map(([name, count]) => {
            const pct = stats.total > 0 ? ((count / stats.total) * 100).toFixed(1) : '0.0';
            return (
              <div className="text-sm" key={name}>
                <div className="flex justify-between mb-1.5">
                  <span className="font-medium text-gray-200">{name}</span>
                  <span className="text-gray-400">{pct}% ({count})</span>
                </div>
                <div className="h-1.5 bg-bg-input rounded overflow-hidden">
                  <div 
                    className="h-full bg-primary rounded transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
