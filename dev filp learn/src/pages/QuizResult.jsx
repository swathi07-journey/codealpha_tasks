import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, RotateCcw, CheckCircle2, XCircle, Trophy, Clock, Target } from 'lucide-react';
import './QuizResult.css';

const QuizResult = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [showConfetti, setShowConfetti] = useState(false);
  const [scoreAnim, setScoreAnim] = useState(0);

  if (!state) {
    return (
      <div className="qr-container animate-fade-in" style={{ justifyContent: 'center' }}>
        <p>No results found.</p>
        <button className="qr-btn primary" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const { score, total, topic, wrongAnswers = [], timeTaken = 0 } = state;
  const percentage = Math.round((score / total) * 100);
  
  const isPerfect = score === total;
  const isGood = percentage >= 70;

  useEffect(() => {
    // Confetti effect if good score
    if (isGood) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4000);
    }
    
    // Animate score counter
    const duration = 1500;
    const steps = 60;
    const stepTime = duration / steps;
    let currentStep = 0;
    
    const timer = setInterval(() => {
      currentStep++;
      setScoreAnim(Math.round((percentage / steps) * currentStep));
      if (currentStep >= steps) {
        clearInterval(timer);
        setScoreAnim(percentage);
      }
    }, stepTime);
    
    return () => clearInterval(timer);
  }, [percentage, isGood]);

  const formatTime = (s) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  return (
    <div className="qr-container animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <h2 style={{ textAlign: 'center', width: '100%' }}>Quiz Complete</h2>
      </div>

      {/* Confetti canvas replacement - CSS based */}
      {showConfetti && (
        <div className="qr-confetti-wrap">
          {[...Array(30)].map((_, i) => (
            <div key={i} className={`qr-confetti piece-${i%5}`} style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s` }} />
          ))}
        </div>
      )}

      {/* Ring Score */}
      <div className="qr-score-hero animate-scale-in">
        <div className="qr-ring-wrap">
          <svg viewBox="0 0 100 100" className="qr-circular-chart">
            <path className="qr-circle-bg"
              d="M18 50 a 32 32 0 1 1 64 0 a 32 32 0 1 1 -64 0"
            />
            <path className={`qr-circle ${isPerfect ? 'perfect' : isGood ? 'good' : 'bad'}`}
              strokeDasharray={`${scoreAnim}, 100`}
              d="M18 50 a 32 32 0 1 1 64 0 a 32 32 0 1 1 -64 0"
            />
          </svg>
          <div className="qr-ring-content">
            <span className="qr-ring-percent">{scoreAnim}%</span>
            <span className="qr-ring-text">Score</span>
          </div>
        </div>

        <h3 className="qr-greeting">
          {isPerfect ? 'Flawless Victory! 🏆' : isGood ? 'Great Job! 🌟' : 'Keep Practicing! 💪'}
        </h3>
        <p className="qr-topic">{topic}</p>
      </div>

      {/* Stats Cards */}
      <div className="qr-stats-grid animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="qr-stat-box glass-card">
          <Target size={20} className="qr-stat-icon" color="var(--primary)" />
          <div className="qr-stat-data">
            <span className="qr-stat-val">{score}/{total}</span>
            <span className="qr-stat-label">Correct</span>
          </div>
        </div>
        <div className="qr-stat-box glass-card">
          <Clock size={20} className="qr-stat-icon" color="var(--secondary)" />
          <div className="qr-stat-data">
            <span className="qr-stat-val">{formatTime(timeTaken)}</span>
            <span className="qr-stat-label">Time</span>
          </div>
        </div>
        <div className="qr-stat-box glass-card">
          <Trophy size={20} className="qr-stat-icon" color="var(--success)" />
          <div className="qr-stat-data">
            <span className="qr-stat-val">+{score * 10}</span>
            <span className="qr-stat-label">XP Gained</span>
          </div>
        </div>
      </div>

      {/* Review Section */}
      <div className="qr-review-section animate-slide-up" style={{ animationDelay: '0.4s' }}>
        <h3 className="qr-section-title">Review Answers</h3>
        
        {wrongAnswers.length === 0 ? (
          <div className="qr-perfect-box glass-card">
            <CheckCircle2 size={32} color="var(--success)" />
            <h4>Perfect Score!</h4>
            <p>You answered all questions correctly.</p>
          </div>
        ) : (
          <div className="qr-review-list">
            <p className="qr-review-hint">You got {wrongAnswers.length} question{wrongAnswers.length > 1 ? 's' : ''} wrong.</p>
            {wrongAnswers.map((wa, i) => (
              <div key={i} className="qr-review-card glass-card">
                <div className="qr-rc-header">
                  <span className="qr-rc-topic">{wa.topic.replace(/^daily:\s*/i, '')}</span>
                  <XCircle size={16} color="var(--danger)" />
                </div>
                <p className="qr-rc-q">{wa.question}</p>
                <div className="qr-rc-answers">
                  <div className="qr-rc-row wrong">
                    <span>You answered:</span>
                    <strong>{wa.chosen || 'Skipped'}</strong>
                  </div>
                  <div className="qr-rc-row correct">
                    <span>Correct Answer:</span>
                    <strong>{wa.correctAnswer}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="qr-actions animate-slide-up" style={{ animationDelay: '0.6s' }}>
        <button className="qr-btn primary" onClick={() => navigate(-1)}>
          <RotateCcw size={18} /> Play Again
        </button>
        <button className="qr-btn secondary" onClick={() => navigate('/')}>
          <Home size={18} /> Back to Home
        </button>
      </div>

      <div style={{ height: 100 }} />
    </div>
  );
};

export default QuizResult;
