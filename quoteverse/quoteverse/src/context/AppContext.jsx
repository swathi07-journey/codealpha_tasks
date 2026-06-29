import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const loadState = (key, defaultValue) => {
    const saved = localStorage.getItem(key);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return defaultValue; }
    }
    return defaultValue;
  };

  const [user, setUser] = useState(loadState('qv_user', null));
  const [xp, setXp] = useState(loadState('qv_xp', 0));
  const [streak, setStreak] = useState(loadState('qv_streak', 0));
  const [lastLoginDate, setLastLoginDate] = useState(loadState('qv_lastLoginDate', null));
  
  const [quotes, setQuotes] = useState([]);
  const [likedQuotes, setLikedQuotes] = useState(loadState('qv_likedQuotes', []));
  const [savedQuotes, setSavedQuotes] = useState(loadState('qv_savedQuotes', []));

  useEffect(() => { localStorage.setItem('qv_user', JSON.stringify(user)); }, [user]);
  useEffect(() => { localStorage.setItem('qv_xp', JSON.stringify(xp)); }, [xp]);
  useEffect(() => {
    localStorage.setItem('qv_streak', JSON.stringify(streak));
    localStorage.setItem('qv_lastLoginDate', JSON.stringify(lastLoginDate));
  }, [streak, lastLoginDate]);
  useEffect(() => { localStorage.setItem('qv_likedQuotes', JSON.stringify(likedQuotes)); }, [likedQuotes]);
  useEffect(() => { localStorage.setItem('qv_savedQuotes', JSON.stringify(savedQuotes)); }, [savedQuotes]);

  // Fetch quotes from Pinecone backend
  useEffect(() => {
    const fetchQuotes = async () => {
      try {
        const res = await fetch('http://localhost:3000/api/quotes');
        const data = await res.json();
        if (Array.isArray(data)) {
          setQuotes(data);
        }
      } catch (err) {
        console.error("Failed to fetch quotes", err);
      }
    };
    fetchQuotes();
  }, []);

  const login = (userData) => {
    setUser(userData);
    checkStreak();
  };

  const logout = () => { setUser(null); };

  const checkStreak = () => {
    const today = new Date().toDateString();
    if (lastLoginDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastLoginDate === yesterday.toDateString()) {
        setStreak(prev => prev + 1);
      } else {
        setStreak(1);
      }
      setLastLoginDate(today);
    }
  };

  const addXp = (amount) => setXp(prev => prev + amount);

  const addQuote = async (newQuote) => {
    const payload = {
      ...newQuote,
      username: user?.username || 'Guest',
      likes: 0
    };

    // Save to Pinecone
    try {
      const res = await fetch('http://localhost:3000/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to publish quote.');
        return false;
      }
      
      // Optimistically update local state
      setQuotes(prev => [{ id: Date.now().toString(), ...payload }, ...prev]);
      addXp(10);
      return true;
    } catch (err) {
      console.error("Failed to save quote to backend", err);
      alert("Network error. Please try again.");
      return false;
    }
  };

  const toggleLike = (quoteId) => {
    if (likedQuotes.includes(quoteId)) {
      setLikedQuotes(prev => prev.filter(id => id !== quoteId));
      setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, likes: Math.max(0, q.likes - 1) } : q));
    } else {
      setLikedQuotes(prev => [...prev, quoteId]);
      setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, likes: q.likes + 1 } : q));
      addXp(2);
    }
  };

  const toggleSave = (quoteId) => {
    if (savedQuotes.includes(quoteId)) {
      setSavedQuotes(prev => prev.filter(id => id !== quoteId));
    } else {
      setSavedQuotes(prev => [...prev, quoteId]);
    }
  };

  const deleteQuote = async (quoteId) => {
    try {
      const res = await fetch(`http://localhost:3000/api/quotes/${quoteId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setQuotes(prev => prev.filter(q => q.id !== quoteId));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to delete quote", err);
      return false;
    }
  };

  const searchAndGenerateQuotes = async (topic) => {
    try {
      const res = await fetch('http://localhost:3000/api/quotes/bulk-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic })
      });
      if (res.ok) {
        const data = await res.json();
        // Prepend new quotes to the feed
        setQuotes(prev => [...data, ...prev]);
        return data;
      }
      return null;
    } catch (err) {
      console.error("Bulk generate failed", err);
      return null;
    }
  };

  const updateUser = (updatedFields) => {
    setUser(prev => prev ? { ...prev, ...updatedFields } : prev);
  };

  return (
    <AppContext.Provider value={{
      user, login, logout, updateUser,
      xp, addXp, streak,
      quotes, addQuote, deleteQuote, searchAndGenerateQuotes,
      likedQuotes, toggleLike,
      savedQuotes, toggleSave
    }}>
      {children}
    </AppContext.Provider>
  );
};
