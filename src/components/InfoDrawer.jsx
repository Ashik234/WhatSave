import { CheckCircle, AlertCircle, Github, ExternalLink } from 'lucide-react';
import { ArrowLeftIcon } from '@/components/ui/arrow-left';
import { Button } from '@/components/ui/button';

export default function InfoDrawer({ open, onClose }) {
  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose} 
          className="text-gray-200 hover:text-gray-100"
        >
          <ArrowLeftIcon size={24} />
        </Button>
        <h3>App Info</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">About Whatsapp Chat Viewer</h4>
          <p className="text-sm text-gray-400 leading-relaxed">
            Whatsapp Chat Viewer is a privacy-first WhatsApp chat viewer. It transforms exported <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">.txt</code> and <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">.zip</code> files into a clean, searchable, and responsive interface with modern UI components and smooth animations.
          </p>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Core Features</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Client-side Parsing:</strong> Reads WhatsApp exports locally, including multiline messages and media files.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Media Support:</strong> View images, videos, PDFs, and file attachments directly in the chat with full-screen modal support.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Search + Navigation:</strong> Real-time search with highlighted matches and up/down result navigation.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Copy Messages:</strong> Hover over any message to reveal a copy button for quick clipboard access.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Date Jump:</strong> Jump directly to a selected date from the chat menu or use the date filter.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Smart Scrolling:</strong> Auto-scrolls to latest messages on load with a scroll-to-top button for easy navigation.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Advanced Features</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Analytics Dashboard:</strong> View message totals, media count, and per-sender statistics with visual breakdowns.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Link Management:</strong> Extract and view all shared links from the conversation in one place.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Link Previews:</strong> Toggle automatic link preview cards for shared URLs (can be disabled in settings).</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Date Range Filter:</strong> Filter messages by custom date ranges to focus on specific time periods.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Media-Only Filter:</strong> View only messages containing media attachments.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Drag & Drop Upload:</strong> Simply drag and drop your chat export file to load it instantly.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Customizable UI:</strong> Adjust font size and toggle between dark/light themes for comfortable viewing.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Modern UI Components</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Shadcn/UI:</strong> Built with accessible, customizable components from shadcn/ui library.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Animated Icons:</strong> Smooth, delightful icon animations powered by Lucide Animated.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span><strong>Responsive Design:</strong> Fully optimized for mobile, tablet, and desktop viewing.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Limitations</h4>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Media Files:</strong> Only media included in .zip exports can be displayed. Text-only exports show <code className="bg-bg-input px-1.5 py-0.5 rounded font-mono text-xs text-gray-200">&lt;Media omitted&gt;</code>.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Date Formats:</strong> Date parsing relies on WhatsApp's export format and may vary by locale.</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <AlertCircle size={18} className="text-yellow-500 mt-0.5 flex-shrink-0" />
              <span><strong>Voice Notes:</strong> Audio playback is not currently supported.</span>
            </li>
          </ul>
        </div>

        <div className="mb-6">
          <h4 className="text-primary text-sm mb-2.5 font-semibold uppercase tracking-wide">Privacy & Security</h4>
          <p className="text-sm text-gray-400 leading-relaxed mb-2">
            This tool uses the <strong>File Reader API</strong> to process your chat export entirely within your browser memory. 
          </p>
          <ul className="list-none flex flex-col gap-2">
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span>No data is ever uploaded to any server</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span>All processing happens locally in your browser</span>
            </li>
            <li className="flex items-start gap-2.5 text-gray-200 text-sm leading-relaxed">
              <CheckCircle size={18} className="text-primary mt-0.5 flex-shrink-0" />
              <span>Your chat data never leaves your device</span>
            </li>
          </ul>
        </div>

        <div className="text-primary text-xs font-semibold mb-4">OPEN SOURCE</div>
        <a 
          href="https://github.com/Ashik234/whatsapp-chat-viewer" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex items-center gap-4 bg-bg-input p-4 rounded-xl border border-gray-700 no-underline text-gray-200 transition-all hover:border-primary hover:bg-primary/5"
        >
          <Github size={32} className="text-gray-200" />
          <div className="flex flex-col flex-1">
            <strong>View on GitHub</strong>
            <span className="text-xs text-gray-400">Star the repository and contribute</span>
          </div>
          <ExternalLink size={20} className="text-gray-400 ml-auto" />
        </a>
      </div>
    </div>
  );
}
