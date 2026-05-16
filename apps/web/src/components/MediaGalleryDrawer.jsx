import { useState } from 'react';
import { ArrowLeft, Grid3x3, Image, Video, X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MediaGalleryDrawer({ open, onClose, messages }) {
  const [filter, setFilter] = useState('all'); // all, images, videos
  const [slideshowIndex, setSlideshowIndex] = useState(null);

  // Extract all media from messages
  const allMedia = messages
    .filter(m => m.type === 'msg' && m.mediaFile && (m.mediaType === 'image' || m.mediaType === 'video'))
    .map(m => ({
      id: m.id,
      url: m.mediaFile.url,
      filename: m.mediaFile.filename,
      type: m.mediaType,
      sender: m.sender,
      time: m.time,
      timestamp: m.timestamp
    }));

  // Filter media based on selection
  const filteredMedia = filter === 'all' 
    ? allMedia 
    : allMedia.filter(m => m.type === filter.replace('s', '')); // 'images' -> 'image'

  const imageCount = allMedia.filter(m => m.type === 'image').length;
  const videoCount = allMedia.filter(m => m.type === 'video').length;

  const openSlideshow = (index) => {
    setSlideshowIndex(index);
  };

  const closeSlideshow = () => {
    setSlideshowIndex(null);
  };

  const nextMedia = () => {
    if (slideshowIndex !== null) {
      setSlideshowIndex((slideshowIndex + 1) % filteredMedia.length);
    }
  };

  const prevMedia = () => {
    if (slideshowIndex !== null) {
      setSlideshowIndex((slideshowIndex - 1 + filteredMedia.length) % filteredMedia.length);
    }
  };

  const downloadMedia = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  // Keyboard navigation for slideshow
  const handleKeyDown = (e) => {
    if (slideshowIndex === null) return;
    
    if (e.key === 'ArrowRight') nextMedia();
    else if (e.key === 'ArrowLeft') prevMedia();
    else if (e.key === 'Escape') closeSlideshow();
  };

  return (
    <>
      <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
          <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
            <ArrowLeft size={24} />
          </button>
          <div className="flex-1">
            <h3>Media Gallery</h3>
            <p className="text-xs text-gray-400 font-normal mt-1">
              {allMedia.length} items ({imageCount} images, {videoCount} videos)
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 p-4 border-b border-gray-700">
          <Button
            variant={filter === 'all' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setFilter('all')}
            className={filter === 'all' ? 'bg-primary text-white' : 'text-gray-400'}
          >
            <Grid3x3 size={16} className="mr-2" />
            All ({allMedia.length})
          </Button>
          <Button
            variant={filter === 'images' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setFilter('images')}
            className={filter === 'images' ? 'bg-primary text-white' : 'text-gray-400'}
          >
            <Image size={16} className="mr-2" />
            Images ({imageCount})
          </Button>
          <Button
            variant={filter === 'videos' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setFilter('videos')}
            className={filter === 'videos' ? 'bg-primary text-white' : 'text-gray-400'}
          >
            <Video size={16} className="mr-2" />
            Videos ({videoCount})
          </Button>
        </div>

        {/* Media Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredMedia.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 p-8">
              <Grid3x3 size={64} className="mb-4 opacity-30" />
              <h4 className="text-lg text-gray-300 mb-2">No Media Found</h4>
              <p className="text-sm">
                This chat doesn't contain any {filter === 'all' ? 'media files' : filter}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredMedia.map((media, index) => (
                <div
                  key={media.id}
                  className="relative aspect-square bg-bg-input rounded-lg overflow-hidden cursor-pointer group border border-gray-700 hover:border-primary transition-colors"
                  onClick={() => openSlideshow(index)}
                >
                  {media.type === 'image' ? (
                    <img
                      src={media.url}
                      alt={media.filename}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="relative w-full h-full">
                      <video
                        src={media.url}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Video size={32} className="text-white" />
                      </div>
                    </div>
                  )}
                  
                  {/* Overlay info */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 left-0 right-0 p-2">
                      <p className="text-xs text-white font-medium truncate">{media.sender}</p>
                      <p className="text-xs text-gray-300">{media.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Slideshow Modal */}
      {slideshowIndex !== null && filteredMedia[slideshowIndex] && (
        <div
          className="fixed inset-0 bg-black/95 z-[9999] flex items-center justify-center"
          onClick={closeSlideshow}
          onKeyDown={handleKeyDown}
          tabIndex={0}
        >
          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={closeSlideshow}
            className="absolute top-4 right-4 text-white hover:bg-white/10 z-10"
          >
            <X size={24} />
          </Button>

          {/* Download button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              downloadMedia(filteredMedia[slideshowIndex].url, filteredMedia[slideshowIndex].filename);
            }}
            className="absolute top-4 right-16 text-white hover:bg-white/10 z-10"
          >
            <Download size={24} />
          </Button>

          {/* Previous button */}
          {filteredMedia.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                prevMedia();
              }}
              className="absolute left-4 text-white hover:bg-white/10 p-3 h-12 w-12"
            >
              <ChevronLeft size={32} />
            </Button>
          )}

          {/* Media content */}
          <div className="max-w-[90vw] max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            {filteredMedia[slideshowIndex].type === 'image' ? (
              <img
                src={filteredMedia[slideshowIndex].url}
                alt={filteredMedia[slideshowIndex].filename}
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
              />
            ) : (
              <video
                src={filteredMedia[slideshowIndex].url}
                controls
                autoPlay
                className="max-w-full max-h-[80vh] rounded-lg"
              />
            )}
            
            {/* Media info */}
            <div className="mt-4 text-center text-white">
              <p className="text-sm font-medium">{filteredMedia[slideshowIndex].sender}</p>
              <p className="text-xs text-gray-400 mt-1">{filteredMedia[slideshowIndex].time}</p>
              <p className="text-xs text-gray-500 mt-1">
                {slideshowIndex + 1} / {filteredMedia.length}
              </p>
            </div>
          </div>

          {/* Next button */}
          {filteredMedia.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                nextMedia();
              }}
              className="absolute right-4 text-white hover:bg-white/10 p-3 h-12 w-12"
            >
              <ChevronRight size={32} />
            </Button>
          )}

          {/* Keyboard hint */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-gray-400 text-xs">
            Use arrow keys to navigate • ESC to close
          </div>
        </div>
      )}
    </>
  );
}
