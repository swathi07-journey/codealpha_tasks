import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Award, Flame, Grid, LogOut, X, Trash2, User as UserIcon, Bell, Shield, Smartphone, ChevronRight, Bookmark, Edit3 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

const ProfileScreen = () => {
  const { user, xp, streak, quotes, logout, deleteQuote, savedQuotes, toggleSave, updateUser } = useAppContext();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [activeTab, setActiveTab] = useState('mine'); // 'mine' | 'saved'
  const lastTapRef = useRef({});

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const myQuotes = quotes.filter(q => q.username === user?.username);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ padding: '1rem', paddingTop: '2rem', paddingBottom: '80px', position: 'relative' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem' }}>Profile</h2>
        <button 
          onClick={() => setShowSettings(true)}
          style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
        >
          <Settings size={24} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', border: '3px solid var(--accent-pink)' }}>
          🦄
        </div>
        <div>
          <h3 style={{ fontSize: '1.3rem' }}>{user?.username || 'Guest'}</h3>
          <p style={{ color: 'var(--accent-pink)', fontWeight: '500' }}>
            Level {Math.floor(xp / 100) + 1} Wordsmith
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <div className="glass" style={{ flex: 1, padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Flame size={24} color="var(--accent-orange)" style={{ marginBottom: '0.5rem' }} />
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{streak}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Day Streak</span>
        </div>
        <div className="glass" style={{ flex: 1, padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Award size={24} color="var(--accent-purple)" style={{ marginBottom: '0.5rem' }} />
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{xp}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>XP Points</span>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.2rem', background: 'rgba(255,255,255,0.05)', borderRadius: '14px', padding: '4px' }}>
        {[{ id: 'mine', icon: <Grid size={16} />, label: `My Quotes (${myQuotes.length})` }, { id: 'saved', icon: <Bookmark size={16} />, label: `Saved (${savedQuotes.length})` }].map(tab => (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1, padding: '0.7rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))' : 'transparent',
              color: 'white', fontWeight: '600', fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              transition: 'background 0.2s'
            }}
          >
            {tab.icon} {tab.label}
          </motion.button>
        ))}
      </div>

      {/* ── My Quotes Tab ── */}
      {activeTab === 'mine' && (
        myQuotes.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>You haven't created any quotes yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {myQuotes.map((quote) => (
              <div
                key={quote.id}
                style={{
                  height: '150px',
                  background: (quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) ? `url(${quote.bg}) center/cover` : (quote.bg || '#111'),
                  borderRadius: 'var(--radius-md)', padding: '1rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: 'var(--shadow-card)', position: 'relative', overflow: 'hidden'
                }}
              >
                {(quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', borderRadius: 'var(--radius-md)', zIndex: 0 }} />
                )}
                <motion.button
                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => { if (window.confirm('Delete this quote?')) deleteQuote(quote.id); }}
                  style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(255,0,0,0.7)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}
                >
                  <Trash2 size={14} />
                </motion.button>
                <p style={{ fontSize: '0.8rem', textAlign: 'center', fontWeight: '500', color: quote.color || 'white', zIndex: 1, letterSpacing: `${quote.spacing}px`, fontFamily: quote.fontFamily || 'Poppins' }}>
                  "{(quote.text || '').substring(0, 40)}{(quote.text && quote.text.length > 40) ? '...' : ''}"
                </p>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── Saved Tab ── */}
      {activeTab === 'saved' && (() => {
        const savedQuoteObjects = quotes.filter(q => savedQuotes.includes(q.id));
        const handleDoubleTap = (quote) => {
          const now = Date.now();
          const last = lastTapRef.current[quote.id] || 0;
          if (now - last < 350) {
            navigate('/create', { state: { editQuote: quote } });
          }
          lastTapRef.current[quote.id] = now;
        };
        return savedQuoteObjects.length === 0 ? (
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Bookmark size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
            <p style={{ color: 'var(--text-secondary)' }}>No saved quotes yet.</p>
            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem', marginTop: '0.5rem' }}>Tap the bookmark icon on any quote to save it here.</p>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', marginBottom: '1rem', textAlign: 'center' }}>
              <Edit3 size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Double-tap any quote to edit it
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {savedQuoteObjects.map((quote) => (
                <motion.div
                  key={quote.id}
                  whileTap={{ scale: 0.97 }}
                  onTouchStart={() => handleDoubleTap(quote)}
                  onClick={() => handleDoubleTap(quote)}
                  style={{
                    height: '150px', cursor: 'pointer',
                    background: (quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) ? `url(${quote.bg}) center/cover` : (quote.bg || '#111'),
                    borderRadius: 'var(--radius-md)', padding: '1rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: 'var(--shadow-card)', position: 'relative', overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.1)'
                  }}
                >
                  {(quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', borderRadius: 'var(--radius-md)', zIndex: 0 }} />
                  )}
                  {/* Unsave button */}
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => { e.stopPropagation(); toggleSave(quote.id); }}
                    style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(138,43,226,0.7)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}
                  >
                    <Bookmark size={13} fill="white" />
                  </motion.button>
                  <p style={{ fontSize: '0.8rem', textAlign: 'center', fontWeight: '500', color: quote.color || 'white', zIndex: 1, letterSpacing: `${quote.spacing || 0}px`, fontFamily: quote.fontFamily || 'Poppins' }}>
                    "{(quote.text || '').substring(0, 40)}{(quote.text && quote.text.length > 40) ? '...' : ''}"
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Settings Modal Overlay */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSettings(false)}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000,
              background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
              display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'
            }}
          >
            {/* Bottom Sheet */}
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'rgba(20, 20, 25, 0.95)', backdropFilter: 'blur(30px)',
                WebkitBackdropFilter: 'blur(30px)', borderTop: '1px solid rgba(255,255,255,0.1)',
                borderTopLeftRadius: '24px', borderTopRightRadius: '24px', padding: '2rem 1.5rem',
                boxShadow: '0 -20px 40px rgba(0,0,0,0.5)', paddingBottom: '3rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.5rem', margin: 0, fontWeight: 'bold' }}>Settings</h3>
                <button onClick={() => setShowSettings(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Setting Item */}
                <div onClick={() => setShowEditProfile(true)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px' }}><UserIcon size={20} color="var(--accent-pink)" /></div>
                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Edit Profile</span>
                  </div>
                  <ChevronRight size={20} color="rgba(255,255,255,0.5)" />
                </div>

                {/* Setting Toggle Item */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: '16px', background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px' }}><Bell size={20} color="#36D1DC" /></div>
                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Push Notifications</span>
                  </div>
                  <div onClick={() => setNotificationsOn(!notificationsOn)} style={{ width: '50px', height: '28px', borderRadius: '14px', background: notificationsOn ? 'var(--accent-pink)' : 'rgba(255,255,255,0.2)', position: 'relative', cursor: 'pointer', transition: 'background 0.3s' }}>
                    <motion.div animate={{ x: notificationsOn ? 22 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'white', position: 'absolute', top: '2px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }} />
                  </div>
                </div>

                {/* Setting Toggle Item */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: '16px', background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px' }}><Smartphone size={20} color="#38ef7d" /></div>
                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Haptic Feedback</span>
                  </div>
                  <div onClick={() => setHapticsOn(!hapticsOn)} style={{ width: '50px', height: '28px', borderRadius: '14px', background: hapticsOn ? 'var(--accent-pink)' : 'rgba(255,255,255,0.2)', position: 'relative', cursor: 'pointer', transition: 'background 0.3s' }}>
                    <motion.div animate={{ x: hapticsOn ? 22 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'white', position: 'absolute', top: '2px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }} />
                  </div>
                </div>

                {/* Setting Item */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px' }}><Shield size={20} color="#F27121" /></div>
                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Privacy & Security</span>
                  </div>
                  <ChevronRight size={20} color="rgba(255,255,255,0.5)" />
                </div>
                
                {/* Sign Out */}
                <motion.button 
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={handleLogout}
                  style={{ 
                    padding: '1.2rem', borderRadius: '16px', background: 'rgba(255, 69, 0, 0.1)', border: '1px solid rgba(255, 69, 0, 0.3)', 
                    color: '#FF4500', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.8rem', marginTop: '1rem', 
                    fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer' 
                  }}
                >
                  <LogOut size={22} /> Sign Out
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {showEditProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowEditProfile(false)}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1100,
              background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
              display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
              padding: '2rem'
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'rgba(20, 20, 25, 0.95)', backdropFilter: 'blur(30px)',
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px',
                padding: '2rem', width: '100%', maxWidth: '350px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: '1.5rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.3rem', margin: 0, fontWeight: 'bold' }}>Edit Profile</h3>
                <button onClick={() => setShowEditProfile(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={16} />
                </button>
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)', marginBottom: '0.5rem' }}>Username</label>
                <input 
                  type="text" 
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <motion.button 
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (editUsername.trim()) {
                    updateUser({ username: editUsername.trim() });
                    setShowEditProfile(false);
                  }
                }}
                style={{ width: '100%', padding: '1rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))', color: 'white', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer', marginTop: '0.5rem' }}
              >
                Save Changes
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ProfileScreen;
