import { X, Download, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';
import { useState } from 'react';

export default function MediaModal({ media, onClose }) {
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  if (!media) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = media.url;
    link.download = media.filename;
    link.click();
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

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
      </div>

      {/* Instructions */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        Press ESC or click outside to close
      </div>
    </div>
  );
}
