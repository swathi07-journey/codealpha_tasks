import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Wand2, Plus, User, Zap } from 'lucide-react';
import './BottomNavigation.css';

const BottomNavigation = () => {
  const location = useLocation();

  if (['/login', '/onboarding'].includes(location.pathname) || location.pathname.startsWith('/play/')) {
    return null;
  }

  return (
    <nav className="bottom-nav glass-card">
      <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        {({ isActive }) => (
          <>
            <div className="nav-icon-wrapper">
              <Home size={22} fill={isActive ? '#0E0A12' : 'none'} color={isActive ? '#0E0A12' : 'var(--text-secondary)'} />
            </div>
            <span className="nav-label">Home</span>
          </>
        )}
      </NavLink>

      <NavLink to="/ai-generate" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        {({ isActive }) => (
          <>
            <div className="nav-icon-wrapper">
              <Wand2 size={22} color={isActive ? '#0E0A12' : 'var(--text-secondary)'} />
            </div>
            <span className="nav-label">AI Create</span>
          </>
        )}
      </NavLink>

      {/* Centre — Quiz Mode CTA */}
      <NavLink to="/quiz-mode" className={({ isActive }) => `nav-item nav-item-center ${isActive ? 'active-center' : ''}`}>
        {() => (
          <div className="nav-center-btn">
            <Zap size={24} color="#0E0A12" fill="#0E0A12" />
          </div>
        )}
      </NavLink>

      <NavLink to="/create" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        {({ isActive }) => (
          <>
            <div className="nav-icon-wrapper">
              <Plus size={22} color={isActive ? '#0E0A12' : 'var(--text-secondary)'} />
            </div>
            <span className="nav-label">Create</span>
          </>
        )}
      </NavLink>

      <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        {({ isActive }) => (
          <>
            <div className="nav-icon-wrapper">
              <User size={22} fill={isActive ? '#0E0A12' : 'none'} color={isActive ? '#0E0A12' : 'var(--text-secondary)'} />
            </div>
            <span className="nav-label">Profile</span>
          </>
        )}
      </NavLink>
    </nav>
  );
};

export default BottomNavigation;
