import { ArrowLeft, Type, Link, Palette, MessageSquare, Baseline } from 'lucide-react';
import ThemeSelector from './ThemeSelector';
import { bubbleStyles } from '../config/bubbleStyles';
import { fontFamilies } from '../config/fontFamilies';

export default function SettingsDrawer({ open, onClose, fontSize, onFontSizeChange, showLinkPreviews, onLinkPreviewsChange, currentScheme, onSchemeChange, availableSchemes, bubbleStyle, onBubbleStyleChange, fontFamily, onFontFamilyChange }) {
  const fontSizes = [
    { label: 'Small', value: 12 },
    { label: 'Medium', value: 14 },
    { label: 'Large', value: 16 },
    { label: 'Extra Large', value: 18 },
    { label: 'Huge', value: 20 },
  ];

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>Settings</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        {/* Color Scheme Section */}
        <div className="mb-6 pb-6 border-b border-gray-700">
          <div className="flex items-center gap-2 mb-4">
            <Palette size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Color Scheme</h4>
          </div>
          
          <div className="mb-3">
            <div className="text-gray-400 text-sm mb-4">Choose your preferred theme</div>
            <ThemeSelector
              currentScheme={currentScheme}
              onSchemeChange={onSchemeChange}
              availableSchemes={availableSchemes}
            />
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Type size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Font Size</h4>
          </div>
          
          {/* Font Size Slider */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-3">
              <span className="text-gray-400 text-sm">Adjust text size</span>
              <span className="text-primary font-semibold">{fontSize}px</span>
            </div>
            <input
              type="range"
              min="10"
              max="24"
              value={fontSize}
              onChange={(e) => onFontSizeChange(parseInt(e.target.value))}
              className="w-full h-2 bg-bg-input rounded-lg appearance-none cursor-pointer slider"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-2">
              <span>10px</span>
              <span>24px</span>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="grid grid-cols-2 gap-2">
            {fontSizes.map((size) => (
              <button
                key={size.value}
                onClick={() => onFontSizeChange(size.value)}
                className={`py-3 px-4 rounded-lg border transition-all ${
                  fontSize === size.value
                    ? 'bg-primary/20 border-primary text-primary'
                    : 'bg-bg-input border-gray-700 text-gray-300 hover:border-primary/50'
                }`}
              >
                <div className="text-sm font-medium">{size.label}</div>
                <div className="text-xs opacity-70">{size.value}px</div>
              </button>
            ))}
          </div>

          {/* Preview */}
          <div className="mt-6 p-4 bg-bg-input rounded-lg border border-gray-700">
            <div className="text-gray-400 text-xs mb-2 uppercase tracking-wide">Preview</div>
            <div className="bg-msg-out rounded-lg p-3 max-w-[80%]" style={{ fontSize: `${fontSize}px` }}>
              <div className="text-gray-200">This is how your messages will look</div>
              <div className="text-xs text-gray-400 mt-1">10:30 AM</div>
            </div>
          </div>
        </div>

        {/* Font Family Section */}
        <div className="mb-6 pb-6 border-b border-gray-700">
          <div className="flex items-center gap-2 mb-4">
            <Baseline size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Font Family</h4>
          </div>

          <div className="text-gray-400 text-sm mb-4">Choose a typeface for messages and UI</div>

          <div className="grid grid-cols-2 gap-2">
            {Object.entries(fontFamilies).map(([key, font]) => (
              <button
                key={key}
                onClick={() => onFontFamilyChange(key)}
                className={`p-3 rounded-lg border transition-all text-left ${
                  fontFamily === key
                    ? 'bg-primary/20 border-primary'
                    : 'bg-bg-input border-gray-700 hover:border-primary/50'
                }`}
                style={{ fontFamily: font.stack }}
              >
                <div className="text-sm font-medium text-gray-200">{font.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">{font.description}</div>
                <div className="text-xs text-gray-300 mt-2 truncate">The quick brown fox</div>
              </button>
            ))}
          </div>
        </div>

        {/* Link Previews Toggle */}
        <div className="mb-6 pb-6 border-b border-gray-700">
          <div className="flex items-center gap-2 mb-4">
            <Link size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Link Previews</h4>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-bg-input rounded-lg border border-gray-700">
            <div>
              <div className="text-sm text-gray-200 mb-1">Show Link Previews</div>
              <div className="text-xs text-gray-400">Display rich previews for shared links</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={showLinkPreviews}
                onChange={(e) => onLinkPreviewsChange(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        </div>

        {/* Bubble Style Section */}
        <div className="mb-6 pb-6 border-b border-gray-700">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare size={20} className="text-primary" />
            <h4 className="text-primary text-sm font-semibold uppercase tracking-wide">Message Bubbles</h4>
          </div>
          
          <div className="text-gray-400 text-sm mb-4">Choose your bubble style</div>
          
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(bubbleStyles).map(([key, style]) => (
              <button
                key={key}
                onClick={() => onBubbleStyleChange(key)}
                className={`p-3 rounded-lg border transition-all text-left ${
                  bubbleStyle === key
                    ? 'bg-primary/20 border-primary'
                    : 'bg-bg-input border-gray-700 hover:border-primary/50'
                }`}
              >
                <div className="text-sm font-medium text-gray-200 mb-1">{style.name}</div>
                <div className="text-xs text-gray-400 mb-3">{style.description}</div>
                
                {/* Visual Preview */}
                <div className="space-y-1.5">
                  <div className="flex justify-end">
                    <div 
                      className="bg-msg-out text-gray-200 text-[10px] px-2 py-1 max-w-[70%]"
                      style={style.outgoing}
                    >
                      Outgoing
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div 
                      className="bg-msg-in text-gray-200 text-[10px] px-2 py-1 max-w-[70%]"
                      style={style.incoming}
                    >
                      Incoming
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-gray-500 text-center mt-8">
          Settings are saved automatically
        </div>
      </div>
    </div>
  );
}
