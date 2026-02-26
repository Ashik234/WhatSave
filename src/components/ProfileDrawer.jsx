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
    <div className={`drawer ${open ? 'open' : ''}`} id="profile-drawer">
      <div className="drawer-header">
        <button onClick={onClose}><i className="ph ph-arrow-left"></i></button>
        <h3>Profile</h3>
      </div>
      <div className="drawer-scroll">
        <div className="profile-hero">
          <div className="large-avatar" onClick={() => document.getElementById('pfp-upload').click()}>
            <img src={profileImage} alt="Profile" />
            <div className="overlay"><i className="ph ph-camera"></i></div>
          </div>
          <input type="file" id="pfp-upload" hidden accept="image/*" onChange={handleImageUpload} />
          <h2>Paras Sharma</h2>
          <p>Human before all else.</p>
        </div>

        <div className="section-label">SUPPORT DEVELOPMENT</div>
        <div className="support-card">
          <p className="support-text">If you like this tool, consider buying me a coffee.</p>
          <div className="upi-display">
            <span>paras2326@fam</span>
            <button onClick={copyUPI}><i className="ph ph-copy"></i></button>
          </div>
          <div className="qr-frame">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=upi://pay?pa=paras2326@fam&pn=Paras%20Sharma&cu=INR" alt="UPI QR" />
          </div>
          <p className="secure-badge"><i className="ph-fill ph-shield-check"></i> Verified UPI</p>
        </div>
      </div>
    </div>
  );
}
