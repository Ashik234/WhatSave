import { useState } from 'react';

export default function UploadPanel({ onLoad, showToast }) {
  const [displayName, setDisplayName] = useState('');
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
    }
  };

  const handleSubmit = () => {
    if (!file) {
      showToast('Please select a file');
      return;
    }
    if (!displayName.trim()) {
      showToast('Enter your display name');
      return;
    }
    onLoad(file, displayName.trim());
  };

  return (
    <div className="upload-state" id="upload-panel">
      <div className="brand-hero">
        <h2>Obsidian</h2>
        <span>WhatsApp Viewer</span>
      </div>

      <div className="input-wrapper">
        <label>Display Name</label>
        <input 
          type="text" 
          placeholder="Exact name in chat (e.g. Paras)"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>

      <div className={`drop-target ${fileName ? 'has-file' : ''}`}>
        <i className={fileName ? 'ph-fill ph-check-circle' : 'ph ph-file-arrow-up'}></i>
        <p>{fileName ? <><strong>{fileName}</strong><br /><span style={{ fontSize: '12px', opacity: 0.7 }}>Ready</span></> : <><strong>.txt</strong> or <strong>.zip</strong></>}</p>
        <input type="file" id="file-input" accept=".txt,.zip" hidden onChange={handleFileChange} />
        <button className="btn-secondary" onClick={() => document.getElementById('file-input').click()}>
          Browse
        </button>
      </div>

      <button className="btn-primary" onClick={handleSubmit}>Load Chat</button>
      
      <div className="privacy-pill">
        <i className="ph-fill ph-shield-check"></i> Processed 100% Locally
      </div>
    </div>
  );
}
