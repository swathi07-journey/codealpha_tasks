import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft } from 'lucide-react';
import QuizImage from '../components/QuizImage';
import './PlayQuiz.css';

const idToSeed = (str) => str.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);

const PlayQuiz = () => {
  const { quizId } = useParams();
  const { quizzes, updateProgress, user } = useAppContext();
  const navigate = useNavigate();

  const quiz = quizzes.find(q => q.id === quizId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped]       = useState(false);
  const [showAnswer, setShowAnswer]     = useState(false);
  const [startTime]                     = useState(Date.now());

  if (!quiz) {
    return (
      <div className="play-container">
        <p style={{ textAlign: 'center', marginTop: '80px' }}>Quiz not found.</p>
        <button className="back-btn" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const total = quiz.flashcards.length;
  const card = quiz.flashcards[currentIndex];

  const handleFlip = () => {
    setIsFlipped(true);
    setShowAnswer(true);
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setIsFlipped(false);
      setShowAnswer(false);
    }
  };

  const handleNext = () => {
    if (currentIndex === total - 1) {
      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      updateProgress(total, total);
      navigate('/result', {
        state: {
          score: total,
          total,
          topic: quiz.topic,
          answers: new Array(total).fill('correct'),
          wrongAnswers: [],
          timeTaken
        }
      });
    } else {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
      setShowAnswer(false);
    }
  };

  return (
    <div className="play-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <button className="back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1 }} />
        <span className="card-counter" style={{ background: 'rgba(255,199,21,0.15)', color: 'var(--primary)', border: '1px solid rgba(255,199,21,0.3)', padding: '6px 16px', borderRadius: 'var(--radius-full)', fontWeight: 800 }}>
          {currentIndex + 1} / {total}
        </span>
      </div>

      <h2 className="play-title">Find the Correct Answer</h2>

      <div className={`quiz-hero-card ${isFlipped ? 'flipped' : ''}`} onClick={!showAnswer ? handleFlip : undefined}>
        <div className="card-inner">
          <div className="card-front">
            <QuizImage
              topic={quiz.topic}
              seed={idToSeed(`${quiz.id}-${currentIndex}`)}
            />
          </div>
          <div className="card-back glass-card">
            <div className="answer-label">Answer</div>
            <p className="answer-text">{card.answer}</p>
          </div>
        </div>
      </div>

      <div className="question-container">
        <p className="question-text">{card.question}</p>
      </div>

      <div className="bottom-actions">
        <div className="action-buttons-row">
          {currentIndex > 0 && (
            <button className="pill-btn prev-btn" onClick={handlePrevious}>
              <ArrowLeft size={18} /> Previous
            </button>
          )}
          
          {!showAnswer ? (
            <button className="next-btn" onClick={handleFlip}>
              Reveal Answer
            </button>
          ) : (
            <button className="next-btn" onClick={handleNext}>
              {currentIndex === total - 1 ? 'Finish' : 'Next'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayQuiz;
