export default function InfoDrawer({ open, onClose }) {
  return (
    <div className={`drawer ${open ? 'open' : ''}`} id="info-drawer">
      <div className="drawer-header">
        <button onClick={onClose}><i className="ph ph-arrow-left"></i></button>
        <h3>App Info</h3>
      </div>
      <div className="drawer-scroll">
        <div className="info-block">
          <h4>About Obsidian</h4>
          <p>Obsidian is a privacy-first WhatsApp chat viewer. It transforms exported <code className="inline-code">.txt</code> and <code className="inline-code">.zip</code> files into a clean, searchable, and responsive interface.</p>
        </div>

        <div className="info-block">
          <h4>Capabilities</h4>
          <ul className="feature-list">
            <li><i className="ph-fill ph-check-circle"></i> <strong>Client-side Parsing:</strong> Reads WhatsApp exports locally, including multiline messages.</li>
            <li><i className="ph-fill ph-check-circle"></i> <strong>Search + Navigation:</strong> Real-time search with highlighted matches and up/down result navigation.</li>
            <li><i className="ph-fill ph-check-circle"></i> <strong>Date Jump:</strong> Jump directly to a selected date from the chat menu.</li>
            <li><i className="ph-fill ph-check-circle"></i> <strong>Analytics:</strong> View message totals, media-omitted count, and per-sender share.</li>
            <li><i className="ph-fill ph-check-circle"></i> <strong>Theming:</strong> Toggle between Dark and Light modes.</li>
          </ul>
        </div>

        <div className="info-block">
          <h4>Limitations</h4>
          <ul className="feature-list warning">
            <li><i className="ph-fill ph-warning-circle"></i> <strong>Media:</strong> Exported media binaries are not rendered inline. Missing attachments are shown as <code className="inline-code">[Media omitted]</code>.</li>
            <li><i className="ph-fill ph-warning-circle"></i> <strong>Date Formats:</strong> Date jump relies on date markers present in export text and can vary by locale format.</li>
            <li><i className="ph-fill ph-warning-circle"></i> <strong>Voice Notes:</strong> Audio playback is not currently supported.</li>
          </ul>
        </div>

        <div className="info-block">
          <h4>How it Works</h4>
          <p>This tool uses the <strong>File Reader API</strong> to process your chat export entirely within your browser memory. No data is ever uploaded to a server.</p>
        </div>
        <div className="section-label">SOURCE AVAILABLE</div>
        <a href="https://github.com/parassharma2306/obsidian" target="_blank" rel="noopener noreferrer" className="repo-card">
          <i className="ph-fill ph-github-logo"></i>
          <div>
            <strong>View on GitHub</strong>
            <span>Star the repository</span>
          </div>
          <i className="ph ph-arrow-square-out"></i>
        </a>
      </div>
    </div>
  );
}
