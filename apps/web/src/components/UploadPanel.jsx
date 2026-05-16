import { useState } from 'react';
import { FileUp, CheckCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Logo from './Logo';

export default function UploadPanel({ onLoad, showToast }) {
  const [displayName, setDisplayName] = useState('');
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      const fileExt = droppedFile.name.split('.').pop().toLowerCase();
      if (fileExt === 'txt' || fileExt === 'zip') {
        setFile(droppedFile);
        setFileName(droppedFile.name);
      } else {
        showToast('Please drop a .txt or .zip file');
      }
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
      <div className="text-center mb-2 flex flex-col items-center gap-3">
        <Logo size={64} />
        <div>
          <h2 className="font-light text-3xl text-gray-200">WhatSave</h2>
          <span className="text-xs text-primary uppercase tracking-[1.5px] font-semibold">WhatsApp Viewer</span>
        </div>
      </div>

      <div>
        <label className="block text-primary text-xs font-semibold mb-2 ml-1">Display Name</label>
        <input 
          type="text" 
          placeholder="Exact name in chat (e.g. John)"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full py-3 px-4 bg-bg-input border border-gray-700 rounded-xl text-gray-200 transition-colors focus:border-primary focus:outline-none"
        />
      </div>

      <div 
        className={`border-2 border-dashed rounded-2xl p-10 text-center text-gray-400 transition-all cursor-pointer flex-1 flex flex-col justify-center items-center ${
          isDragging 
            ? 'border-primary bg-primary/20 scale-[1.02]' 
            : fileName 
              ? 'border-primary bg-primary/10' 
              : 'border-gray-700 hover:border-primary hover:bg-primary/5'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {fileName ? (
          <CheckCircle size={48} className="mb-4 text-primary" />
        ) : (
          <FileUp size={48} className={`mb-4 transition-all ${isDragging ? 'text-primary scale-110' : 'text-gray-500'}`} />
        )}
        <p className="text-gray-400">
          {fileName ? (
            <>
              <strong className="text-gray-200">{fileName}</strong>
              <br />
              <span className="text-xs opacity-70">Ready</span>
            </>
          ) : isDragging ? (
            <strong className="text-primary">Drop file here</strong>
          ) : (
            <>
              Drop <strong>.txt</strong> or <strong>.zip</strong>
            </>
          )}
        </p>
        <input type="file" id="file-input" accept=".txt,.zip" hidden onChange={handleFileChange} />
        <Button 
          variant="secondary"
          onClick={() => document.getElementById('file-input').click()}
        >
          Browse
        </Button>
      </div>

      <Button className="w-full" onClick={handleSubmit}>Load Chat</Button>
      
      <div className="bg-primary/10 text-primary py-2.5 px-3 rounded-lg text-xs text-center flex items-center justify-center gap-2 font-medium">
        <ShieldCheck size={16} fill="currentColor" /> Processed 100% Locally
      </div>
    </div>
  );
}
