import { useState, useEffect } from 'react';
import { ExternalLink, Loader, Globe } from 'lucide-react';

export default function LinkPreview({ url }) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchPreview();
  }, [url]);

  const fetchPreview = async () => {
    try {
      setLoading(true);
      setError(false);

      const domain = new URL(url).hostname.replace('www.', '');
      
      // Try to fetch metadata using a CORS proxy
      try {
        const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
        const data = await response.json();
        
        if (data.contents) {
          const parser = new DOMParser();
          const doc = parser.parseFromString(data.contents, 'text/html');
          
          // Extract Open Graph metadata
          const ogTitle = doc.querySelector('meta[property="og:title"]')?.content;
          const ogDescription = doc.querySelector('meta[property="og:description"]')?.content;
          const ogImage = doc.querySelector('meta[property="og:image"]')?.content;
          
          // Fallback to regular meta tags
          const title = ogTitle || doc.querySelector('title')?.textContent || domain;
          const description = ogDescription || 
                            doc.querySelector('meta[name="description"]')?.content || 
                            url;
          const image = ogImage;

          setPreview({
            title: title.substring(0, 100),
            description: description.substring(0, 150),
            domain: domain,
            url: url,
            image: image
          });
        } else {
          throw new Error('No content');
        }
      } catch (fetchError) {
        // Fallback to basic preview
        setPreview({
          title: domain,
          description: url,
          domain: domain,
          url: url
        });
      }
      
      setLoading(false);
    } catch (err) {
      setError(true);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-2 mb-1 p-3 bg-black/10 rounded-lg border border-gray-700/50 flex items-center gap-2">
        <Loader size={16} className="text-gray-400 animate-spin" />
        <span className="text-xs text-gray-400">Loading preview...</span>
      </div>
    );
  }

  if (error || !preview) {
    return null;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 mb-1 block no-underline"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bg-black/10 rounded-lg border border-gray-700/50 overflow-hidden hover:bg-black/20 transition-colors cursor-pointer">
        {preview.image && (
          <div className="w-full h-40 bg-gray-800 overflow-hidden">
            <img 
              src={preview.image} 
              alt={preview.title}
              className="w-full h-full object-cover"
              onError={(e) => e.target.style.display = 'none'}
            />
          </div>
        )}
        <div className="p-3">
          <div className="flex items-start gap-3">
            {!preview.image && (
              <div className="w-10 h-10 bg-gray-700 rounded flex items-center justify-center flex-shrink-0">
                <Globe size={20} className="text-gray-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-200 mb-1 line-clamp-2">
                {preview.title}
              </div>
              <div className="text-xs text-gray-400 mb-2 line-clamp-2">
                {preview.description}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <ExternalLink size={12} />
                <span className="truncate">{preview.domain}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </a>
  );
}
