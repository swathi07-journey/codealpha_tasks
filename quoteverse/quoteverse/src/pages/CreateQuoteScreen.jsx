import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Upload, AlignLeft, AlignCenter, AlignRight, Check, Droplet, Sparkles } from 'lucide-react';

const gradients = [
  'linear-gradient(135deg, #8a2be2, #ff1493)',
  'linear-gradient(135deg, #1f1c2c, #928DAB)',
  'linear-gradient(135deg, #0f2027, #203a43, #2c5364)',
  'linear-gradient(135deg, #ff9966, #ff5e62)',
  'linear-gradient(135deg, #11998e, #38ef7d)'
];

const colors = ['#ffffff', '#000000', '#ff1493', '#8a2be2', '#ffeb3b', '#00e5ff'];

const PEXELS_API_KEY = 'Wv71YtBORt8zYeAE2xUq7yaw5IlZxn7JzYhD2X1dTQjP8B5oaEddMhj1';

const CreateQuoteScreen = () => {
  const { addQuote, user } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const editQuote = location.state?.editQuote || null;

  // Pre-fill from saved quote if editing, else use defaults
  const [quoteText, setQuoteText] = useState(editQuote?.text || '');
  const [authorName, setAuthorName] = useState(editQuote?.author || user?.username || '');
  const [selectedBg, setSelectedBg] = useState(editQuote?.bg || gradients[0]);
  const [fontFamily, setFontFamily] = useState(editQuote?.fontFamily || 'Poppins');
  
  // Advanced Controls
  const [align, setAlign] = useState(editQuote?.align || 'center');
  const [textColor, setTextColor] = useState(editQuote?.color || '#ffffff');
  const [spacing, setSpacing] = useState(editQuote?.spacing || 0);
  const [hasShadow, setHasShadow] = useState(editQuote?.shadow ?? false);
  const [watermark, setWatermark] = useState(editQuote?.watermark ?? true);

  // Pexels State
  const [searchQuery, setSearchQuery] = useState('');
  const [images, setImages] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const handlePublish = () => {
    if (!quoteText.trim()) return;
    addQuote({
      text: quoteText,
      author: authorName || 'Anonymous',
      bg: selectedBg,
      align,
      color: textColor,
      spacing,
      shadow: hasShadow,
      watermark,
      fontFamily
    });
    navigate('/home');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedBg(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const searchPexels = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const res = await fetch(`https://api.pexels.com/v1/search?query=${searchQuery}&per_page=15`, {
        headers: { Authorization: PEXELS_API_KEY }
      });
      const data = await res.json();
      if (data.photos) setImages(data.photos);
    } catch (err) {
      console.error(err);
    }
    setIsSearching(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ padding: '1rem', paddingTop: '2rem', paddingBottom: '100px' }}
    >
      {editQuote ? (
        <div className="glass" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center', border: '1px solid rgba(138,43,226,0.4)' }}>
          <Sparkles color="var(--accent-purple)" />
          <div>
            <p style={{ color: 'var(--accent-purple)', fontSize: '0.8rem', fontWeight: 'bold' }}>EDITING SAVED QUOTE</p>
            <p style={{ fontSize: '0.9rem', opacity: 0.7 }}>Modify and publish as a new quote</p>
          </div>
        </div>
      ) : (
        <div className="glass" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <Sparkles color="var(--accent-orange)" />
          <div>
            <p style={{ color: 'var(--accent-orange)', fontSize: '0.8rem', fontWeight: 'bold' }}>DAILY PROMPT (Double XP)</p>
            <p style={{ fontSize: '0.9rem' }}>Write a quote about overcoming fear.</p>
          </div>
        </div>
      )}

      {/* Live Preview */}
      <div 
        style={{
          background: selectedBg.startsWith('data') || selectedBg.startsWith('http') ? `url(${selectedBg}) center/cover` : selectedBg,
          height: '350px',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          marginBottom: '1rem',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {(selectedBg.startsWith('data') || selectedBg.startsWith('http')) && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 0 }} />
        )}
        <div style={{ zIndex: 1, width: '100%' }}>
          <p style={{ 
            fontSize: quoteText.length > 50 ? '1.2rem' : '1.8rem', 
            textAlign: align, 
            fontWeight: '600',
            color: textColor,
            wordBreak: 'break-word',
            letterSpacing: `${spacing}px`,
            fontFamily: fontFamily,
            textShadow: hasShadow ? '0 2px 10px rgba(0,0,0,0.5)' : 'none'
          }}>
            {quoteText || 'Type your quote below...'}
          </p>
          {watermark && (
            <p style={{ position: 'absolute', bottom: '10px', right: '15px', fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)' }}>
              @{user?.username || 'QuoteVerse'}
            </p>
          )}
        </div>
      </div>

      {/* Input */}
      <textarea
        className="glass"
        placeholder="Share your words..."
        value={quoteText}
        onChange={(e) => setQuoteText(e.target.value)}
        style={{
          width: '100%', height: '80px', padding: '1rem', borderRadius: 'var(--radius-md)', color: 'white', border: '1px solid var(--border-color)', outline: 'none', resize: 'none', marginBottom: '0.5rem', fontFamily: 'inherit'
        }}
      />
      <input 
        type="text"
        placeholder="Author Name (Optional)"
        value={authorName}
        onChange={(e) => setAuthorName(e.target.value)}
        className="glass"
        style={{
          width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', color: 'white', border: '1px solid var(--border-color)', outline: 'none', marginBottom: '1.5rem'
        }}
      />

      {/* Typography Engine */}
      <div style={{ marginBottom: '1.5rem' }}>
        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Typography Font</label>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
          {['Poppins', 'Playfair Display', 'Caveat', 'Oswald', 'Inter'].map((font) => (
            <button
              key={font}
              onClick={() => setFontFamily(font)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-sm)',
                background: fontFamily === font ? 'white' : 'var(--bg-secondary)',
                color: fontFamily === font ? 'black' : 'white',
                border: 'none',
                fontFamily: font,
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {font}
            </button>
          ))}
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="glass" style={{ display: 'flex', gap: '1rem', padding: '0.5rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', overflowX: 'auto' }}>
        <button onClick={() => setAlign('left')} style={{ background: 'none', border: 'none', color: align === 'left' ? 'var(--accent-pink)' : 'white' }}><AlignLeft size={20} /></button>
        <button onClick={() => setAlign('center')} style={{ background: 'none', border: 'none', color: align === 'center' ? 'var(--accent-pink)' : 'white' }}><AlignCenter size={20} /></button>
        <button onClick={() => setAlign('right')} style={{ background: 'none', border: 'none', color: align === 'right' ? 'var(--accent-pink)' : 'white' }}><AlignRight size={20} /></button>
        <div style={{ width: '1px', background: 'var(--border-color)', margin: '0 0.5rem' }} />
        
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'white', cursor: 'pointer' }}>
          Shadow <input type="checkbox" checked={hasShadow} onChange={(e) => setHasShadow(e.target.checked)} />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'white', cursor: 'pointer' }}>
          Watermark <input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} />
        </label>
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Spacing:</span>
        <input type="range" min="0" max="10" value={spacing} onChange={(e) => setSpacing(e.target.value)} style={{ flex: 1 }} />
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.8rem', overflowX: 'auto' }}>
        {colors.map(c => (
          <div key={c} onClick={() => setTextColor(c)} style={{ width: '30px', height: '30px', borderRadius: '50%', background: c, border: textColor === c ? '2px solid var(--accent-pink)' : '1px solid var(--border-color)', cursor: 'pointer', flexShrink: 0 }} />
        ))}
      </div>

      {/* Background Options */}
      <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Backgrounds</h3>
      
      {/* Search Pexels */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <input 
          type="text" 
          placeholder="Search free images..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="glass"
          style={{ flex: 1, padding: '0.8rem', borderRadius: 'var(--radius-sm)', color: 'white', border: 'none', outline: 'none' }}
        />
        <button onClick={searchPexels} className="gradient-bg" style={{ padding: '0 1rem', border: 'none', borderRadius: 'var(--radius-sm)', color: 'white' }}>
          <Search size={20} />
        </button>
      </div>

      {images.length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '1rem', marginBottom: '1rem' }}>
          {images.map(img => (
            <img 
              key={img.id} 
              src={img.src.tiny} 
              alt="Pexels" 
              onClick={() => setSelectedBg(img.src.large2x)}
              style={{ width: '80px', height: '80px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', cursor: 'pointer', border: selectedBg === img.src.large2x ? '2px solid var(--accent-pink)' : 'none', flexShrink: 0 }}
            />
          ))}
        </div>
      )}

      {/* Gradients & Upload */}
      <div style={{ display: 'flex', gap: '0.8rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '2rem' }}>
        <label style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-md)', background: 'var(--glass-bg)', border: '1px dashed var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer' }}>
          <Upload size={24} color="white" />
          <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
        </label>
        {gradients.map((bg, idx) => (
          <div key={idx} onClick={() => setSelectedBg(bg)} style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-md)', background: bg, border: selectedBg === bg ? '3px solid white' : 'none', flexShrink: 0, cursor: 'pointer' }} />
        ))}
      </div>

      <button 
        onClick={handlePublish}
        className="gradient-bg gradient-bg-hover"
        style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-sm)', border: 'none', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer' }}
      >
        Publish Quote
      </button>
    </motion.div>
  );
};

export default CreateQuoteScreen;
