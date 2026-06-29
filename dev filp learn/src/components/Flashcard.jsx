import React, { useState, useEffect } from 'react';
import './Flashcard.css';

const Flashcard = ({ question, answer, isFlipped, onFlip }) => {
  return (
    <div className={`flashcard-container ${isFlipped ? 'flipped' : ''}`} onClick={onFlip}>
      <div className="flashcard-inner">
        <div className="flashcard-front glass-card">
          <p className="flashcard-text">{question}</p>
          <div className="flashcard-hint">Tap to flip</div>
        </div>
        <div className="flashcard-back glass-card">
          <p className="flashcard-text">{answer}</p>
        </div>
      </div>
    </div>
  );
};

export default Flashcard;
