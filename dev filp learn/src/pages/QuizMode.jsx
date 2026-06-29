import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft, ChevronRight, Zap } from 'lucide-react';
import './QuizMode.css';

// Shuffle array
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

// Generate MCQ options: 1 correct + 3 wrong from other cards
const buildOptions = (correctAnswer, allAnswers) => {
  const wrong = shuffle(allAnswers.filter(a => a !== correctAnswer)).slice(0, 3);
  return shuffle([correctAnswer, ...wrong]);
};

// Pull all flashcards from all quizzes
const buildQuestionPool = (quizzes) => {
  const all = [];
  quizzes.forEach(quiz => {
    quiz.flashcards.forEach(card => {
      all.push({ ...card, topic: quiz.topic, quizId: quiz.id });
    });
  });
  return all;
};

const QuizMode = () => {
  const { quizzes, updateProgress } = useAppContext();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('ready'); // ready | quiz | result
  const [questionCount, setQuestionCount] = useState(10);
  const [questions, setQuestions]   = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [options, setOptions]       = useState([]);
  const [selected, setSelected]     = useState(null);
  const [isFlipped, setIsFlipped]   = useState(false);
  const [answers, setAnswers]       = useState([]); // { correct: bool, topic, question }
  const [timer, setTimer]           = useState(0);

  const allCards = buildQuestionPool(quizzes);
  const allAnswers = allCards.map(c => c.answer);

  // Build quiz on start
  const startQuiz = (count) => {
    const pool = shuffle(allCards).slice(0, count);
    setQuestions(pool);
    setCurrentIdx(0);
    setAnswers([]);
    setSelected(null);
    setIsFlipped(false);
    setTimer(0);
    setPhase('quiz');
  };

  // Set options whenever question changes
  useEffect(() => {
    if (questions.length > 0 && currentIdx < questions.length) {
      setOptions(buildOptions(questions[currentIdx].answer, allAnswers));
      setSelected(null);
      setIsFlipped(false);
    }
  }, [currentIdx, questions]);

  // Timer
  useEffect(() => {
    if (phase !== 'quiz') return;
    const t = setInterval(() => setTimer(p => p + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const handleFlip = () => {
    if (selected !== null) return; // Already answered
    setIsFlipped(true);
  };

  const handleSelect = (e, opt) => {
    e.stopPropagation();
    if (selected !== null) return;

    const isCorrect = opt === questions[currentIdx].answer;
    setSelected(opt);

    const newEntry = {
      correct: isCorrect,
      topic: questions[currentIdx].topic,
      question: questions[currentIdx].question,
      correctAnswer: questions[currentIdx].answer,
      chosen: opt
    };
    setAnswers(prev => [...prev, newEntry]);

    // If this is the last question, schedule navigation after state settles
    if (currentIdx === questions.length - 1) {
      setTimeout(() => {
        // use newEntry directly so we don't depend on stale `answers`
        const allAnswers = [...answers, newEntry];
        const correctCount = allAnswers.filter(a => a.correct).length;
        updateProgress(questions.length, correctCount);
        navigate('/result', {
          state: {
            score: correctCount,
            total: questions.length,
            topic: 'Random Quiz',
            answers: allAnswers.map(a => a.correct ? 'correct' : 'wrong'),
            wrongAnswers: allAnswers.filter(a => !a.correct),
            timeTaken: timer
          }
        });
      }, 800); // small delay so user sees their selection highlighted
    }
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIdx(p => p + 1);
  };

  const formatTime = (s) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  // ── READY SCREEN ──
  if (phase === 'ready') {
    return (
      <div className="qm-container animate-fade-in">
        <div className="page-header">
          <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={20} /></button>
          <h2>Quick Quiz</h2>
          <div />
        </div>

        <div className="qm-hero glass-card-raised">
          <div className="qm-hero-icon animate-float">🎲</div>
          <h3>Random Quiz Mode</h3>
          <p>Questions pulled from all your flashcards & daily cards. How many can you get right?</p>
          <div className="qm-stats-row">
            <div className="qm-stat"><span className="qm-stat-val">{allCards.length}</span><span>Total Cards</span></div>
            <div className="qm-stat-div" />
            <div className="qm-stat"><span className="qm-stat-val">{quizzes.length}</span><span>Topics</span></div>
          </div>
        </div>

        <div className="qm-count-section">
          <p className="qm-count-label">How many questions?</p>
          <div className="qm-count-pills">
            {[5, 10, 15, 20].map(n => (
              <button
                key={n}
                className={`qm-count-pill ${questionCount === n ? 'active' : ''} ${n > allCards.length ? 'disabled' : ''}`}
                onClick={() => n <= allCards.length && setQuestionCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button className="qm-start-btn" onClick={() => startQuiz(questionCount)}>
          <Zap size={20} />
          Start Quiz — {questionCount} Questions
        </button>
        <div style={{ height: 100 }} />
      </div>
    );
  }

  // ── QUIZ SCREEN ──
  const q = questions[currentIdx];
  const progress = ((currentIdx) / questions.length) * 100;

  return (
    <div className="qm-container animate-fade-in">
      {/* Header */}
      <div className="qm-quiz-header">
        <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={20} /></button>
        <div className="qm-progress-wrap">
          <div className="qm-progress-bar">
            <div className="qm-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="qm-progress-text">{currentIdx + 1}/{questions.length}</span>
        </div>
        <span className="qm-timer">{formatTime(timer)}</span>
      </div>

      {/* Topic tag */}
      <div className="qm-topic-tag">
        <span>{q.topic.replace(/^daily:\s*/i, '')}</span>
      </div>

      {/* Flip Card (Tall to fit options on back) */}
      <div className={`qm-flip-card ${isFlipped ? 'flipped' : ''}`} onClick={!isFlipped ? handleFlip : undefined}>
        <div className="qm-flip-inner">
          
          {/* Front — Question */}
          <div className="qm-card-front glass-card-raised">
            <div className="qm-card-hint">Question</div>
            <p className="qm-question">{q.question}</p>
            <div className="qm-card-footer">
              <span className="qm-tap-icon">👆</span>
              <p className="qm-flip-hint">Tap to flip</p>
            </div>
          </div>
          
          {/* Back — Answer & Options */}
          <div className="qm-card-back glass-card-raised">
            
            <div className="qm-back-content">
              <div className="qm-card-hint">Answer the Question</div>
              <p className="qm-question-small">{q.question}</p>
              
              <div className="qm-options animate-fade-in">
                {options.map((opt, i) => {
                  let cls = 'qm-option';
                  if (selected !== null) {
                    if (opt === selected) cls += ' selected';
                    else cls += ' dimmed';
                  }
                  return (
                    <button key={i} className={cls} onClick={(e) => handleSelect(e, opt)}>
                      <span className="qm-opt-letter">{String.fromCharCode(65 + i)}</span>
                      <span className="qm-opt-text">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Next Button — last question navigates automatically */}
              {selected !== null && currentIdx < questions.length - 1 && (
                <div className="qm-next-wrap animate-slide-up">
                  <button className="qm-next-btn" onClick={handleNext}>
                    Next Question
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
              {selected !== null && currentIdx === questions.length - 1 && (
                <div className="qm-next-wrap animate-slide-up">
                  <div className="qm-loading-result">⏳ Calculating results…</div>
                </div>
              )}

            </div>
          </div>

        </div>
      </div>

      <div style={{ height: 100 }} />
    </div>
  );
};

export default QuizMode;
