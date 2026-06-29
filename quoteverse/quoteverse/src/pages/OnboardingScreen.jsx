import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const interests = ['Motivation', 'Love', 'Success', 'Sad', 'Life', 'Wisdom', 'Focus', 'Fitness'];
const avatars = ['🧑‍🚀', '🦄', '🐯', '🦊', '🦉', '🦋'];

const OnboardingScreen = () => {
  const navigate = useNavigate();
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [selectedAvatar, setSelectedAvatar] = useState(avatars[0]);

  const toggleInterest = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleContinue = () => {
    navigate('/home');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      style={{ padding: '2rem', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ marginBottom: '2rem', marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>Personalize your space</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Pick your interests to curate your feed</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', marginBottom: '3rem' }}>
        {interests.map(interest => {
          const isSelected = selectedInterests.includes(interest);
          return (
            <motion.div
              key={interest}
              whileTap={{ scale: 0.95 }}
              onClick={() => toggleInterest(interest)}
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: 'var(--radius-full)',
                border: `1px solid ${isSelected ? 'var(--accent-purple)' : 'var(--border-color)'}`,
                background: isSelected ? 'rgba(138, 43, 226, 0.2)' : 'var(--glass-bg)',
                color: isSelected ? 'white' : 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              {interest}
            </motion.div>
          );
        })}
      </div>

      <div style={{ marginBottom: 'auto' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Choose an Avatar</h3>
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
          {avatars.map(avatar => (
            <motion.div
              key={avatar}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedAvatar(avatar)}
              style={{
                fontSize: '2.5rem',
                padding: '1rem',
                borderRadius: '50%',
                background: selectedAvatar === avatar ? 'var(--accent-purple)' : 'var(--glass-bg)',
                border: `2px solid ${selectedAvatar === avatar ? 'var(--accent-pink)' : 'transparent'}`,
                cursor: 'pointer'
              }}
            >
              {avatar}
            </motion.div>
          ))}
        </div>
      </div>

      <button 
        onClick={handleContinue}
        className="gradient-bg gradient-bg-hover"
        style={{ 
          padding: '1rem', 
          borderRadius: 'var(--radius-sm)', 
          border: 'none', 
          color: 'white', 
          fontWeight: 'bold',
          fontSize: '1.1rem',
          marginTop: '2rem',
          cursor: 'pointer'
        }}
      >
        Continue
      </button>
    </motion.div>
  );
};

export default OnboardingScreen;
