import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

// Pages
import SplashScreen from './pages/SplashScreen';
import LoginScreen from './pages/LoginScreen';
import OnboardingScreen from './pages/OnboardingScreen';
import HomeFeedScreen from './pages/HomeFeedScreen';
import CreateQuoteScreen from './pages/CreateQuoteScreen';
import ContestScreen from './pages/ContestScreen';
import ProfileScreen from './pages/ProfileScreen';
import AIGeneratorScreen from './pages/AIGeneratorScreen';

// Components
import BottomNav from './components/BottomNav';

function AnimatedRoutes() {
  const location = useLocation();
  
  // Hide bottom nav on certain screens
  const hideBottomNavRoutes = ['/', '/login', '/onboarding'];
  const showBottomNav = !hideBottomNavRoutes.includes(location.pathname);

  return (
    <>
      <div className="page-content">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<SplashScreen />} />
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/onboarding" element={<OnboardingScreen />} />
            <Route path="/home" element={<HomeFeedScreen />} />
            <Route path="/create" element={<CreateQuoteScreen />} />
            <Route path="/contest" element={<ContestScreen />} />
            <Route path="/profile" element={<ProfileScreen />} />
            <Route path="/ai-generator" element={<AIGeneratorScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </div>
      {showBottomNav && <BottomNav />}
    </>
  );
}

function App() {
  return (
    <Router>
      <div className="app-container">
        <AnimatedRoutes />
      </div>
    </Router>
  );
}

export default App;
