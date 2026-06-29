import React, { useState, useEffect } from 'react';
import './QuizImage.css';

const PEXELS_API_KEY = import.meta.env.VITE_PEXELS_API_KEY || '';

// Module-level cache → survives re-renders, clears on page refresh
const imageUrlCache = new Map();
const pendingRequests = new Map();

// Topic → Pexels search query (returns visually relevant photos fast)
const TOPIC_SEARCH_QUERIES = {
  'graphs':              'network graph connections data',
  'dynamic programming': 'mathematics algorithm formula code',
  'sorting':             'data abstract pattern rows sequence',
  'binary tree':         'tree branches structure abstract',
  'linked list':         'chain links connection sequence',
  'hash':                'code programming abstract technology',
  'stack':               'stack layers blocks structure',
  'queue':               'queue line sequence order',
  'array':               'pattern grid sequence abstract data',
  'string':              'text code letters programming',
  'react':               'web development javascript code screen',
  'node':                'server technology network programming',
  'system design':       'architecture blueprint infrastructure server',
  'machine learning':    'artificial intelligence neural network brain',
  'operating system':    'computer hardware circuit processor',
  'sql':                 'database server storage technology',
  'nosql':               'cloud database technology abstract',
  'network':             'internet network cables technology',
  'recursion':           'spiral infinite fractal abstract',
  'web':                 'web browser technology computer screen',
  'javascript':          'javascript code programming dark screen',
  'python':              'python programming code laptop screen',
  'java':                'java code programming screen',
  'css':                 'design web interface colors modern',
  'algorithm':           'technology abstract code programming flow',
  'data structures':     'abstract data structure technology code',
  'daily':               'study learning knowledge books education',
  'default':             'technology computer science abstract',
};

const getSearchQuery = (topic = '') => {
  const lower = topic.replace(/^daily:\s*/i, '').toLowerCase();
  const key = Object.keys(TOPIC_SEARCH_QUERIES).find(k => lower.includes(k));
  return TOPIC_SEARCH_QUERIES[key] || lower + ' technology abstract';
};

