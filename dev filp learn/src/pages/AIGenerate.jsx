import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft, Wand2, Loader2, Save, Check, AlertCircle, ChevronLeft, ChevronRight, Sparkles, Pencil, Trash2, RefreshCw } from 'lucide-react';
import './AIGenerate.css';

const TOPIC_SUGGESTIONS = [
  'Arrays & Strings', 'Linked Lists', 'Stack & Queue',
  'Binary Trees', 'Graph Algorithms', 'Dynamic Programming',
  'Sorting Algorithms', 'Hash Tables', 'Operating Systems', 'DBMS',
  'React Hooks', 'Node.js', 'System Design', 'SQL vs NoSQL',
];

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';

const generateFlashcardsFromGroq = async (topic) => {
  const prompt = `You are a world-class Computer Science tutor and expert educator. Your task is to generate high-quality, engaging, and accurate flashcards for the topic: "${topic}".

Follow these STRICT guidelines:
1. Generate exactly 8 flashcards.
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
      temperature: 0.7,
      max_tokens: 2000,
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err?.error?.message || 'Groq API error');
  }

  const data = await response.json();
  const rawText = data.choices[0]?.message?.content || '[]';
  const jsonMatch = rawText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Could not parse AI response');
  return JSON.parse(jsonMatch[0]);
};

// Mini flip card for preview
const PreviewCard = ({ card, isFlipped, onFlip }) => (
  <div className={`ai-preview-card ${isFlipped ? 'flipped' : ''}`} onClick={onFlip}>
    <div className="ai-preview-inner">
      <div className="ai-prev-face ai-prev-front">
        <span className="ai-prev-label">Question</span>
        <p className="ai-prev-text">{card.question}</p>
        <span className="ai-prev-tap">Tap to flip ↻</span>
      </div>
      <div className="ai-prev-face ai-prev-back">
        <span className="ai-prev-label">Answer</span>
        <p className="ai-prev-text">{card.answer}</p>
      </div>
    </div>
  </div>
);

const AIGenerate = () => {
  const { addQuiz } = useAppContext();
  const navigate = useNavigate();

  const [topic, setTopic] = useState('');
  const [flashcards, setFlashcards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);
  const [editQ, setEditQ] = useState('');
  const [editA, setEditA] = useState('');

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    if (!GROQ_API_KEY) { setError('⚠️ VITE_GROQ_API_KEY not set. Add it to your .env file.'); return; }
    setLoading(true);
    setError('');
    setFlashcards([]);
    setSaved(false);
    setPreviewIdx(0);
    setEditingIdx(null);
    try {
      const cards = await generateFlashcardsFromGroq(topic);
      const withIds = cards.map((c, i) => ({ id: `ai-${Date.now()}-${i}`, ...c }));
      setFlashcards(withIds);
    } catch (e) {
      setError(e.message || 'Failed to generate. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!flashcards.length) return;
    addQuiz({ id: `quiz-${Date.now()}`, topic: topic.trim(), flashcards, createdAt: Date.now(), isAI: true });
    setSaved(true);
    setTimeout(() => navigate('/'), 1200);
  };

  const startEdit = (idx) => {
    setEditingIdx(idx);
    setEditQ(flashcards[idx].question);
    setEditA(flashcards[idx].answer);
  };
  const saveEdit = () => {
    const updated = [...flashcards];
    updated[editingIdx] = { ...updated[editingIdx], question: editQ, answer: editA };
    setFlashcards(updated);
    setEditingIdx(null);
  };
  const deleteCard = (idx) => {
    setFlashcards(prev => prev.filter((_, i) => i !== idx));
    if (previewIdx >= flashcards.length - 1) setPreviewIdx(Math.max(0, flashcards.length - 2));
  };

  const prevCard = () => { setPreviewIdx(p => Math.max(0, p-1)); setPreviewFlipped(false); setEditingIdx(null); };
  const nextCard = () => { setPreviewIdx(p => Math.min(flashcards.length-1, p+1)); setPreviewFlipped(false); setEditingIdx(null); };

  return (
    <div className="ai-container animate-slide-up">
      {/* Header */}
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <h2>AI Generator</h2>
        <div style={{ width: 42 }} />
      </div>

      {/* Hero Banner */}
      <div className="ai-hero-banner">
        <div className="ai-hero-orb" />
        <div className="ai-hero-content">
          <div className="ai-hero-icon animate-float"><Wand2 size={32} color="#A855F7" /></div>
          <div>
            <h3>Generate with AI</h3>
            <p>Powered by Groq LLaMA-3 — enter any CS/DSA topic</p>
          </div>
        </div>
        <div className="ai-model-badge">
          <Sparkles size={11} />
          LLaMA-3.3-70B
        </div>
      </div>

      {/* Topic Input */}
      <div className="ai-input-row">
        <input
          className="dark-input ai-topic-input"
          type="text"
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="Enter topic…  e.g. Dynamic Programming"
          onKeyDown={e => e.key === 'Enter' && handleGenerate()}
        />
      </div>

      {/* Topic Chips */}
      <div className="ai-chips-wrap">
        {TOPIC_SUGGESTIONS.map(t => (
          <button
            key={t}
            className={`ai-chip ${topic === t ? 'active' : ''}`}
            onClick={() => setTopic(t)}
          >{t}</button>
        ))}
      </div>

      {/* Generate Button */}
      <button className="ai-generate-btn" onClick={handleGenerate} disabled={loading || !topic.trim()}>
        {loading
          ? <><Loader2 size={18} className="spin" /> Generating your flashcards…</>
          : <><Wand2 size={18} /> Generate 8 Flashcards with AI</>
        }
      </button>

      {/* Loading skeleton */}
      {loading && (
        <div className="ai-loading-cards">
          {[1,2,3].map(i => (
            <div key={i} className="ai-skeleton" style={{ animationDelay: `${i*0.15}s` }} />
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="ai-error-box">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Generated Flashcards */}
      {flashcards.length > 0 && (
        <div className="ai-results animate-slide-up">
          <div className="ai-results-header">
            <div>
              <h3 className="ai-results-title">Generated Cards</h3>
              <p className="ai-results-sub">{flashcards.length} flashcards • Tap to flip, edit to refine</p>
            </div>
            <button className="ai-regen-btn" onClick={handleGenerate} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
          </div>

          {/* Flip Preview */}
          <div className="ai-preview-nav">
            <button className="cq-nav-btn" onClick={prevCard} disabled={previewIdx === 0}><ChevronLeft size={18} /></button>
            <span className="ai-preview-counter">{previewIdx + 1} / {flashcards.length}</span>
            <button className="cq-nav-btn" onClick={nextCard} disabled={previewIdx === flashcards.length - 1}><ChevronRight size={18} /></button>
          </div>

          {editingIdx === previewIdx ? (
            /* Edit Form */
            <div className="ai-edit-form glass-card animate-scale-in">
              <p className="cq-style-label">Editing Card {previewIdx + 1}</p>
              <div className="input-group">
                <label>Question</label>
                <textarea className="dark-input dark-textarea" value={editQ} onChange={e => setEditQ(e.target.value)} rows={3} />
              </div>
              <div className="input-group">
                <label>Answer</label>
                <textarea className="dark-input dark-textarea" value={editA} onChange={e => setEditA(e.target.value)} rows={3} />
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button className="cq-add-btn" style={{ flex:1, padding:'12px' }} onClick={saveEdit}><Check size={16} /> Save</button>
                <button className="cq-cancel-btn" style={{ flex:1, padding:'12px' }} onClick={() => setEditingIdx(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <PreviewCard
                card={flashcards[previewIdx]}
                isFlipped={previewFlipped}
                onFlip={() => setPreviewFlipped(p => !p)}
              />
              <div className="ai-card-actions">
                <button className="cq-icon-btn edit" onClick={() => startEdit(previewIdx)}>
                  <Pencil size={14} /> Edit
                </button>
                <button className="cq-icon-btn delete" onClick={() => deleteCard(previewIdx)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </>
          )}

          {/* All Cards List */}
          <div className="ai-card-list">
            {flashcards.map((card, idx) => (
              <div
                key={card.id}
                className={`ai-list-item glass-card ${previewIdx === idx ? 'active' : ''}`}
                onClick={() => { setPreviewIdx(idx); setPreviewFlipped(false); setEditingIdx(null); }}
              >
                <div className="ai-list-num">{idx + 1}</div>
                <div className="ai-list-body">
                  <p className="ai-list-q">{card.question}</p>
                  <p className="ai-list-a">{card.answer}</p>
                </div>
                <div className="cq-list-actions">
                  <button className="icon-action edit" onClick={e => { e.stopPropagation(); startEdit(idx); setPreviewIdx(idx); }}>
                    <Pencil size={13} />
                  </button>
                  <button className="icon-action delete" onClick={e => { e.stopPropagation(); deleteCard(idx); }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Save */}
          <button className="ai-save-btn" onClick={handleSave} disabled={saved}>
            {saved
              ? <><Check size={18} /> Saved! Redirecting…</>
              : <><Save size={18} /> Save to My Collection</>
            }
          </button>
        </div>
      )}

      <div style={{ height: 100 }} />
    </div>
  );
};

export default AIGenerate;
