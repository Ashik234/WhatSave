import { useEffect, useState } from 'react';

export default function Loader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setTimeout(() => setProgress(100), 100);
  }, []);

  return (
    <div id="loader">
      <div className="loader-content">
        <i className="ph-fill ph-whatsapp-logo" style={{ fontSize: '64px', color: '#00a884' }}></i>
        <div className="progress-bar">
          <div className="fill" style={{ width: `${progress}%` }}></div>
        </div>
        <p><i className="ph-fill ph-lock-key"></i> End-to-end encrypted</p>
      </div>
    </div>
  );
}
