import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

// ── Helper to load/save to localStorage ──────────────────────────────────────
const loadLocal = (key, defaultVal) => {
  const item = localStorage.getItem(key);
  if (!item) return defaultVal;
  try { return JSON.parse(item); } catch { return defaultVal; }
};

const saveLocal = (key, val) => {
  localStorage.setItem(key, JSON.stringify(val));
};

// ─────────────────────────────────────────────────────────────────────────────

export const AppProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [progress, setProgress] = useState({
    totalAttempted: 0,
    totalCorrect: 0,
    currentStreak: 0,
    lastPlayedDate: null,
    dailyGoal: 20,
    todayAttempted: 0,
    todayDate: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(true);

  // ── Session bootstrap ───────────────────────────────────────────────────────
  useEffect(() => {
    // Check if we have an active session
    const activeUser = loadLocal('devtech_session', null);
    if (activeUser) {
      setUser(activeUser);
      fetchUserData(activeUser.id);
    } else {
      setLoading(false);
    }
  }, []);

  // ── Fetch all user data from Local Storage ──────────────────────────────────
  const fetchUserData = async (userId) => {
    try {
      // Quizzes
      const allQuizzes = loadLocal('devtech_quizzes', []);
      const userQuizzes = allQuizzes
        .filter(q => q.userId === userId)
        .sort((a, b) => b.createdAt - a.createdAt);
      setQuizzes(userQuizzes);

      // User progress
      const today = new Date().toISOString().split('T')[0];
      const allProgress = loadLocal('devtech_progress', {});
      const userProg = allProgress[userId];

      if (userProg) {
        let p = { ...userProg };
        const needsReset = p.todayDate !== today;
        if (needsReset) {
          p.todayAttempted = 0;
          p.todayDate = today;
          // Save reset state
          allProgress[userId] = p;
          saveLocal('devtech_progress', allProgress);
        }
        setProgress(p);
      } else {
        // First-time user — create row
        const initProg = {
          totalAttempted: 0, totalCorrect: 0,
          currentStreak: 0, lastPlayedDate: null,
          dailyGoal: 20, todayAttempted: 0, todayDate: today,
        };
        allProgress[userId] = initProg;
        saveLocal('devtech_progress', allProgress);
        setProgress(initProg);
      }
    } catch (err) {
      console.error('fetchUserData error:', err);
    } finally {
      setLoading(false);
    }
  };

  // ── Auth actions ────────────────────────────────────────────────────────────
  const login = async (email, password) => {
    const users = loadLocal('devtech_users', {});
    const normalizedEmail = email.toLowerCase().trim();
    
    if (!users[normalizedEmail] || users[normalizedEmail].password !== password) {
      throw new Error('Invalid login credentials');
    }

    const authUser = users[normalizedEmail].profile;
    saveLocal('devtech_session', authUser);
    setUser(authUser);
    fetchUserData(authUser.id);
    
    return { user: { user_metadata: { name: authUser.name, avatar_url: authUser.avatarUrl } } };
  };

  const signUp = async (email, password) => {
    const users = loadLocal('devtech_users', {});
    const normalizedEmail = email.toLowerCase().trim();

    if (users[normalizedEmail]) {
      throw new Error('User already exists');
    }

    const newUser = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      email: normalizedEmail,
      name: normalizedEmail.split('@')[0],
      avatarUrl: '',
      baseDescription: 'A 3D Pixar style character',
    };

    users[normalizedEmail] = { password, profile: newUser };
    saveLocal('devtech_users', users);
    
    // Auto-login
    saveLocal('devtech_session', newUser);
    setUser(newUser);
    fetchUserData(newUser.id);

    return { user: { user_metadata: { name: newUser.name, avatar_url: newUser.avatarUrl } }, session: true };
  };

  const updateProfile = async (name, avatarUrl, baseDescription) => {
    if (!user) return;
    
    const users = loadLocal('devtech_users', {});
    if (users[user.email]) {
      users[user.email].profile = { ...users[user.email].profile, name, avatarUrl, baseDescription };
      saveLocal('devtech_users', users);
    }

    const updatedUser = { ...user, name, avatarUrl, baseDescription };
    saveLocal('devtech_session', updatedUser);
    setUser(updatedUser);
  };

  const logout = async () => {
    localStorage.removeItem('devtech_session');
    setUser(null);
    setQuizzes([]);
  };

  // ── Quiz actions ────────────────────────────────────────────────────────────
  const addQuiz = async (quiz) => {
    if (!user) return;

    const newQuiz = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      userId: user.id,
      topic: quiz.topic,
      isAI: quiz.isAI ?? false,
      createdAt: Date.now(),
      flashcards: quiz.flashcards.map(fc => ({
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + Math.random(),
        question: fc.question,
        answer: fc.answer,
      })),
      isDaily: (quiz.topic || '').toLowerCase().startsWith('daily:')
    };

    const allQuizzes = loadLocal('devtech_quizzes', []);
    allQuizzes.push(newQuiz);
    saveLocal('devtech_quizzes', allQuizzes);

    setQuizzes(prev => [newQuiz, ...prev]);
    return newQuiz;
  };

  const deleteQuiz = async (id) => {
    if (!user) return;
    
    let allQuizzes = loadLocal('devtech_quizzes', []);
    allQuizzes = allQuizzes.filter(q => q.id !== id);
    saveLocal('devtech_quizzes', allQuizzes);

    setQuizzes(prev => prev.filter(q => q.id !== id));
  };

  // ── Progress actions ────────────────────────────────────────────────────────
  const updateProgress = async (attempted, correct) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];

    setProgress(prev => {
      const newStreak = prev.lastPlayedDate !== today ? prev.currentStreak + 1 : prev.currentStreak;
      const next = {
        ...prev,
        totalAttempted:  prev.totalAttempted + attempted,
        totalCorrect:    prev.totalCorrect + correct,
        todayAttempted:  prev.todayAttempted + attempted,
        lastPlayedDate:  today,
        currentStreak:   newStreak,
        todayDate:       today,
      };

      const allProgress = loadLocal('devtech_progress', {});
      allProgress[user.id] = next;
      saveLocal('devtech_progress', allProgress);

      return next;
    });
  };

  return (
    <AppContext.Provider value={{
      user, loading,
      login, signUp, updateProfile, logout,
      quizzes, addQuiz, deleteQuiz,
      progress, updateProgress,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
