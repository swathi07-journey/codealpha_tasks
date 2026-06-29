import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import Button from '../components/Button';
import { Loader2 } from 'lucide-react';
import avatar1 from '../assets/avatar1.png';
import avatar2 from '../assets/avatar2.png';
import avatar3 from '../assets/avatar3.png';
import avatar4 from '../assets/avatar4.png';
import './Onboarding.css';

const DEFAULT_AVATARS = [avatar1, avatar2, avatar3, avatar4];

const Onboarding = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { updateProfile } = useAppContext();

  const [username, setUsername]           = useState(location.state?.username || '');
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0]);
  const [baseDescription, setBaseDescription] = useState('A 3D Pixar style character');
  const [isAvatarLoading, setIsAvatarLoading] = useState(false);
  const [isSaving, setIsSaving]           = useState(false);
  const [errorMsg, setErrorMsg]           = useState('');

  const handleStart = async () => {
    const finalName = username.trim() || 'Awesome Developer';
    setIsSaving(true);
    setErrorMsg('');
    try {
      await updateProfile(finalName, selectedAvatar, baseDescription);
      navigate('/');
    } catch (err) {
      setErrorMsg(err.message || 'Could not save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="onboarding-container animate-fade-in">
      <div className="onboarding-header">
        <h1>Welcome to DevTech</h1>
      </div>

      <div className="avatar-preview-container" style={{ position: 'relative', width: 'fit-content', margin: '0 auto 32px' }}>
        <div className="avatar-preview-wrapper" style={{ width: 140, height: 140, margin: '0 auto' }}>
          <img
            src={selectedAvatar}
            alt="Selected Avatar"
            className={`avatar-preview glass-card ${isAvatarLoading ? 'loading' : ''}`}
            onLoad={() => setIsAvatarLoading(false)}
            onError={(e) => { setIsAvatarLoading(false); e.target.src = DEFAULT_AVATARS[0]; }}
          />
          {isAvatarLoading && (
            <div className="avatar-loading-overlay">
              <Loader2 className="spin" size={24} color="var(--primary)" />
            </div>
          )}
        </div>
      </div>

      <div className="input-group" style={{ marginBottom: '24px' }}>
        <label>Your Name</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="e.g. Smith Jonathan"
          className="dark-input"
          disabled={isSaving}
        />
      </div>

      <div className="avatar-selection">
        <label className="section-label">Choose your avatar</label>
        <div className="avatar-grid glass-card">
          {DEFAULT_AVATARS.map((url, idx) => (
            <div
              key={idx}
              className={`avatar-option ${selectedAvatar === url ? 'selected' : ''}`}
              onClick={() => {
                setSelectedAvatar(url);
                setBaseDescription('A 3D Pixar style character');
                setIsAvatarLoading(true);
              }}
            >
              <img src={url} alt={`Avatar ${idx}`} />
            </div>
          ))}
        </div>
      </div>

      <Button onClick={handleStart} variant="primary" disabled={isSaving}>
        {isSaving
          ? <><Loader2 size={16} className="spin" style={{ marginRight: 8 }} />Saving…</>
          : 'Get Started'
        }
      </Button>

      {errorMsg && (
        <p className="error-text" style={{ marginTop: '12px', textAlign: 'center', color: 'var(--danger)', marginBottom: '16px' }}>
          {errorMsg}
        </p>
      )}
    </div>
  );
};

export default Onboarding;
