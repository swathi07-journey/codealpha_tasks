import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Wand2, Image as ImageIcon, Type, ArrowRight, Check, Share2, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useNavigate, useLocation } from 'react-router-dom';

const PEXELS_API_KEY = 'Wv71YtBORt8zYeAE2xUq7yaw5IlZxn7JzYhD2X1dTQjP8B5oaEddMhj1';

const AIGeneratorScreen = () => {
  const { addQuote, user } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  
  const isChallenge = location.state?.isChallenge;
  const challengeTopic = location.state?.challengeTopic;

  // Wizard State
  const [step, setStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  // Step 1: Input
  const [topic, setTopic] = useState(challengeTopic || '');
  const [mood, setMood] = useState('Inspirational');
  const [authorName, setAuthorName] = useState(user?.username || '');
  
  // Step 2 & 3: AI Output & Images
  const [generatedQuote, setGeneratedQuote] = useState('');
  const [images, setImages] = useState([]);
  const [selectedBg, setSelectedBg] = useState('');
  
  // Step 4: Font
  const [fontFamily, setFontFamily] = useState('Poppins');

  // Actions
  const generateWithAI = async () => {
    if (!topic) return;
    setStep(2); // Move to generation animation
    
    try {
      // 1. Generate Quote & Keywords
      const res = await fetch('http://localhost:3000/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, mood })
      });
      const data = await res.json();
      setGeneratedQuote(data.quote);
      
      // 2. Fetch Pexels Images
      const query = data.imageKeywords && data.imageKeywords.length > 0 ? data.imageKeywords.join(' ') : topic;
      const pexelsRes = await fetch(`https://api.pexels.com/v1/search?query=${query}&per_page=15`, {
        headers: { Authorization: PEXELS_API_KEY }
      });
      const pexelsData = await pexelsRes.json();
      
      if (pexelsData.photos && pexelsData.photos.length > 0) {
        setImages(pexelsData.photos);
        setSelectedBg(pexelsData.photos[0].src.large2x);
      } else {
        setSelectedBg('linear-gradient(135deg, #1f1c2c, #928DAB)');
      }
      
      // Move to image selection
      setStep(3);
    } catch (err) {
      console.error(err);
      // Fallback in case of error
      setGeneratedQuote(`The essence of ${topic} lies not in the destination, but in the journey.`);
      setSelectedBg('linear-gradient(135deg, #1f1c2c, #928DAB)');
      setStep(3);
    }
  };

  const publishQuote = async () => {
    const success = await addQuote({
      text: generatedQuote,
      author: authorName || 'AI Generated',
      bg: selectedBg,
      align: 'center',
      color: '#ffffff',
      spacing: 0,
      shadow: true,
      watermark: true,
      fontFamily: fontFamily,
      isChallengeEntry: isChallenge,
      challengeDate: isChallenge ? new Date().toISOString().split('T')[0] : null
    });
    
    if (success) {
      if (isChallenge) {
        setShowSuccessModal(true);
      } else {
        navigate('/home');
      }
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Daily Challenge Entry',
          text: `I just entered the QuoteVerse Daily Challenge! My quote: "${generatedQuote}"`,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      alert("Web Share API is not supported in your browser.");
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      padding: '1rem', 
      paddingTop: '2rem', 
      paddingBottom: '100px',
      background: 'radial-gradient(circle at top right, rgba(45,20,80,0.4) 0%, transparent 40%), radial-gradient(circle at bottom left, rgba(200,50,100,0.2) 0%, transparent 50%)',
      backgroundColor: '#0a0a0f',
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      {/* Animated subtle mesh background blobs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        style={{ position: 'absolute', top: '-10%', left: '-10%', width: '300px', height: '300px', background: 'var(--accent-purple)', borderRadius: '50%', filter: 'blur(100px)', zIndex: 0 }}
      />
      <motion.div 
        animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
        style={{ position: 'absolute', bottom: '10%', right: '-10%', width: '400px', height: '400px', background: 'var(--accent-pink)', borderRadius: '50%', filter: 'blur(120px)', zIndex: 0 }}
      />

      <div style={{ position: 'relative', zIndex: 1 }}>
      {/* Progress Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', padding: '0 1rem' }}>
        {[1, 2, 3, 4].map(num => (
          <div key={num} style={{ 
            width: '24px', height: '24px', borderRadius: '50%', 
            background: step >= num ? 'var(--accent-pink)' : 'var(--glass-bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', color: 'white',
            fontWeight: 'bold'
          }}>
            {step > num ? <Check size={14} /> : num}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '1.5rem', fontWeight: '800', background: 'linear-gradient(135deg, #fff, #f0f0f0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>What's on your mind?</h2>
            
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: 'var(--radius-xl)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 10px 30px rgba(0,0,0,0.2)', marginBottom: '2rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>
                {isChallenge ? "Today's Challenge Topic" : "Topic / Concept"}
              </label>
              <motion.input 
                whileFocus={!isChallenge ? { scale: 1.02, backgroundColor: 'rgba(255,255,255,0.1)' } : {}}
                type="text" placeholder="e.g., Overcoming fear, finding peace..." 
                value={topic} onChange={(e) => setTopic(e.target.value)}
                disabled={isChallenge}
                style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-lg)', background: isChallenge ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)', color: isChallenge ? 'var(--accent-pink)' : 'white', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '1.5rem', outline: 'none', fontSize: '1rem', transition: '0.3s ease', fontWeight: isChallenge ? 'bold' : 'normal' }}
              />
              
              <label style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Aesthetic Mood</label>
              <motion.select 
                whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.1)' }}
                value={mood} onChange={(e) => setMood(e.target.value)}
                style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '1.5rem', outline: 'none', fontSize: '1rem', appearance: 'none', cursor: 'pointer', transition: '0.3s ease' }}
              >
                <option value="Inspirational" style={{color: 'black'}}>✨ Inspirational</option>
                <option value="Melancholic" style={{color: 'black'}}>🌧️ Melancholic</option>
                <option value="Poetic" style={{color: 'black'}}>✒️ Poetic</option>
                <option value="Stoic" style={{color: 'black'}}>🗿 Stoic</option>
                <option value="Romantic" style={{color: 'black'}}>🌹 Romantic</option>
              </motion.select>

              <label style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', fontWeight: '600', marginBottom: '0.5rem', display: 'block' }}>Author Name</label>
              <motion.input 
                whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.1)' }}
                type="text" placeholder="Who said this?" 
                value={authorName} onChange={(e) => setAuthorName(e.target.value)}
                style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', outline: 'none', fontSize: '1rem', transition: '0.3s ease' }}
              />
            </div>

            <motion.button 
              whileHover={topic ? { scale: 1.03, boxShadow: '0 10px 25px rgba(230, 57, 104, 0.4)' } : {}}
              whileTap={topic ? { scale: 0.97 } : {}}
              onClick={generateWithAI} disabled={!topic}
              className="gradient-bg"
              style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-full)', border: 'none', color: 'white', fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: topic ? 1 : 0.5, cursor: topic ? 'pointer' : 'not-allowed', position: 'relative', overflow: 'hidden' }}
            >
              <Sparkles size={22} /> Generate Magic
            </motion.button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', position: 'relative' }}>
            <motion.div 
              animate={{ rotate: 360, scale: [1, 1.2, 1] }} 
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              style={{ position: 'relative', zIndex: 2, background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)' }}
            >
              <Wand2 size={48} color="white" />
            </motion.div>
            
            {/* Glowing aura */}
            <motion.div 
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.7, 0.3] }} 
              transition={{ repeat: Infinity, duration: 2 }}
              style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '100px', height: '100px', background: 'var(--accent-pink)', borderRadius: '50%', filter: 'blur(40px)', zIndex: 1 }}
            />

            <h2 style={{ marginTop: '2.5rem', fontSize: '1.4rem', textAlign: 'center', fontWeight: '700' }}>Summoning the Muses...</h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginTop: '0.8rem', fontSize: '0.9rem' }}>Crafting quote & fetching aesthetic visuals</p>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', fontWeight: 'bold' }}>Select a Background</h2>
            
            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: 'var(--radius-xl)', marginBottom: '2rem', fontStyle: 'italic', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(15px)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
              <p style={{ fontSize: '1.2rem', color: 'white', lineHeight: 1.5 }}>"{generatedQuote}"</p>
            </div>

            {images.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.8rem', marginBottom: '2.5rem' }}>
                {images.map(img => (
                  <motion.div 
                    whileHover={{ scale: 1.05, zIndex: 10 }}
                    whileTap={{ scale: 0.95 }}
                    key={img.id}
                    onClick={() => setSelectedBg(img.src.large2x)}
                    style={{ position: 'relative', paddingBottom: '100%', borderRadius: 'var(--radius-md)', overflow: 'hidden', cursor: 'pointer', border: selectedBg === img.src.large2x ? '3px solid var(--accent-pink)' : '2px solid transparent', boxShadow: selectedBg === img.src.large2x ? '0 0 15px var(--accent-pink)' : 'none', transition: 'border 0.2s, box-shadow 0.2s' }}
                  >
                    <img 
                      src={img.src.medium} alt="Pexels"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div style={{ height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.5)', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-lg)' }}>
                No precise image matches. Using gradient.
              </div>
            )}

            <motion.button 
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => setStep(4)}
              className="gradient-bg"
              style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-full)', border: 'none', color: 'white', fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: 'pointer', boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}
            >
              Continue <ArrowRight size={20} />
            </motion.button>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="step4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', fontWeight: 'bold' }}>Finalize Typography</h2>
            
            <motion.div 
              whileHover={{ scale: 1.02 }}
              style={{ 
              background: selectedBg.startsWith('http') || selectedBg.startsWith('data') ? `url(${selectedBg}) center/cover` : selectedBg, 
              height: '380px', borderRadius: 'var(--radius-xl)', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              padding: '2.5rem', position: 'relative', overflow: 'hidden', marginBottom: '2rem',
              boxShadow: '0 15px 35px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.1)'
            }}>
              {(selectedBg.startsWith('http') || selectedBg.startsWith('data')) && (
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.7) 100%)', zIndex: 0 }} />
              )}
              <div style={{ zIndex: 1, textAlign: 'center' }}>
                <p style={{ fontSize: generatedQuote.length > 50 ? '1.4rem' : '2rem', fontWeight: '600', color: 'white', fontFamily, textShadow: '0 4px 15px rgba(0,0,0,0.6)', lineHeight: 1.4 }}>
                  "{generatedQuote}"
                </p>
                <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)', marginTop: '1.2rem', fontFamily }}>— {authorName || 'Anonymous'}</p>
              </div>
            </motion.div>

            <div style={{ display: 'flex', gap: '0.8rem', overflowX: 'auto', paddingBottom: '1rem', marginBottom: '2rem', scrollbarWidth: 'none' }}>
              {['Poppins', 'Playfair Display', 'Caveat', 'Oswald', 'Inter'].map(font => (
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  key={font} onClick={() => setFontFamily(font)}
                  style={{
                    padding: '1rem 1.5rem', borderRadius: 'var(--radius-md)',
                    background: fontFamily === font ? 'white' : 'rgba(255,255,255,0.05)',
                    color: fontFamily === font ? 'black' : 'white',
                    border: fontFamily === font ? 'none' : '1px solid rgba(255,255,255,0.1)', 
                    fontFamily: font, whiteSpace: 'nowrap', cursor: 'pointer', flexShrink: 0,
                    boxShadow: fontFamily === font ? '0 5px 15px rgba(255,255,255,0.3)' : 'none',
                    fontWeight: fontFamily === font ? 'bold' : 'normal'
                  }}
                >
                  {font}
                </motion.button>
              ))}
            </div>

            <motion.button 
              whileHover={{ scale: 1.02, boxShadow: '0 10px 25px rgba(110, 68, 255, 0.4)' }} whileTap={{ scale: 0.98 }}
              onClick={publishQuote}
              className="gradient-bg"
              style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-full)', border: 'none', color: 'white', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <Sparkles size={20} /> Publish Quote
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Success Modal for Daily Challenge */}
      <AnimatePresence>
        {showSuccessModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(20px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}
          >
            <motion.div
              initial={{ scale: 0.5, y: 50 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', damping: 15 }}
              style={{ background: 'linear-gradient(135deg, rgba(255,0,150,0.1), rgba(0,204,255,0.1))', padding: '3rem 2rem', borderRadius: 'var(--radius-xl)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 20px 50px rgba(255,0,150,0.3)', width: '100%', maxWidth: '400px' }}
            >
              <Trophy size={64} color="gold" style={{ marginBottom: '1.5rem', filter: 'drop-shadow(0 0 20px gold)' }} />
              <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '0.5rem', color: 'white' }}>Challenge Complete!</h2>
              <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.7)', marginBottom: '2rem' }}>You earned <span style={{ color: 'var(--accent-pink)', fontWeight: 'bold' }}>+10 XP</span> for participating today!</p>
              
              <motion.button 
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleShare}
                style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-full)', background: 'white', color: 'black', fontWeight: 'bold', fontSize: '1.1rem', border: 'none', cursor: 'pointer', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Share2 size={20} /> Share Entry
              </motion.button>
              
              <motion.button 
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/contest')}
                style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-full)', background: 'transparent', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer' }}
              >
                Return to Contest
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AIGeneratorScreen;
