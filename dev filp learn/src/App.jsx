import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAppContext } from './context/AppContext';
import BottomNavigation from './components/BottomNavigation';

import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import CreateQuiz from './pages/CreateQuiz';
import AIGenerate from './pages/AIGenerate';
import PlayQuiz from './pages/PlayQuiz';
import QuizResult from './pages/QuizResult';
import Profile from './pages/Profile';
import QuizMode from './pages/QuizMode';

import './App.css';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAppContext();
  const location = useLocation();
  if (loading) return null; // waiting for Supabase session check
  if (!user) return <Navigate to="/login" replace />;
  if (!user.avatarUrl && location.pathname !== '/onboarding') return <Navigate to="/onboarding" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAppContext();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
};

function AppLoader() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      flexDirection: 'column',
      gap: 16
    }}>
      <div style={{
        width: 48,
        height: 48,
        border: '3px solid rgba(255,255,255,0.1)',
        borderTop: '3px solid var(--primary)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite'
      }} />
      <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Loading your workspace…</p>
    </div>
  );
}

function App() {
  const { loading } = useAppContext();

  if (loading) return <AppLoader />;

  return (
    <Router>
      <div style={{ position: 'relative', minHeight: '100vh' }}>
        <Routes>
          <Route path="/login"      element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/onboarding" element={<PrivateRoute><Onboarding /></PrivateRoute>} />

          {/* Protected Routes */}
          <Route path="/"           element={<PrivateRoute><Home /></PrivateRoute>} />
          <Route path="/create"     element={<PrivateRoute><CreateQuiz /></PrivateRoute>} />
          <Route path="/ai-generate" element={<PrivateRoute><AIGenerate /></PrivateRoute>} />
          <Route path="/play/:quizId" element={<PrivateRoute><PlayQuiz /></PrivateRoute>} />
          <Route path="/result"     element={<PrivateRoute><QuizResult /></PrivateRoute>} />
          <Route path="/profile"    element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/quiz-mode"  element={<PrivateRoute><QuizMode /></PrivateRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <BottomNavigation />
      </div>
    </Router>
  );
}

export default App;
