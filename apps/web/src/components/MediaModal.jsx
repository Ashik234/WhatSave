import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, ExternalLink } from 'lucide-react';
import { useState, useEffect } from 'react';

function TextFilePreview({ url, filename }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(url)
      .then(res => res.text())
      .then(text => {
        setContent(text);
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to load file');
        setLoading(false);
      });
  }, [url]);

  if (loading) {
    return (
      <div className="w-[800px] h-[600px] bg-bg-sidebar rounded-lg flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-[800px] h-[600px] bg-bg-sidebar rounded-lg flex items-center justify-center">
        <div className="text-red-400">{error}</div>
      </div>
    );
  }

  // Detect file type for syntax highlighting hint
  const isJSON = filename.toLowerCase().endsWith('.json');
  const isXML = filename.toLowerCase().endsWith('.xml');
  const isCSV = filename.toLowerCase().endsWith('.csv');

  return (
    <div className="w-[90vw] max-w-[1000px] h-[85vh] bg-bg-sidebar rounded-lg overflow-hidden flex flex-col">
      <div className="bg-bg-header px-4 py-2 border-b border-gray-700">
        <div className="text-sm text-gray-400">
          {isJSON && 'JSON Document'}
          {isXML && 'XML Document'}
          {isCSV && 'CSV Data'}
          {!isJSON && !isXML && !isCSV && 'Text Document'}
        </div>
      </div>
      <pre className="flex-1 overflow-auto p-4 text-sm text-gray-200 font-mono whitespace-pre-wrap break-words">
        {content}
      </pre>
      <div className="bg-bg-header px-4 py-2 border-t border-gray-700 text-xs text-gray-500">
        {content.split('\n').length} lines • {content.length} characters
      </div>
    </div>
  );
}

export default function MediaModal({ media, onClose }) {
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  if (!media) return null;

  // Determine document type
  const isTextFile = /\.(txt|csv|json|xml|log|md)$/i.test(media.filename);
  const isPDF = media.type === 'pdf' || /\.pdf$/i.test(media.filename);
  const isOfficeDoc = /\.(doc|docx|xls|xlsx|ppt|pptx)$/i.test(media.filename);
  const isPreviewable = isPDF || isTextFile;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = media.url;
    link.download = media.filename;
    link.click();
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

  const openInNewTab = () => {
    window.open(media.url, '_blank');
  };

  return (
    <div 
      className="fixed inset-0 z-[99999] bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 bg-black/50 backdrop-blur-sm p-4 flex items-center justify-between z-10">
        <div className="text-white">
          <div className="font-medium">{media.filename}</div>
          <div className="text-sm text-gray-400">{media.type}</div>
        </div>
        <div className="flex items-center gap-2">
          {media.type === 'image' && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); handleZoomOut(); }}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
                title="Zoom Out"
              >
                <ZoomOut size={20} />
              </button>
              <span className="text-white text-sm min-w-[60px] text-center">{zoom}%</span>
              <button
                onClick={(e) => { e.stopPropagation(); handleZoomIn(); }}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
                title="Zoom In"
              >
                <ZoomIn size={20} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleRotate(); }}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
                title="Rotate"
              >
                <RotateCw size={20} />
              </button>
            </>
          )}
          {(isPDF || isTextFile) && (
            <button
              onClick={(e) => { e.stopPropagation(); openInNewTab(); }}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
              title="Open in New Tab"
            >
              <ExternalLink size={20} />
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); handleDownload(); }}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
            title="Download"
          >
            <Download size={20} />
          </button>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div 
        className="max-w-[90vw] max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {media.type === 'image' && (
          <img
            src={media.url}
            alt={media.filename}
            className="max-w-full max-h-[85vh] object-contain transition-transform duration-200"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
            }}
          />
        )}

        {media.type === 'video' && (
          <video
            src={media.url}
            controls
            autoPlay
            className="max-w-full max-h-[85vh]"
          >
            Your browser does not support the video tag.
          </video>
        )}

        {media.type === 'pdf' && (
          <iframe
            src={media.url}
            className="w-[90vw] h-[85vh] bg-white rounded-lg"
            title={media.filename}
          />
        )}

        {/* Text file preview */}
        {isTextFile && media.url && (
          <TextFilePreview url={media.url} filename={media.filename} />
        )}

        {/* Office documents - show message with download option */}
        {isOfficeDoc && (
          <div className="w-[600px] bg-bg-sidebar rounded-lg p-8 text-center">
            <FileText size={64} className="mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl text-gray-200 mb-2">{media.filename}</h3>
            <p className="text-gray-400 mb-6">
              Office documents cannot be previewed in the browser.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleDownload}
                className="px-6 py-3 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <Download size={20} />
                Download to View
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        Press ESC or click outside to close
      </div>
    </div>
  );
}
