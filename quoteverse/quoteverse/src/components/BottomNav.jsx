import React from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Feather, Crown, UserCircle2, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';

const BottomNav = () => {
  const navItems = [
    { path: '/home', icon: Compass, label: 'Feed' },
    { path: '/contest', icon: Crown, label: 'Arena' },
    { path: '/create', icon: Feather, label: 'Write', special: true },
    { path: '/ai-generator', icon: Wand2, label: 'AI Gen' },
    { path: '/profile', icon: UserCircle2, label: 'Profile' }
  ];

  return (
    <div 
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '80px',
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        padding: '0 1rem',
        paddingBottom: '10px',
        background: 'rgba(20, 20, 25, 0.5)', // More transparent for stronger glass effect
        backdropFilter: 'blur(40px)', // Stronger blur
        WebkitBackdropFilter: 'blur(40px)',
        borderTop: '1px solid rgba(255,255,255,0.1)', // Slightly brighter border
        boxShadow: '0 -10px 40px rgba(0,0,0,0.3)',
        zIndex: 1000
      }}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              color: isActive ? (item.special ? 'white' : 'var(--accent-pink)') : 'rgba(255,255,255,0.4)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              position: 'relative',
              textDecoration: 'none',
              transition: 'color 0.3s ease'
            })}
          >
            {({ isActive }) => (
              <motion.div whileTap={{ scale: 0.85 }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {item.special ? (
                  <motion.div 
                    whileHover={{ rotate: 15 }}
                    style={{
                      background: 'linear-gradient(135deg, var(--accent-pink), var(--accent-purple))',
                      padding: '16px',
                      borderRadius: '24px', // Squircle shape instead of perfect circle
                      transform: 'translateY(-25px)',
                      boxShadow: '0 10px 30px rgba(255, 0, 150, 0.6), inset 0 2px 10px rgba(255,255,255,0.5)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(255,255,255,0.4)'
                    }}
                  >
                    <Icon size={26} strokeWidth={2} />
                  </motion.div>
                ) : (
                  <>
                    <motion.div
                      animate={isActive ? { y: -2 } : { y: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    >
                      <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                    </motion.div>
                    
                    <span style={{ 
                      fontSize: '0.65rem', 
                      fontWeight: isActive ? '700' : '500', 
                      marginTop: '2px',
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'translateY(0)' : 'translateY(5px)',
                      transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                    }}>
                      {item.label}
                    </span>

                    {isActive && (
                      <motion.div 
                        layoutId="nav-indicator"
                        style={{
                          position: 'absolute',
                          top: '-15px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: '20px',
                          height: '3px',
                          borderRadius: '3px',
                          backgroundColor: 'var(--accent-pink)',
                          boxShadow: '0 0 10px var(--accent-pink)'
                        }}
                      />
                    )}
                  </>
                )}
              </motion.div>
            )}
          </NavLink>
        );
      })}
    </div>
  );
};

export default BottomNav;
