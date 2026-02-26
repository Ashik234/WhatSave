import { useEffect, useState } from 'react';
import { MessageCircle, Lock } from 'lucide-react';

export default function Loader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setTimeout(() => setProgress(100), 100);
  }, []);

  return (
    <div className="fixed inset-0 z-[5000] bg-bg-main flex items-center justify-center transition-opacity duration-500">
      <div className="w-full max-w-[320px] px-6 flex flex-col items-center gap-3.5 text-gray-400 text-center">
        <MessageCircle size={64} className="text-primary" fill="currentColor" />
        <div className="w-full h-1 bg-gray-500/20 rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs tracking-wide inline-flex items-center gap-1.5">
          <Lock size={14} fill="currentColor" /> End-to-end encrypted
        </p>
      </div>
    </div>
  );
}
