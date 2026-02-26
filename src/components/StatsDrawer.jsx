export default function StatsDrawer({ open, onClose, stats }) {
  const senderList = Object.entries(stats.senders || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className={`drawer ${open ? 'open' : ''}`} id="stats-drawer">
      <div className="drawer-header">
        <button onClick={onClose}><i className="ph ph-arrow-left"></i></button>
        <h3>Analytics</h3>
      </div>
      <div className="drawer-scroll">
        <div className="stats-overview">
          <div className="stat-box">
            <span className="val">{stats.total.toLocaleString()}</span>
            <span className="label">Messages</span>
          </div>
          <div className="stat-box">
            <span className="val">{stats.media.toLocaleString()}</span>
            <span className="label">Media</span>
          </div>
        </div>
        
        <div className="section-label">ACTIVITY BREAKDOWN</div>
        <div className="stats-list">
          {senderList.map(([name, count]) => {
            const pct = stats.total > 0 ? ((count / stats.total) * 100).toFixed(1) : '0.0';
            return (
              <div className="stat-row" key={name}>
                <div className="stat-header">
                  <span className="stat-name">{name}</span>
                  <span className="stat-pct">{pct}% ({count})</span>
                </div>
                <div className="progress-bg">
                  <div className="progress-val" style={{ width: `${pct}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
