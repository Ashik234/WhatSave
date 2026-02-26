import { ArrowLeft, Camera, Copy, ShieldCheck } from 'lucide-react';

export default function ProfileDrawer({ open, onClose, profileImage, onImageChange, showToast }) {
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onImageChange(url);
    }
  };

  const copyUPI = async () => {
    try {
      await navigator.clipboard.writeText('paras2326@fam');
      showToast('UPI ID copied');
    } catch {
      showToast('Could not copy UPI ID');
    }
  };

  return (
    <div className={`absolute top-0 left-0 w-full h-full bg-bg-sidebar transition-transform duration-[350ms] ease-[cubic-bezier(0.19,1,0.22,1)] z-[300] flex flex-col ${
      open ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="h-[110px] bg-bg-header flex items-end p-5 text-lg font-medium gap-5 border-b border-gray-700">
        <button onClick={onClose} className="bg-transparent border-none text-gray-200 text-2xl cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <h3>Profile</h3>
      </div>
      <div className="p-5 overflow-y-auto flex-1">
        <div className="text-center mb-8">
          <div 
            className="w-[200px] h-[200px] mx-auto mb-5 relative cursor-pointer rounded-full overflow-hidden group"
            onClick={() => document.getElementById('pfp-upload').click()}
          >
            <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-4xl opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera size={40} />
            </div>
          </div>
          <input type="file" id="pfp-upload" hidden accept="image/*" onChange={handleImageUpload} />
          <h2 className="text-2xl font-light mb-2 text-gray-200">Paras Sharma</h2>
          <p className="text-gray-400">Human before all else.</p>
        </div>

        <div className="text-primary text-xs font-semibold mb-4 mt-8">SUPPORT DEVELOPMENT</div>
        <div className="bg-bg-header p-5 rounded-xl border border-gray-700 text-center">
          <p className="mb-4 text-gray-400 text-sm">If you like this tool, consider buying me a coffee.</p>
          <div className="bg-bg-input p-3 rounded-lg flex justify-between items-center font-mono mb-5 text-sm">
            <span className="text-gray-200">paras2326@fam</span>
            <button onClick={copyUPI} className="bg-transparent border-none text-primary cursor-pointer">
              <Copy size={18} />
            </button>
          </div>
          <div className="bg-white p-4 rounded-lg inline-block">
            <img 
              src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=upi://pay?pa=paras2326@fam&pn=Paras%20Sharma&cu=INR" 
              alt="UPI QR" 
              className="block w-40 h-40"
            />
          </div>
          <p className="mt-2.5 text-xs text-primary flex items-center justify-center gap-1.5 opacity-80">
            <ShieldCheck size={14} fill="currentColor" /> Verified UPI
          </p>
        </div>
      </div>
    </div>
  );
}
