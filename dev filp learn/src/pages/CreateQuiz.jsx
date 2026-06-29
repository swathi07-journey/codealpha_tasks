import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft, Plus, Trash2, Pencil, Check, Eye, EyeOff, Palette, Type, Save, ChevronRight, ChevronLeft, RotateCcw } from 'lucide-react';
import './CreateQuiz.css';

// Card theme presets
const CARD_THEMES = [
  { id: 'midnight', label: 'Midnight', front: 'linear-gradient(135deg,#1a0e2e,#0e0a12)', back: 'linear-gradient(135deg,#0a1a1a,#0e1a0e)', accent: '#FFC715', text: '#F4EEFF' },
  { id: 'ocean',    label: 'Ocean',    front: 'linear-gradient(135deg,#0a1628,#0d2137)', back: 'linear-gradient(135deg,#071520,#0a2030)', accent: '#38BDF8', text: '#E0F2FE' },
  { id: 'forest',   label: 'Forest',   front: 'linear-gradient(135deg,#0d1f0d,#162016)', back: 'linear-gradient(135deg,#0a1a10,#0d1e0d)', accent: '#4ADE80', text: '#DCFCE7' },
  { id: 'rose',     label: 'Rose',     front: 'linear-gradient(135deg,#1f0d14,#260d18)', back: 'linear-gradient(135deg,#1a0a10,#200a14)', accent: '#F43F5E', text: '#FFE4E6' },
  { id: 'violet',   label: 'Violet',   front: 'linear-gradient(135deg,#150d26,#1c0d2e)', back: 'linear-gradient(135deg,#100a1e,#160a24)', accent: '#A855F7', text: '#F3E8FF' },
  { id: 'amber',    label: 'Amber',    front: 'linear-gradient(135deg,#1f1200,#261800)', back: 'linear-gradient(135deg,#1a0f00,#1e1200)', accent: '#F59E0B', text: '#FEF3C7' },
];

const FONT_SIZES = ['Small', 'Medium', 'Large'];
const FONT_SIZE_MAP = { Small: '13px', Medium: '15px', Large: '18px' };

const DEFAULT_STYLE = { theme: CARD_THEMES[0], fontSize: 'Medium', bold: false, italic: false };

const LiveCardPreview = ({ question, answer, style, flipped, onFlip }) => {
  const theme = style.theme;
  const fs = FONT_SIZE_MAP[style.fontSize];
  return (
    <div className="cq-preview-wrap" onClick={onFlip}>
      <div className={`cq-preview-inner ${flipped ? 'flipped' : ''}`}>
        <div className="cq-prev-face cq-prev-front" style={{ background: theme.front, border: `1.5px solid ${theme.accent}30` }}>
          <span className="cq-prev-label" style={{ color: theme.accent }}>Question</span>
          <p className="cq-prev-text" style={{ color: theme.text, fontSize: fs, fontWeight: style.bold ? 700 : 400, fontStyle: style.italic ? 'italic' : 'normal' }}>
            {question || 'Your question will appear here…'}
          </p>
          <span className="cq-prev-tap" style={{ color: theme.accent, opacity: 0.5 }}>Tap to flip ↻</span>
        </div>
        <div className="cq-prev-face cq-prev-back" style={{ background: theme.back, border: `1.5px solid ${theme.accent}30` }}>
          <span className="cq-prev-label" style={{ color: theme.accent }}>Answer</span>
          <p className="cq-prev-text" style={{ color: theme.text, fontSize: fs, fontWeight: style.bold ? 700 : 400, fontStyle: style.italic ? 'italic' : 'normal' }}>
            {answer || 'Your answer will appear here…'}
          </p>
        </div>
      </div>
    </div>
  );
};

