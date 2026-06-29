import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

const LoginScreen = () => {
  const { login } = useAppContext();
  const navigate = useNavigate();
  
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password || (isRegistering && !username)) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    
    try {
      const endpoint = isRegistering ? '/api/register' : '/api/login';
      const body = isRegistering ? { email, password, username } : { email, password };
      
      const res = await fetch(`http://localhost:3000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      
      // Save session
      login(data.user);
      navigate('/home');
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.5 }}
        style={{ width: '80px', height: '80px', borderRadius: '20px', background: 'var(--gradient-primary)', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}
      >
        ✨
      </motion.div>
      
      <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', fontFamily: 'Playfair Display' }}>QuoteVerse</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '3rem', textAlign: 'center' }}>
        {isRegistering ? 'Join the community of words.' : 'Welcome back to the magic.'}
      </p>

      <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '350px' }}>
        {error && (
          <div style={{ background: 'rgba(255,0,0,0.2)', padding: '0.8rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', color: '#ff6b6b', fontSize: '0.9rem', textAlign: 'center' }}>
            {error}
          </div>
        )}

        {isRegistering && (
          <input 
            type="text"
            placeholder="Choose a Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="glass"
            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', color: 'white', marginBottom: '1rem', fontSize: '1rem', outline: 'none' }}
          />
        )}
        
        <input 
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="glass"
          style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', color: 'white', marginBottom: '1rem', fontSize: '1rem', outline: 'none' }}
        />

        <input 
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="glass"
          style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', color: 'white', marginBottom: '2rem', fontSize: '1rem', outline: 'none' }}
        />

        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          type="submit"
          disabled={loading}
          className="gradient-bg gradient-bg-hover"
          style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-full)', border: 'none', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? 'Processing...' : (isRegistering ? 'Create Account' : 'Sign In')}
        </motion.button>
      </form>
      
      <button 
        onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
        style={{ marginTop: '2rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', textDecoration: 'underline' }}
      >
        {isRegistering ? 'Already have an account? Sign In' : 'Need an account? Register'}
      </button>
    </div>
  );
};

export default LoginScreen;
