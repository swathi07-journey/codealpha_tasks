import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import QuizImage from '../components/QuizImage';
import { Filter, Play, Zap } from 'lucide-react';

import './Home.css';

const TABS = ['All', 'Popular', 'DSA', 'Web Dev', 'Systems'];
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';

const generateDailyFlashcards = async (topic) => {
  const prompt = `You are a world-class Computer Science tutor and expert educator. Your task is to generate high-quality, engaging, and accurate flashcards for the topic: "${topic}".

Follow these STRICT guidelines:
1. Generate exactly 5 flashcards.
2. The "question" must be clear, concise, and thought-provoking.
3. The "answer" must be highly accurate but easy to understand. Use analogies if helpful. Include Time/Space complexity if applicable.
4. Keep the text brief enough to fit comfortably on a small mobile flashcard.
5. Provide a progressive learning curve: start with basic concepts and move to more advanced applications or tricky edge cases.
6. Use simple formatting like UPPERCASE for key terms or short code snippets.

CRITICAL: Return ONLY a valid JSON array. Do not wrap in markdown code blocks. Do not include introductory or concluding text. The JSON must exactly match this format:
[
  {
    "question": "What is a Binary Search Tree (BST)?",
    "answer": "A tree where every node's left child is smaller, and right child is greater. Complexity: O(log n) search on average."
  }
]`;
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.8
    })
  });
  if (!response.ok) throw new Error('API Error');
  const data = await response.json();
  const rawText = data.choices[0]?.message?.content || '[]';
  const jsonMatch = rawText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Failed to parse AI response into JSON array');
  return JSON.parse(jsonMatch[0]);
};

const idToSeed = (str) => str.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);

const Home = () => {
  const { user, quizzes, addQuiz } = useAppContext();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All');
  const [isGeneratingDaily, setIsGeneratingDaily] = useState(false);

  useEffect(() => {
    const checkDailyQuiz = async () => {
      const today = new Date().toLocaleDateString();
      // A daily quiz exists if there's a quiz with topic starting "Daily:" created today
      const hasDailyToday = quizzes.some(q => {
        if (!q.isDaily) return false;
        const qDate = new Date(q.createdAt).toLocaleDateString();
        return qDate === today;
      });
      if (!hasDailyToday && GROQ_API_KEY) {
        setIsGeneratingDaily(true);
        try {
          const topics = ['Graphs', 'Dynamic Programming', 'React Hooks', 'Node.js', 'System Design', 'SQL vs NoSQL', 'Sorting Algorithms'];
          const usedTopics = quizzes.filter(q => q.isDaily).map(q => q.topic);
          const fresh = topics.filter(t => !usedTopics.includes(`Daily: ${t}`));
          const pick = fresh.length > 0 ? fresh[Math.floor(Math.random() * fresh.length)] : topics[Math.floor(Math.random() * topics.length)];

          const cards = await generateDailyFlashcards(pick);
          const withIds = cards.map((c, i) => ({ id: `ai-${Date.now()}-${i}`, ...c }));
          addQuiz({
            topic: `Daily: ${pick}`,
            flashcards: withIds,
            isAI: true,
          });
        } catch (e) {
          console.error('Daily quiz generation failed:', e);
        } finally {
          setIsGeneratingDaily(false);
        }
      }
    };
    checkDailyQuiz();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today = new Date().toLocaleDateString();
  const dailyQuiz = quizzes.find(q => {
    if (!q.isDaily) return false;
    const qDate = new Date(q.createdAt).toLocaleDateString();
    return qDate === today;
  });
  const otherQuizzes = quizzes.filter(q => q.id !== dailyQuiz?.id);

  const displayQuizzes = activeTab === 'All'
    ? otherQuizzes
    : otherQuizzes.filter(q => q.topic.toLowerCase().includes(activeTab.toLowerCase()));

  return (
    <div className="home-container animate-fade-in">
      <div className="home-header">
        <div className="header-profile">
          <img src={user?.avatarUrl} alt="avatar" className="header-avatar" />
          <div className="header-info">
            <h2 className="header-name">{user?.name}</h2>
            <p className="header-location">San Francisco</p>
          </div>
        </div>
        <button className="header-emoji-btn">😉</button>
      </div>

      <div className="home-hero glass-card">
        <div className="home-hero-text">
          <h2>Ready to test yourself?</h2>
          <p>Mix all your cards in a random quiz</p>
        </div>
        <button className="home-hero-btn" onClick={() => navigate('/quiz-mode')}>
          <Zap size={20} fill="#0E0A12" />
          Quiz Me
        </button>
      </div>

      <h3 className="section-title">Courses</h3>
      <div className="tabs-container">
        <button className="tab-pill filter-tab"><Filter size={16} /></button>
        {TABS.map(tab => (
          <button
            key={tab}
            className={`tab-pill ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {isGeneratingDaily ? (
        <div className="featured-card glass-card" style={{ height: 280, display:'flex', justifyContent:'center', alignItems:'center' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>⚡ Generating your Daily Quiz…</p>
        </div>
      ) : dailyQuiz ? (
        <div className="featured-card" onClick={() => navigate(`/play/${dailyQuiz.id}`)}
        >
          <QuizImage
            topic={dailyQuiz.topic}
            seed={42}
          />
          <div className="featured-tag">Daily ⚡</div>
          <div className="featured-overlay glass-card">
            <div className="featured-text">
              <h4>Daily Quiz</h4>
              <p>{dailyQuiz.topic.replace(/^daily:\s*/i, '')}</p>
            </div>
            <button className="play-circle-btn">
              <Play size={20} fill="#150C17" color="#150C17" />
            </button>
          </div>
        </div>
      ) : !GROQ_API_KEY ? (
        <div className="featured-card glass-card" style={{ height: 280, display:'flex', justifyContent:'center', alignItems:'center', flexDirection: 'column', gap: '8px' }}>
          <Zap size={32} color="#A855F7" opacity={0.5} />
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Missing Groq API Key</p>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 12, textAlign: 'center', padding: '0 20px' }}>Add VITE_GROQ_API_KEY in .env to enable Daily AI Quizzes</p>
        </div>
      ) : null}

      <div className="secondary-cards">
        {displayQuizzes.map((quiz) => (
          <div key={quiz.id} className="secondary-card" onClick={() => navigate(`/play/${quiz.id}`)}>
            <QuizImage
              topic={quiz.topic}
              seed={idToSeed(quiz.id)}
            />
            <div className="featured-tag">5 min</div>
            <div className="secondary-overlay glass-card">
              <div className="featured-text">
                <h4 style={{ fontSize: 14, marginBottom: 2 }}>{quiz.topic}</h4>
                <p style={{ fontSize: 11, opacity: 0.8 }}>{quiz.flashcards.length} cards</p>
              </div>
              <button className="play-square-btn">
                <Play size={16} fill="#150C17" color="#150C17" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ height: 100 }} />
    </div>
  );
};

export default Home;
