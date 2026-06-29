import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Trophy, Clock, Medal, Flame, Check, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const ContestScreen = () => {
  const navigate = useNavigate();
  const { user, streak, quotes, toggleLike } = useAppContext();
  
  const [activeTab, setActiveTab] = useState('challenge');
  const [challengeState, setChallengeState] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [timeLeft, setTimeLeft] = useState('');
  
  // Voting State
  const todayStr = new Date().toISOString().split('T')[0];
  const challengeQuotes = quotes.filter(q => q.isChallengeEntry && q.challengeDate === todayStr);
  const [voteCards, setVoteCards] = useState([]);

  useEffect(() => {
    // Only set voteCards if we haven't already or if quotes update significantly
    if (voteCards.length === 0 && challengeQuotes.length > 0) {
      setVoteCards(challengeQuotes);
    }
  }, [quotes]);

  const handleSwipe = (id, direction) => {
    if (direction === 'right') {
      toggleLike(id); // Upvote!
    }
    setVoteCards(prev => prev.filter(c => c.id !== id));
  };

  // Fetch Challenge & Leaderboard
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [challRes, leadRes] = await Promise.all([
          fetch('http://localhost:3000/api/challenge/current'),
          fetch('http://localhost:3000/api/leaderboard')
        ]);
        
        const challData = await challRes.json();
        const leadData = await leadRes.json();
        
        setChallengeState(challData);
        setLeaderboard(leadData);
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };
    fetchData();
  }, []);

  // Countdown timer logic
  useEffect(() => {
    if (!challengeState?.expiresAt) return;
    
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = challengeState.expiresAt - now;
      if (diff <= 0) {
        setTimeLeft('Expired - Reloading...');
        clearInterval(interval);
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${h}h ${m}m ${s}s`);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [challengeState]);

  const handleSubmit = () => {
    // Navigate to AI Generator with the topic preset
    navigate('/ai-generator', { state: { challengeTopic: challengeState?.topic, isChallenge: true } });
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ padding: '1rem', paddingTop: '2rem', height: '100vh', overflowY: 'auto', paddingBottom: '100px', backgroundColor: 'black' }}
    >
      {/* Header with Streak */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0, background: 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Quote Challenge
        </h2>
        {streak > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(255, 100, 0, 0.2)', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-full)', border: '1px solid rgba(255, 100, 0, 0.5)' }}>
            <Flame size={16} color="#ff6b00" />
            <span style={{ fontWeight: 'bold', color: '#ff6b00', fontSize: '0.9rem' }}>{streak} Day Streak</span>
          </div>
        )}
      </div>

      {/* Custom Tabs */}
      <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', padding: '0.3rem', marginBottom: '2rem' }}>
        <button 
          onClick={() => setActiveTab('challenge')}
          style={{ flex: 1, padding: '0.8rem', borderRadius: 'var(--radius-full)', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: '0.3s', background: activeTab === 'challenge' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'challenge' ? 'white' : 'rgba(255,255,255,0.5)' }}
        >
          Daily Challenge
        </button>
        <button 
          onClick={() => setActiveTab('leaderboard')}
          style={{ flex: 1, padding: '0.8rem', borderRadius: 'var(--radius-full)', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: '0.3s', background: activeTab === 'leaderboard' ? 'rgba(255,255,255,0.1)' : 'transparent', color: activeTab === 'leaderboard' ? 'white' : 'rgba(255,255,255,0.5)' }}
        >
          Leaderboard
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'challenge' && (
          <motion.div key="challenge" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            {/* Active Challenge Card */}
            <div style={{ background: 'linear-gradient(135deg, rgba(255,0,150,0.1), rgba(0,204,255,0.1))', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--radius-lg)', padding: '2rem', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', marginBottom: '1.5rem', color: 'var(--accent-pink)', fontWeight: 'bold', fontSize: '0.9rem' }}>
                <Clock size={16} /> Ends in: {timeLeft || 'Loading...'}
              </div>
              
              <h3 style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.6)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '2px' }}>Today's Theme</h3>
              <p style={{ fontSize: '1.6rem', fontWeight: '700', lineHeight: 1.4, marginBottom: '2rem', color: 'white' }}>
                "{challengeState?.topic || 'Generating new topic...'}"
              </p>
              
              <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', marginBottom: '1.5rem' }}>
                Winner gets 500 XP. One submission per day.
              </p>
              
              <motion.button 
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={handleSubmit}
                style={{ width: '100%', padding: '1.2rem', borderRadius: 'var(--radius-full)', border: 'none', background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-pink))', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', boxShadow: '0 4px 15px rgba(255, 0, 150, 0.4)' }}
              >
                <Flame size={20} /> Generate Submission
              </motion.button>
            </div>
          </motion.div>
        )}

        {activeTab === 'vote' && (
          <motion.div key="vote" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', textAlign: 'center' }}>Vote on Submissions</h3>
            <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', marginBottom: '2rem' }}>Swipe Right to Upvote, Left to Skip</p>
            
            <div style={{ position: 'relative', height: '400px', display: 'flex', justifyContent: 'center' }}>
              <AnimatePresence>
                {voteCards.map((card, index) => {
                  const isTop = index === voteCards.length - 1;
                  return (
                    <motion.div
                      key={card.id}
                      drag={isTop ? "x" : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      onDragEnd={(e, info) => {
                        if (info.offset.x > 100) handleSwipe(card.id, 'right');
                        else if (info.offset.x < -100) handleSwipe(card.id, 'left');
                      }}
                      initial={{ scale: 0.95, y: 20, opacity: 0 }}
                      animate={{ scale: isTop ? 1 : 0.95, y: isTop ? 0 : 20, opacity: 1, zIndex: index }}
                      exit={{ x: 300, opacity: 0, transition: { duration: 0.2 } }}
                      style={{
                        position: 'absolute', width: '90%', height: '350px', borderRadius: 'var(--radius-xl)',
                        background: (card.bg && (card.bg.startsWith('http') || card.bg.startsWith('data'))) ? `url(${card.bg}) center/cover` : (card.bg || '#111'),
                        padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'center',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.2)',
                        cursor: isTop ? 'grab' : 'auto', overflow: 'hidden'
                      }}
                    >
                      {(card.bg && (card.bg.startsWith('http') || card.bg.startsWith('data'))) && (
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.8) 100%)', zIndex: 0 }} />
                      )}
                      
                      <div style={{ zIndex: 1, textAlign: 'center' }}>
                        <p style={{ fontSize: (card.text && card.text.length > 50) ? '1.2rem' : '1.5rem', fontWeight: '600', marginBottom: '1rem', color: card.color || 'white', fontFamily: card.fontFamily, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
                          "{card.text || ''}"
                        </p>
                        <p style={{ color: 'rgba(255,255,255,0.8)', fontFamily: card.fontFamily }}>— {card.author || 'Unknown'}</p>
                      </div>
                      
                      {isTop && (
                        <div style={{ position: 'absolute', bottom: '20px', left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: '3rem', zIndex: 2 }}>
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleSwipe(card.id, 'left')} style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                            <X size={28} />
                          </motion.button>
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleSwipe(card.id, 'right')} style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))', border: 'none', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 15px rgba(255,0,150,0.4)' }}>
                            <Check size={32} />
                          </motion.button>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
                {voteCards.length === 0 && (
                  <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '5rem' }}>
                    <h3 style={{ fontSize: '1.2rem', color: 'white', marginBottom: '0.5rem' }}>All Caught Up!</h3>
                    <p>You've seen all the challenge submissions for today.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {activeTab === 'leaderboard' && (
          <motion.div key="leaderboard" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <Trophy color="gold" size={24} />
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Global Rankings</h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {leaderboard.map((u, index) => (
                <motion.div 
                  key={index}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                  style={{ display: 'flex', alignItems: 'center', background: u.username === user?.username ? 'rgba(255, 0, 150, 0.15)' : 'rgba(255,255,255,0.05)', border: u.username === user?.username ? '1px solid var(--accent-pink)' : '1px solid rgba(255,255,255,0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', boxShadow: u.username === user?.username ? '0 0 15px rgba(255,0,150,0.2)' : 'none' }}
                >
                  {/* Rank Badge */}
                  <div style={{ width: '30px', fontWeight: 'bold', color: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? '#cd7f32' : 'rgba(255,255,255,0.5)' }}>
                    #{index + 1}
                  </div>
                  
                  {/* User Info */}
                  <div style={{ flex: 1, marginLeft: '1rem' }}>
                    <div style={{ fontWeight: 'bold', color: 'white' }}>@{u.username} {u.username === user?.username && '(You)'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>{u.postCount || 0} Posts</div>
                  </div>
                  
                  {/* XP */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 'bold', color: 'var(--accent-pink)' }}>
                    <Medal size={16} /> {u.xp || 0} XP
                  </div>
                </motion.div>
              ))}
              
              {leaderboard.length === 0 && (
                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', padding: '2rem 0' }}>
                  Loading leaderboard...
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};

export default ContestScreen;
