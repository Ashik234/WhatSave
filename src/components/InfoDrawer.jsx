import { ArrowLeft, CheckCircle, AlertCircle, Github, ExternalLink } from 'lucide-react';

export default function InfoDrawer({ open, onClose }) {
  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>App Info</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">About Obsidian</h4>
          <p className="text-sm text-gray-400 leading-relaxed">
            Obsidian is a privacy-first WhatsApp chat viewer. It transforms exported <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">txt</code> and <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">.zip</code> files into a clean, searchable, and responsive interface.
          </p>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Capabilities</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Client-side Parsing:</strong> Reads WhatsApp exports locally, including multiline messages.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Search + Navigation:</strong> Real-time search with highlighted matches and up/down result navigation.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Date Jump:</strong> Jump directly to a selected date from the chat menu.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Analytics:</strong> View message totals, media-omitted count, and per-sender share.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Theming:</strong> Toggle between Dark and Light modes.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Limitations</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Media:</strong> Exported media binaries are not rendered inline. Missing attachments are shown as <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">[Media omitted]</code>.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Date Formats:</strong> Date jump relies on date markers present in export text and can vary by locale format.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Voice Notes:</strong> Audio playback is not currently supported.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">How it Works</h4>
          <p className="text-sm text-gray-400 leading-relaxed">
            This tool uses the <strong>File Reader API</strong> to process your chat export entirely within your browser memory. No data is ever uploaded to a server.
          </p>
        </div>

        <div className="text-primary text-xs font-semibold mb-4">SOURCE AVAILABLE</div>
        <a 
          href="https://github.com/Ashik234/whatsapp-chat-viewer" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex items-center gap-4 bg-bg-input p-4 rounded-xl border border-gray-700 no-underline text-gray-200 transition-all hover:border-primary hover:bg-primary/5"
        >
          <Github size={32} className="text-gray-200" />
          <div className="flex flex-col flex-1">
            <strong>View on GitHub</strong>
            <span className="text-xs text-gray-400">Star the repository</span>
          </div>
          <ExternalLink size={20} className="text-gray-400 ml-auto" />
        </a>
      </div>
    </div>
  );
}