// Per-topic gradient + emoji fallback (renders INSTANTLY — zero network)
const TOPIC_STYLES = {
  'graphs':              { gradient: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', emoji: '🕸️', accent: '#7c83fd' },
  'dynamic programming': { gradient: 'linear-gradient(135deg,#1a0533,#6d28d9,#0b8793)', emoji: '🧮', accent: '#a78bfa' },
  'sorting':             { gradient: 'linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)', emoji: '↕️', accent: '#38bdf8' },
  'binary tree':         { gradient: 'linear-gradient(135deg,#1a1a5e,#4a0072,#1a0033)', emoji: '🌳', accent: '#d946ef' },
  'linked list':         { gradient: 'linear-gradient(135deg,#0d2137,#195e7a,#43c6ac)', emoji: '🔗', accent: '#67e8f9' },
  'hash':                { gradient: 'linear-gradient(135deg,#1a0900,#7c3500,#b45309)', emoji: '#️⃣', accent: '#fcd34d' },
  'stack':               { gradient: 'linear-gradient(135deg,#1f0010,#7f1d1d,#450a0a)', emoji: '📚', accent: '#fca5a5' },
  'queue':               { gradient: 'linear-gradient(135deg,#052e16,#14532d,#16a34a)', emoji: '🚶', accent: '#4ade80' },
  'array':               { gradient: 'linear-gradient(135deg,#0c1445,#1e3a8a,#1e40af)', emoji: '📊', accent: '#93c5fd' },
  'string':              { gradient: 'linear-gradient(135deg,#022c22,#065f46,#059669)', emoji: '🔤', accent: '#6ee7b7' },
  'react':               { gradient: 'linear-gradient(135deg,#0f2027,#203a43,#2c5364)', emoji: '⚛️', accent: '#61dafb' },
  'node':                { gradient: 'linear-gradient(135deg,#0d1f0d,#134e5e,#1e8449)', emoji: '🟢', accent: '#4ade80' },
  'system design':       { gradient: 'linear-gradient(135deg,#1c1c2e,#16213e,#0f3460)', emoji: '🏗️', accent: '#4286f4' },
  'machine learning':    { gradient: 'linear-gradient(135deg,#000428,#004e92,#1e3c72)', emoji: '🤖', accent: '#60a5fa' },
  'operating system':    { gradient: 'linear-gradient(135deg,#232526,#2d3436,#414345)', emoji: '⚙️', accent: '#94a3b8' },
  'sql':                 { gradient: 'linear-gradient(135deg,#3a1c71,#d76d77,#c25b3f)', emoji: '🗄️', accent: '#fca5a5' },
  'nosql':               { gradient: 'linear-gradient(135deg,#1a0a2e,#4a1942,#7c3aed)', emoji: '📦', accent: '#c084fc' },
  'network':             { gradient: 'linear-gradient(135deg,#005c97,#363795,#1a237e)', emoji: '🌐', accent: '#67e8f9' },
  'recursion':           { gradient: 'linear-gradient(135deg,#1e1b4b,#312e81,#4338ca)', emoji: '🔄', accent: '#a5b4fc' },
  'web':                 { gradient: 'linear-gradient(135deg,#0a0a1a,#1e3799,#192a56)', emoji: '💻', accent: '#818cf8' },
  'javascript':          { gradient: 'linear-gradient(135deg,#1a1500,#3d2f00,#78610a)', emoji: '⚡', accent: '#fde68a' },
  'python':              { gradient: 'linear-gradient(135deg,#0c1a2e,#1e3a5f,#2563eb)', emoji: '🐍', accent: '#fde68a' },
  'data structures':     { gradient: 'linear-gradient(135deg,#1e0a3c,#4a1942,#7e22ce)', emoji: '🌳', accent: '#c084fc' },
  'algorithm':           { gradient: 'linear-gradient(135deg,#0a1628,#1e3a6e,#1d4ed8)', emoji: '⚡', accent: '#60a5fa' },
  'daily':               { gradient: 'linear-gradient(135deg,#1a0030,#3f0070,#7c3aed)', emoji: '📅', accent: '#c084fc' },
  'default':             { gradient: 'linear-gradient(135deg,#2D1A2F,#4a1942,#1a0d2e)', emoji: '📖', accent: '#a78bfa' },
};

const getTopicStyle = (topic = '') => {
  const lower = topic.toLowerCase();
  const key = Object.keys(TOPIC_STYLES).find(k => lower.includes(k));
  return TOPIC_STYLES[key] || TOPIC_STYLES['default'];
};

// Fetch a Pexels image URL — deduplicates parallel requests for the same query
const fetchPexelsUrl = async (query) => {
  const cacheKey = query.toLowerCase();

  // Return cached URL instantly
  if (imageUrlCache.has(cacheKey)) return imageUrlCache.get(cacheKey);

  // Deduplicate in-flight requests for the same query
  if (pendingRequests.has(cacheKey)) return pendingRequests.get(cacheKey);

  const promise = (async () => {
    try {
      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=square&size=medium`,
        { headers: { Authorization: PEXELS_API_KEY } }
      );
      if (!res.ok) throw new Error('Pexels API error');
      const data = await res.json();
      if (!data.photos?.length) return null;

      // Pick index 0 for determinism (topic always returns same image)
      const url = data.photos[0].src.large;
      imageUrlCache.set(cacheKey, url);
      return url;
    } catch {
      return null;
    } finally {
      pendingRequests.delete(cacheKey);
    }
  })();

  pendingRequests.set(cacheKey, promise);
  return promise;
};

const QuizImage = ({ topic = '', seed = 42, className = '' }) => {
  const [imgUrl, setImgUrl]   = useState(null);
  const [loaded, setLoaded]   = useState(false);
  const [errored, setErrored] = useState(false);

  const style = getTopicStyle(topic);
  const cleanLabel = topic.replace(/^daily:\s*/i, '').toUpperCase() || 'QUIZ';
  const query = getSearchQuery(topic);

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setErrored(false);

    // Check cache first (instant, synchronous)
    const cacheKey = query.toLowerCase();
    if (imageUrlCache.has(cacheKey)) {
      setImgUrl(imageUrlCache.get(cacheKey));
      return;
    }

    // Fetch from Pexels
    fetchPexelsUrl(query).then(url => {
      if (!cancelled) {
        setImgUrl(url);
        if (!url) setErrored(true);
      }
    });

    return () => { cancelled = true; };
  }, [query]);

  return (
    <div className={`quiz-img-wrapper ${className}`} style={{ background: style.gradient }}>

      {/* SVG radial glow — instant, no network */}
      <svg className="quiz-img-pattern" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id={`rg-${seed}`} cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor={style.accent} stopOpacity="0.3" />
            <stop offset="100%" stopColor={style.accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="95" fill={`url(#rg-${seed})`} />
        <circle cx="100" cy="100" r="65" fill="none" stroke={style.accent} strokeWidth="0.5" strokeOpacity="0.25" />
        <circle cx="100" cy="100" r="40" fill="none" stroke={style.accent} strokeWidth="0.5" strokeOpacity="0.15" />
      </svg>

      {/* Fallback — always visible until photo loads */}
      <div className="quiz-img-fallback-content">
        <span className="quiz-img-emoji-big">{style.emoji}</span>
        <span className="quiz-img-topic-label" style={{ color: style.accent, borderColor: `${style.accent}55` }}>
          {cleanLabel}
        </span>
      </div>

      {/* Shimmer while fetching */}
      {!loaded && !errored && imgUrl && <div className="quiz-img-shimmer" />}

      {/* Pexels Photo */}
      {imgUrl && !errored && (
        <img
          src={imgUrl}
          alt={topic}
          className={`quiz-img-real ${loaded ? 'visible' : ''}`}
          onLoad={() => setLoaded(true)}
          onError={() => { setErrored(true); setLoaded(false); }}
          loading="eager"
          decoding="async"
        />
      )}
    </div>
  );
};

export default QuizImage;
