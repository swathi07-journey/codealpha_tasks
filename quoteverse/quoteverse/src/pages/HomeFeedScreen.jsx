import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Bookmark, Share2, Download, Search, X, Hash, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import * as htmlToImage from 'html-to-image';

const QuoteCard = ({ quote, isLiked, isSaved, onLike, onSave }) => {
  const cardRef = React.useRef(null);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'QuoteVerse',
          text: `"${quote.text}" — ${quote.author}`,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      alert("Web Share API is not supported in your browser.");
    }
  };

  const handleDownload = async () => {
    if (cardRef.current) {
      try {
        const dataUrl = await htmlToImage.toPng(cardRef.current);
        const link = document.createElement('a');
        link.download = `quoteverse-${quote.id}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Error downloading image:', err);
      }
    }
  };

  return (
    <div style={{
      height: '100vh',
      width: '100%',
      scrollSnapAlign: 'start',
      display: 'flex',
      flexDirection: 'column',
      paddingBottom: '80px', // Account for bottom nav
      position: 'relative',
      backgroundColor: 'black'
    }}>
      {/* Quote Card (Full Height minus username bar) */}
      <motion.div 
        ref={cardRef}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: false, amount: 0.5 }}
        transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
        style={{
          flex: 1,
          width: '100%',
          position: 'relative',
          padding: '0.5rem',
          perspective: '1000px'
        }}
      >
        <motion.div 
          whileHover={{ scale: 1.02, rotateX: 2, rotateY: -2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          style={{
            background: (quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) ? `url(${quote.bg}) center/cover` : (quote.bg || '#111'),
            width: '100%',
            height: '100%',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '2.5rem',
            color: quote.color || 'white',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.2)',
            textShadow: quote.shadow ? '0 4px 15px rgba(0,0,0,0.6)' : 'none',
            textAlign: quote.align || 'center',
            border: '1px solid rgba(255,255,255,0.1)'
          }}
        >
          {/* Subtle slow zoom animation for background image */}
          {(quote.bg && quote.bg.startsWith('http')) && (
            <motion.div 
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              style={{ position: 'absolute', inset: 0, background: `url(${quote.bg}) center/cover`, zIndex: -1 }}
            />
          )}

          {/* Overlay gradient for premium readability */}
          {(quote.bg && (quote.bg.startsWith('http') || quote.bg.startsWith('data'))) && (
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.7))', zIndex: 0 }} />
          )}
        
          <div style={{ zIndex: 1, paddingRight: '60px' /* leave space for buttons */ }}>
            <p style={{ 
              fontSize: (quote.text && quote.text.length > 50) ? '1.5rem' : '2rem', 
              fontWeight: '600', 
              lineHeight: 1.4, 
              marginBottom: '1rem',
              letterSpacing: quote.spacing ? `${quote.spacing}px` : 'normal',
              fontFamily: quote.fontFamily || 'Poppins'
            }}>
              "{quote.text || ''}"
            </p>
            <p style={{ fontSize: '1rem', opacity: 0.9, fontFamily: quote.fontFamily || 'Poppins' }}>
              — {quote.author || 'Unknown'}
            </p>
            {quote.watermark && (
              <p style={{ position: 'absolute', bottom: '20px', left: '20px', fontSize: '0.8rem', opacity: 0.6 }}>
                @QuoteVerse
              </p>
            )}
          </div>
        </motion.div>

        <div style={{
          position: 'absolute',
          right: '20px',
          bottom: '80px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.2rem',
          alignItems: 'center',
          zIndex: 10
        }}>
          <motion.button 
            whileHover={{ scale: 1.15, filter: 'brightness(1.2)' }}
            whileTap={{ scale: 0.9 }} 
            onClick={onLike}
            className="glass"
            style={{ width: '50px', height: '50px', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.2)', color: isLiked ? 'var(--accent-pink)' : 'white', cursor: 'pointer', backdropFilter: 'blur(10px)', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}
          >
            <Heart size={22} fill={isLiked ? 'var(--accent-pink)' : 'none'} />
            <span style={{ fontSize: '0.65rem', marginTop: '2px', fontWeight: 'bold' }}>{quote.likes || 0}</span>
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.15, filter: 'brightness(1.2)' }}
            whileTap={{ scale: 0.9 }} 
            onClick={onSave}
            className="glass"
            style={{ width: '50px', height: '50px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.2)', color: isSaved ? 'var(--accent-purple)' : 'white', cursor: 'pointer', backdropFilter: 'blur(10px)', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}
          >
            <Bookmark size={22} fill={isSaved ? 'var(--accent-purple)' : 'none'} />
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.15, filter: 'brightness(1.2)' }}
            whileTap={{ scale: 0.9 }} 
            onClick={handleShare}
            className="glass"
            style={{ width: '50px', height: '50px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}
          >
            <Share2 size={22} />
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.15, filter: 'brightness(1.2)' }}
            whileTap={{ scale: 0.9 }} 
            onClick={handleDownload}
            className="glass"
            style={{ width: '50px', height: '50px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}
          >
            <Download size={22} />
          </motion.button>
        </div>
      </motion.div>

      {/* Username Bar OUTSIDE the quote card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.5 }}
        style={{ 
        height: '70px', width: '100%', display: 'flex', alignItems: 'center', padding: '0 1.5rem', background: 'transparent'
      }}>
        <motion.div 
          whileHover={{ scale: 1.1 }}
          style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-pink))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', marginRight: '1rem', boxShadow: '0 4px 10px rgba(0,0,0,0.3)', cursor: 'pointer' }}
        >
          ✨
        </motion.div>
        <div>
          <p style={{ fontSize: '1rem', fontWeight: '700', color: 'white', letterSpacing: '0.5px' }}>@{quote.username}</p>
          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }}>Premium Original Quote</p>
        </div>
      </motion.div>
    </div>
  );
};

const CATEGORY_KEYWORDS = {
  "✨ Inspiration": ["inspire", "dream", "believe", "magic", "future", "star", "hope", "overcome"],
  "💖 Love": ["love", "heart", "together", "soul", "romance", "forever", "passion"],
  "🚀 Success": ["success", "win", "achieve", "goal", "greatness", "hard work", "grind"],
  "🌿 Peace": ["peace", "calm", "breathe", "mind", "silent", "tranquility", "stillness"],
  "🌧️ Melancholy": ["sad", "rain", "tears", "alone", "dark", "pain", "sorrow"],
  "🗿 Stoic": ["mind", "control", "endure", "strength", "power", "within", "discipline"]
};

const HomeFeedScreen = () => {
  const { quotes, likedQuotes, savedQuotes, toggleLike, toggleSave, searchAndGenerateQuotes } = useAppContext();
  
  // Search & Category State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Search Results Mode
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [lastSearchTopic, setLastSearchTopic] = useState('');

  // Home feed: only filter by category, not by search text
  const filteredQuotes = quotes.filter(quote => {
    const textLower = (quote.text || '').toLowerCase();
    let matchesCategory = true;
    if (activeCategory) {
      const keywords = CATEGORY_KEYWORDS[activeCategory] || [];
      matchesCategory = keywords.some(kw => textLower.includes(kw.toLowerCase()));
    }
    return matchesCategory;
  });

  const exitSearchMode = () => {
    setIsSearchMode(false);
    setSearchResults([]);
    setLastSearchTopic('');
    setSearchQuery('');
  };

  return (
    <div style={{ position: 'relative', height: '100vh', backgroundColor: 'black' }}>
      
      {/* Fixed Premium Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
          padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)',
          pointerEvents: 'none' // let clicks pass through to quote behind unless it's a button
        }}
      >
        <h1 style={{ 
          fontSize: '1.5rem', fontWeight: '800', margin: 0, 
          background: 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          textShadow: '0 2px 10px rgba(0,0,0,0.5)', pointerEvents: 'auto'
        }}>
          QuoteVerse
        </h1>
        
        <motion.button 
          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => setIsSearchOpen(true)}
          style={{
            background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
            width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)', pointerEvents: 'auto'
          }}
        >
          <Search size={20} />
        </motion.button>
      </motion.div>

      {/* Animated Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div 
            initial={{ opacity: 0, y: '-100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 200,
              background: 'rgba(10, 10, 15, 0.95)', backdropFilter: 'blur(20px)',
              padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.5rem', color: 'white', margin: 0 }}>Discover</h2>
              <motion.button 
                whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }}
                onClick={() => setIsSearchOpen(false)}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
              >
                <X size={28} />
              </motion.button>
            </div>

            {/* Search Input */}
            <div style={{ position: 'relative', marginBottom: '2rem' }}>
              <Search size={20} color="rgba(255,255,255,0.5)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="text" 
                placeholder="Search quotes or authors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    setIsSearchOpen(false);
                    setIsGenerating(true);
                    setLastSearchTopic(searchQuery);
                    const results = await searchAndGenerateQuotes(searchQuery);
                    setIsGenerating(false);
                    if (results && results.length > 0) {
                      setSearchResults(results);
                      setIsSearchMode(true);
                    }
                  }
                }}
                autoFocus
                style={{
                  width: '100%', padding: '1.2rem 1rem 1.2rem 3rem', borderRadius: 'var(--radius-full)',
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                  color: 'white', fontSize: '1.1rem', outline: 'none', boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.2)'
                }}
              />
            </div>

            {/* Categories */}
            <h3 style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.6)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Hash size={16} /> Vibes & Categories
            </h3>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem' }}>
              {Object.keys(CATEGORY_KEYWORDS).map(cat => (
                <motion.button
                  key={cat}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setActiveCategory(activeCategory === cat ? null : cat);
                    // Close overlay if they pick a category so they can see results!
                    if (activeCategory !== cat) setIsSearchOpen(false);
                  }}
                  style={{
                    padding: '0.8rem 1.2rem', borderRadius: 'var(--radius-full)', cursor: 'pointer',
                    background: activeCategory === cat ? 'var(--accent-pink)' : 'rgba(255,255,255,0.05)',
                    color: 'white', border: activeCategory === cat ? 'none' : '1px solid rgba(255,255,255,0.1)',
                    fontWeight: 'bold', fontSize: '0.9rem', transition: '0.2s'
                  }}
                >
                  {cat}
                </motion.button>
              ))}
            </div>

            {/* Results counter inside overlay */}
            <div style={{ marginTop: 'auto', textAlign: 'center', color: 'rgba(255,255,255,0.5)', paddingBottom: '2rem' }}>
              {filteredQuotes.length} Quotes Found
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay for Bulk Generation */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999,
              background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white'
            }}
          >
            <motion.div 
              animate={{ rotate: 360, scale: [1, 1.2, 1] }} 
              transition={{ rotate: { repeat: Infinity, duration: 2, ease: "linear" }, scale: { repeat: Infinity, duration: 1 } }}
              style={{ marginBottom: '2rem' }}
            >
              <Sparkles size={64} color="var(--accent-pink)" />
            </motion.div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', textShadow: '0 0 20px var(--accent-pink)', marginBottom: '0.5rem' }}>Conjuring Quotes...</h2>
            <p style={{ opacity: 0.7 }}>Generating 30 unique quotes about "{searchQuery}"</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SEARCH RESULTS MODE ── */}
      <AnimatePresence>
        {isSearchMode && (
          <motion.div
            key="search-results"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            style={{ position: 'absolute', inset: 0, zIndex: 500, backgroundColor: 'black' }}
          >
            {/* Header */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
              padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem',
              background: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)'
            }}>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={exitSearchMode}
                style={{
                  background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
                  color: 'white', width: '40px', height: '40px', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', backdropFilter: 'blur(10px)', flexShrink: 0
                }}
              >
                <X size={20} />
              </motion.button>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)', margin: 0, letterSpacing: '1px', textTransform: 'uppercase' }}>Results for</p>
                <p style={{ fontSize: '1.1rem', fontWeight: '700', color: 'white', margin: 0 }}>✨ "{lastSearchTopic}"</p>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', padding: '4px 12px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.15)' }}>
                <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', fontWeight: '600' }}>{searchResults.length} quotes</span>
              </div>
            </div>

            {/* Swipeable results feed */}
            <div style={{ height: '100vh', overflowY: 'scroll', scrollSnapType: 'y mandatory', scrollbarWidth: 'none' }}>
              <style>{`::-webkit-scrollbar { display: none; }`}</style>
              {searchResults.map((quote) => (
                <QuoteCard
                  key={quote.id}
                  quote={quote}
                  isLiked={likedQuotes.includes(quote.id)}
                  isSaved={savedQuotes.includes(quote.id)}
                  onLike={() => toggleLike(quote.id)}
                  onSave={() => toggleSave(quote.id)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── HOME FEED ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{
          height: '100vh',
          overflowY: 'scroll',
          scrollSnapType: 'y mandatory',
          scrollbarWidth: 'none'
        }}
      >
        <style>{`::-webkit-scrollbar { display: none; }`}</style>
        {filteredQuotes.length === 0 ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
              {activeCategory ? 'No quotes matched this vibe yet.' : 'No quotes yet!'}
            </p>
            {activeCategory && (
              <button
                onClick={() => setActiveCategory(null)}
                style={{ padding: '0.5rem 1rem', background: 'var(--glass-bg)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
              >
                Clear Filter
              </button>
            )}
          </div>
        ) : (
          filteredQuotes.map((quote) => (
            <QuoteCard
              key={quote.id}
              quote={quote}
              isLiked={likedQuotes.includes(quote.id)}
              isSaved={savedQuotes.includes(quote.id)}
              onLike={() => toggleLike(quote.id)}
              onSave={() => toggleSave(quote.id)}
            />
          ))
        )}
      </motion.div>
    </div>
  );
};

export default HomeFeedScreen;
