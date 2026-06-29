import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Eye, EyeOff, Loader2, Mail, Lock } from 'lucide-react';
import './Login.css';

import loginAvatarsImg from '../assets/login_avatars.png';

const Login = () => {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login, signUp } = useAppContext();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      if (mode === 'login') {
        const data = await login(email, password);
        if (data.user && (!data.user.user_metadata || !data.user.user_metadata.avatar_url)) {
          navigate('/onboarding', { state: { username: data.user.user_metadata?.name || email.split('@')[0] } });
        } else {
          navigate('/');
        }
      } else {
        const data = await signUp(email, password);
        // If Supabase requires email confirmation, the user won't be auto-logged in
        if (data.user && data.session) {
          navigate('/onboarding', { state: { username: email.split('@')[0] } });
        } else {
          setSuccessMsg('Account created! Note: If you have "Confirm email" enabled in Supabase, you must check your email. Otherwise, try logging in now!');
          setMode('login');
        }
      }
    } catch (err) {
      if (err.message.includes('Invalid login credentials')) {
        setErrorMsg('Invalid login. If you have not created an account yet, please use the "Sign Up" option.');
      } else if (err.message.includes('Email not confirmed')) {
        setErrorMsg('Please confirm your email address to log in, or disable "Confirm email" in your Supabase Auth dashboard.');
      } else {
        setErrorMsg(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container animate-fade-in">
      <div className="login-card glass-card">
        <div className="login-hero-image-wrapper">
          <img src={loginAvatarsImg} alt="Welcome Avatars" className="login-hero-image" />
        </div>
        <h1 className="login-title">
          {mode === 'login' ? (
            <>Welcome Back to<br/><span className="text-yellow">DevTech!</span></>
          ) : (
            <>Create Your<br/><span className="text-yellow">Account</span></>
          )}
        </h1>

        {/* Mode Toggle */}
        <div className="login-mode-toggle">
          <div className={`mode-tab-bg ${mode === 'signup' ? 'right' : ''}`} />
          <button
            type="button"
            className={`mode-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            Log In
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => { setMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label><Mail size={13} style={{ display:'inline', marginRight:4 }} />Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="dark-input"
              required
              disabled={isLoading}
            />
          </div>

          <div className="input-group relative-group">
            <label><Lock size={13} style={{ display:'inline', marginRight:4 }} />Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="dark-input"
                required
                disabled={isLoading}
                minLength={6}
              />
              <button
                type="button"
                className="pwd-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="login-error-msg">
              <span>⚠️ {errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="login-success-msg">
              <span>✅ {successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="login-submit-btn"
            disabled={isLoading}
          >
            {isLoading
              ? <><Loader2 size={18} className="spin-icon" /> {mode === 'login' ? 'Logging in…' : 'Creating account…'}</>
              : mode === 'login' ? 'Log In' : 'Create Account'
            }
          </button>
        </form>

        <p className="login-switch-text">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            className="login-switch-btn"
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            {mode === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
