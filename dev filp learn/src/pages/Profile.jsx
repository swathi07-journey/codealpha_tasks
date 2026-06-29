import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import ProgressBar from '../components/ProgressBar';
import {
  Flame, BookOpen, Target, TrendingUp, LogOut, ChevronRight,
  Zap, Star, Shield, Award, Clock, Layers, Brain, Rocket, Medal, Crown
} from 'lucide-react';
import './Profile.css';

const ACHIEVEMENTS = [
  // Cards studied milestones
  { id: 'beginner',    label: 'First Steps',    icon: '🌱', desc: 'Answer 1 question',   req: 1,   field: 'totalAttempted', color: '#4ADE80' },
  { id: 'curious',     label: 'Curious Mind',   icon: '🔍', desc: '10 answers',          req: 10,  field: 'totalAttempted', color: '#38BDF8' },
  { id: 'learner',     label: 'Dedicated',      icon: '📚', desc: '25 answers',          req: 25,  field: 'totalAttempted', color: '#A78BFA' },
  { id: 'fifty',       label: 'Half Century',   icon: '5️⃣0️⃣', desc: '50 answers',      req: 50,  field: 'totalAttempted', color: '#FFC715' },
  { id: 'century',     label: 'Centurion',      icon: '💯', desc: '100 answers',         req: 100, field: 'totalAttempted', color: '#F59E0B' },
  { id: 'expert',      label: 'Expert',         icon: '🏆', desc: '200 answers',         req: 200, field: 'totalAttempted', color: '#F43F5E' },
  { id: 'master',      label: 'Master',         icon: '👑', desc: '500 answers',         req: 500, field: 'totalAttempted', color: '#EC4899' },

  // Accuracy milestones
  { id: 'accurate50',  label: 'Sharp Mind',     icon: '🎯', desc: '10+ correct answers', req: 10,  field: 'totalCorrect',   color: '#10B981' },
  { id: 'accurate100', label: 'Precision',      icon: '⭐', desc: '50+ correct answers', req: 50,  field: 'totalCorrect',   color: '#FFC715' },
  { id: 'accurate200', label: 'Unstoppable',    icon: '🚀', desc: '100 correct answers', req: 100, field: 'totalCorrect',   color: '#F59E0B' },

  // Streak milestones
  { id: 'streak2',     label: '2-Day Streak',   icon: '🔥', desc: '2-day streak',        req: 2,   field: 'currentStreak',  color: '#FB923C' },
  { id: 'streak5',     label: 'On Fire',        icon: '🌟', desc: '5-day streak',        req: 5,   field: 'currentStreak',  color: '#FDE047' },
  { id: 'streak7',     label: 'Week Warrior',   icon: '⚡', desc: '7-day streak',        req: 7,   field: 'currentStreak',  color: '#60A5FA' },
  { id: 'streak14',    label: 'Fortnight',      icon: '💎', desc: '14-day streak',       req: 14,  field: 'currentStreak',  color: '#A78BFA' },
  { id: 'streak30',    label: 'Legend',         icon: '🦁', desc: '30-day streak',       req: 30,  field: 'currentStreak',  color: '#F43F5E' },
];

const LEVEL_THRESHOLDS = [
  { min: 0,   label: 'Beginner',     color: '#4ADE80' },
  { min: 25,  label: 'Explorer',     color: '#38BDF8' },
  { min: 75,  label: 'Intermediate', color: '#A78BFA' },
  { min: 150, label: 'Advanced',     color: '#FFC715' },
  { min: 300, label: 'Expert',       color: '#F59E0B' },
  { min: 500, label: 'Master',       color: '#F43F5E' },
];

function getLevel(totalAttempted) {
  let level = LEVEL_THRESHOLDS[0];
  for (const l of LEVEL_THRESHOLDS) {
    if (totalAttempted >= l.min) level = l;
    else break;
  }
  return level;
}

function getNextLevel(totalAttempted) {
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalAttempted < LEVEL_THRESHOLDS[i].min) return LEVEL_THRESHOLDS[i];
  }
  return null;
}

