import { useState } from 'react';
import { FileUp, CheckCircle, ShieldCheck } from 'lucide-react';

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
    <div className="h-full flex flex-col p-8 gap-5 overflow-y-auto">
      <div className="text-center mb-2">
        <h2 className="font-light text-3xl text-gray-200">Obsidian</h2>
        <span className="text-xs text-primary uppercase tracking-[1.5px] font-semibold">WhatsApp Viewer</span>
      </div>

      <div>
        <label className="block text-primary text-xs font-semibold mb-2 ml-1">Display Name</label>
        <input 
          type="text" 
          placeholder="Exact name in chat (e.g. Paras)"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full py-3 px-4 bg-bg-input border border-gray-700 rounded-xl text-gray-200 transition-colors focus:border-primary focus:outline-none"
        />
      </div>

      <div 
        className={`border-2 border-dashed rounded-2xl p-10 text-center text-gray-400 transition-all cursor-pointer flex-1 flex flex-col justify-center items-center ${
          fileName ? 'border-primary bg-primary/10' : 'border-gray-700 hover:border-primary hover:bg-primary/5'
        }`}
      >
        {fileName ? (
          <CheckCircle size={48} className="mb-4 text-primary" />
        ) : (
          <FileUp size={48} className="mb-4 text-gray-500" />
        )}
        <p className="text-gray-400">
          {fileName ? (
            <>
              <strong className="text-gray-200">{fileName}</strong>
              <br />
              <span className="text-xs opacity-70">Ready</span>
            </>
          ) : (
            <>
              Drop <strong>.txt</strong> or <strong>.zip</strong>
            </>
          )}
        </p>
        <input type="file" id="file-input" accept=".txt,.zip" hidden onChange={handleFileChange} />
        <button 
          className="btn-secondary"
          onClick={() => document.getElementById('file-input').click()}
        >
          Browse
        </button>
      </div>

      <button className="btn-primary" onClick={handleSubmit}>Load Chat</button>
      
      <div className="bg-primary/10 text-primary py-2.5 px-3 rounded-lg text-xs text-center flex items-center justify-center gap-2 font-medium">
        <ShieldCheck size={16} fill="currentColor" /> Processed 100% Locally
      </div>
    </div>
  );
}