const CreateQuiz = () => {
  const { addQuiz } = useAppContext();
  const navigate = useNavigate();

  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [flashcards, setFlashcards] = useState([]);
  const [editIndex, setEditIndex] = useState(null);
  const [saved, setSaved] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [showStylePanel, setShowStylePanel] = useState(false);
  const [cardStyle, setCardStyle] = useState(DEFAULT_STYLE);
  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'list'
  const [browseIdx, setBrowseIdx] = useState(0);
  const [browseFlipped, setBrowseFlipped] = useState(false);

  const handleAdd = () => {
    if (!question.trim() || !answer.trim()) return;
    if (editIndex !== null) {
      const updated = [...flashcards];
      updated[editIndex] = { id: updated[editIndex].id, question, answer, style: { ...cardStyle } };
      setFlashcards(updated);
      setEditIndex(null);
    } else {
      setFlashcards(prev => [...prev, { id: `card-${Date.now()}`, question, answer, style: { ...cardStyle } }]);
    }
    setQuestion('');
    setAnswer('');
    setPreviewFlipped(false);
    if (flashcards.length >= 0) setActiveTab('list');
  };

  const handleEdit = (idx) => {
    setQuestion(flashcards[idx].question);
    setAnswer(flashcards[idx].answer);
    setCardStyle(flashcards[idx].style || DEFAULT_STYLE);
    setEditIndex(idx);
    setActiveTab('form');
    setPreviewFlipped(false);
  };

  const handleDelete = (idx) => {
    setFlashcards(prev => prev.filter((_, i) => i !== idx));
    if (browseIdx >= flashcards.length - 1) setBrowseIdx(Math.max(0, flashcards.length - 2));
  };

  const handleSave = () => {
    if (flashcards.length === 0 || !topic.trim()) return;
    addQuiz({ id: `quiz-${Date.now()}`, topic: topic.trim(), flashcards, createdAt: Date.now() });
    setSaved(true);
    setTimeout(() => navigate('/'), 1000);
  };

  const handleCancel = () => { setQuestion(''); setAnswer(''); setEditIndex(null); };

  const currentBrowseCard = flashcards[browseIdx];

  return (
    <div className="cq-container animate-slide-up">
      {/* Header */}
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <h2>{editIndex !== null ? 'Edit Card' : 'Create Quiz'}</h2>
        {flashcards.length > 0 && (
          <button className="cq-save-header-btn" onClick={handleSave} disabled={!topic.trim() || saved}>
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saved ? 'Saved!' : 'Save'}
          </button>
        )}
        {flashcards.length === 0 && <div style={{ width: 42 }} />}
      </div>

      {/* Topic */}
      <div className="cq-topic-wrap">
        <input
          className="cq-topic-input"
          type="text"
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="Quiz topic name…"
        />
        <span className="cq-card-count">{flashcards.length} cards</span>
      </div>

      {/* Tab Bar */}
      <div className="cq-tabs">
        <button className={`cq-tab ${activeTab === 'form' ? 'active' : ''}`} onClick={() => setActiveTab('form')}>
          <Plus size={15} /> Add Card
        </button>
        <button className={`cq-tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')} disabled={flashcards.length === 0}>
          <Eye size={15} /> Preview ({flashcards.length})
        </button>
      </div>

      {/* ── FORM TAB ── */}
      {activeTab === 'form' && (
        <>
          {/* Live Preview */}
          <LiveCardPreview
            question={question}
            answer={answer}
            style={cardStyle}
            flipped={previewFlipped}
            onFlip={() => setPreviewFlipped(p => !p)}
          />
          <p className="cq-preview-hint">↑ Live preview — tap to flip</p>

          {/* Style Button */}
          <button className="cq-style-toggle" onClick={() => setShowStylePanel(p => !p)}>
            <Palette size={15} />
            Customize Card Style
            <ChevronRight size={14} className={showStylePanel ? 'rotated' : ''} />
          </button>

          {/* Style Panel */}
          {showStylePanel && (
            <div className="cq-style-panel glass-card animate-slide-up">
              {/* Themes */}
              <p className="cq-style-label">Theme</p>
              <div className="cq-theme-grid">
                {CARD_THEMES.map(t => (
                  <button
                    key={t.id}
                    className={`cq-theme-pill ${cardStyle.theme.id === t.id ? 'active' : ''}`}
                    style={{ background: t.front, borderColor: cardStyle.theme.id === t.id ? t.accent : 'transparent' }}
                    onClick={() => setCardStyle(s => ({ ...s, theme: t }))}
                  >
                    <span style={{ color: t.accent }}>●</span>
                    <span style={{ color: t.text, fontSize: 11 }}>{t.label}</span>
                    {cardStyle.theme.id === t.id && <Check size={10} color={t.accent} />}
                  </button>
                ))}
              </div>

              {/* Font Size */}
              <p className="cq-style-label" style={{ marginTop: 16 }}>Text Size</p>
              <div className="cq-font-size-row">
                {FONT_SIZES.map(fs => (
                  <button
                    key={fs}
                    className={`cq-font-pill ${cardStyle.fontSize === fs ? 'active' : ''}`}
                    onClick={() => setCardStyle(s => ({ ...s, fontSize: fs }))}
                  >
                    {fs}
                  </button>
                ))}
              </div>

              {/* Bold / Italic */}
              <p className="cq-style-label" style={{ marginTop: 16 }}>Text Style</p>
              <div className="cq-text-style-row">
                <button
                  className={`cq-ts-btn ${cardStyle.bold ? 'active' : ''}`}
                  onClick={() => setCardStyle(s => ({ ...s, bold: !s.bold }))}
                >
                  <strong>B</strong>
                </button>
                <button
                  className={`cq-ts-btn ${cardStyle.italic ? 'active' : ''}`}
                  onClick={() => setCardStyle(s => ({ ...s, italic: !s.italic }))}
                >
                  <em>I</em>
                </button>
                <button className="cq-ts-btn" onClick={() => setCardStyle(DEFAULT_STYLE)}>
                  <RotateCcw size={13} /> Reset
                </button>
              </div>
            </div>
          )}

          {/* Question + Answer Inputs */}
          <div className="cq-form-card glass-card">
            <div className="input-group">
              <label>Question</label>
              <textarea
                className="dark-input dark-textarea"
                value={question}
                onChange={e => setQuestion(e.target.value)}
                placeholder="What is a Binary Search Tree?"
                rows={3}
              />
            </div>
            <div className="input-group">
              <label>Answer</label>
              <textarea
                className="dark-input dark-textarea"
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                placeholder="A BST is a tree where left child < node < right child…"
                rows={3}
              />
            </div>
            <div className="cq-form-actions">
              <button className="cq-add-btn" onClick={handleAdd} disabled={!question.trim() || !answer.trim()}>
                <Plus size={18} />
                {editIndex !== null ? 'Update Card' : 'Add Flashcard'}
              </button>
              {editIndex !== null && (
                <button className="cq-cancel-btn" onClick={handleCancel}>Cancel</button>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── LIST / PREVIEW TAB ── */}
      {activeTab === 'list' && flashcards.length > 0 && (
        <>
          {/* Carousel Preview */}
          <div className="cq-browse-header">
            <button className="cq-nav-btn" onClick={() => { setBrowseIdx(p => Math.max(0,p-1)); setBrowseFlipped(false); }} disabled={browseIdx === 0}>
              <ChevronLeft size={18} />
            </button>
            <span className="cq-browse-count">{browseIdx + 1} / {flashcards.length}</span>
            <button className="cq-nav-btn" onClick={() => { setBrowseIdx(p => Math.min(flashcards.length-1,p+1)); setBrowseFlipped(false); }} disabled={browseIdx === flashcards.length - 1}>
              <ChevronRight size={18} />
            </button>
          </div>

          <LiveCardPreview
            question={currentBrowseCard.question}
            answer={currentBrowseCard.answer}
            style={currentBrowseCard.style || DEFAULT_STYLE}
            flipped={browseFlipped}
            onFlip={() => setBrowseFlipped(p => !p)}
          />
          <p className="cq-preview-hint">↑ Tap card to flip</p>

          <div className="cq-browse-actions">
            <button className="cq-icon-btn edit" onClick={() => handleEdit(browseIdx)}>
              <Pencil size={15} /> Edit
            </button>
            <button className="cq-icon-btn delete" onClick={() => handleDelete(browseIdx)}>
              <Trash2 size={15} /> Delete
            </button>
          </div>

          {/* Card List */}
          <p className="cq-style-label" style={{ marginTop: 24, marginBottom: 10 }}>All Cards</p>
          <div className="cq-card-list">
            {flashcards.map((card, idx) => (
              <div
                key={card.id}
                className={`cq-list-item glass-card ${browseIdx === idx ? 'active' : ''}`}
                onClick={() => { setBrowseIdx(idx); setBrowseFlipped(false); }}
              >
                <div className="cq-list-dot" style={{ background: (card.style?.theme || DEFAULT_STYLE.theme).accent }}>
                  {idx + 1}
                </div>
                <div className="cq-list-content">
                  <p className="cq-list-q">{card.question}</p>
                  <p className="cq-list-a">{card.answer}</p>
                </div>
                <div className="cq-list-actions">
                  <button className="icon-action edit" onClick={e => { e.stopPropagation(); handleEdit(idx); }}>
                    <Pencil size={14} />
                  </button>
                  <button className="icon-action delete" onClick={e => { e.stopPropagation(); handleDelete(idx); }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Save Full Button */}
      {flashcards.length > 0 && (
        <button className="cq-save-btn" onClick={handleSave} disabled={!topic.trim() || saved}>
          {saved ? <><Check size={18} /> Saved!</> : <><Save size={18} /> Save Quiz Collection ({flashcards.length} cards)</>}
        </button>
      )}

      <div style={{ height: 100 }} />
    </div>
  );
};

export default CreateQuiz;