const Profile = () => {
  const { user, quizzes, progress, logout } = useAppContext();
  const navigate = useNavigate();
  const [achFilter, setAchFilter] = useState('all'); // all | unlocked | locked

  const accuracy = progress.totalAttempted > 0
    ? Math.round((progress.totalCorrect / progress.totalAttempted) * 100)
    : 0;

  const level = getLevel(progress.totalAttempted);
  const nextLevel = getNextLevel(progress.totalAttempted);
  const levelProgress = nextLevel
    ? Math.min(100, Math.round(((progress.totalAttempted - level.min) / (nextLevel.min - level.min)) * 100))
    : 100;

  const isUnlocked = (ach) => progress[ach.field] >= ach.req;

  const unlockedCount = ACHIEVEMENTS.filter(isUnlocked).length;

  const filteredAch = ACHIEVEMENTS.filter(a => {
    if (achFilter === 'unlocked') return isUnlocked(a);
    if (achFilter === 'locked')   return !isUnlocked(a);
    return true;
  });

  return (
    <div className="profile-container animate-fade-in">

      {/* ── Profile Hero ── */}
      <div className="profile-hero glass-card">
        <div className="profile-avatar-wrap">
          <img src={user?.avatarUrl} alt="avatar" className="profile-avatar" />
          <div className="profile-streak-badge">
            <Flame size={12} color="#F59E0B" />
            <span>{progress.currentStreak}</span>
          </div>
        </div>
        <h2 className="profile-name">{user?.name}</h2>
        <div className="level-badge" style={{ background: level.color + '22', border: `1px solid ${level.color}55`, color: level.color }}>
          {level.label}
        </div>

        {/* XP Bar */}
        <div className="profile-xp-wrap">
          <div className="profile-xp-bar">
            <div className="profile-xp-fill" style={{ width: `${levelProgress}%`, background: level.color }} />
          </div>
          {nextLevel
            ? <p className="profile-xp-label">{progress.totalAttempted} / {nextLevel.min} to {nextLevel.label}</p>
            : <p className="profile-xp-label">Max level reached! 🏆</p>
          }
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="profile-stats">
        <div className="ps-card glass-card">
          <BookOpen size={18} color="var(--primary)" />
          <span className="ps-val">{quizzes.length}</span>
          <span className="ps-label">Quizzes</span>
        </div>
        <div className="ps-card glass-card">
          <Target size={18} color="var(--success)" />
          <span className="ps-val">{accuracy}%</span>
          <span className="ps-label">Accuracy</span>
        </div>
        <div className="ps-card glass-card">
          <TrendingUp size={18} color="var(--secondary)" />
          <span className="ps-val">{progress.totalAttempted}</span>
          <span className="ps-label">Answered</span>
        </div>
        <div className="ps-card glass-card">
          <Flame size={18} color="#F59E0B" />
          <span className="ps-val">{progress.currentStreak}</span>
          <span className="ps-label">Streak</span>
        </div>
        <div className="ps-card glass-card">
          <Star size={18} color="#F43F5E" />
          <span className="ps-val">{progress.totalCorrect}</span>
          <span className="ps-label">Correct</span>
        </div>
        <div className="ps-card glass-card">
          <Award size={18} color="#38BDF8" />
          <span className="ps-val">{unlockedCount}/{ACHIEVEMENTS.length}</span>
          <span className="ps-label">Badges</span>
        </div>
      </div>

      {/* ── Daily Goal ── */}
      <div className="section-label-row"><h3>Today's Goal</h3></div>
      <div className="daily-glass glass-card">
        <ProgressBar
          current={progress.todayAttempted}
          total={progress.dailyGoal}
          label="Daily Goal"
        />
        <p className="daily-goal-hint">
          {progress.todayAttempted >= progress.dailyGoal
            ? '🎉 Daily goal reached!'
            : `${progress.dailyGoal - progress.todayAttempted} more cards to hit your goal`}
        </p>
      </div>

      {/* ── Achievements ── */}
      <div className="ach-header-row">
        <h3>Achievements <span className="ach-count">{unlockedCount}/{ACHIEVEMENTS.length}</span></h3>
        <div className="ach-filter-pills">
          {['all', 'unlocked', 'locked'].map(f => (
            <button
              key={f}
              className={`ach-filter-pill ${achFilter === f ? 'active' : ''}`}
              onClick={() => setAchFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="achievements-grid">
        {filteredAch.map((ach, i) => {
          const unlocked = isUnlocked(ach);
          return (
            <div
              key={ach.id}
              className={`ach-card glass-card ${unlocked ? 'unlocked' : 'locked'}`}
              style={unlocked ? { borderColor: ach.color + '55', background: ach.color + '10' } : {}}
            >
              <div className="ach-icon-wrap" style={unlocked ? { background: ach.color + '20' } : {}}>
                <span className="ach-icon">{ach.icon}</span>
              </div>
              <span className="ach-label">{ach.label}</span>
              <span className="ach-req">{ach.desc}</span>
              {unlocked && <div className="ach-check" style={{ background: ach.color }}>✓</div>}
            </div>
          );
        })}
      </div>

      {/* ── My Quizzes ── */}
      <div className="section-label-row"><h3>My Quizzes ({quizzes.length})</h3></div>
      {quizzes.length === 0 && (
        <div className="pq-empty glass-card">
          <Layers size={28} color="var(--text-muted)" />
          <p>No quizzes yet. Create or generate one!</p>
        </div>
      )}
      {quizzes.slice(0, 5).map(q => (
        <div key={q.id} className="pq-row glass-card" onClick={() => navigate(`/play/${q.id}`)}>
          <div className="pq-icon">{q.isAI ? '🤖' : '📝'}</div>
          <div className="pq-body">
            <p className="pq-topic">{q.topic}</p>
            <p className="pq-count">{q.flashcards.length} cards{q.isAI ? ' · AI' : ''}{q.isDaily ? ' · Daily' : ''}</p>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </div>
      ))}

      {/* ── Logout ── */}
      <button className="logout-btn" onClick={async () => { await logout(); navigate('/login'); }}>
        <LogOut size={16} /> Sign Out
      </button>

      <div style={{ height: 100 }} />
    </div>
  );
};

export default Profile;
