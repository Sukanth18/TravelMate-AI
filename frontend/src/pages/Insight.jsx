import React, { useState } from 'react';
import * as api from '../api';

const Insight = () => {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("Abstractive");

  const handleSummarize = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setResult("");
    try {
      const resp = await api.summarize(input, mode);
      if (resp.summary) {
        setResult(resp.summary);
      } else {
        setError("No summary returned. Please try again.");
      }
    } catch (e) {
      console.error(e);
      setError(`Failed to generate summary: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const KEYWORD_STYLES = [
    { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' }, // Emerald
    { bg: '#EEF2FF', color: '#4338CA', border: '#C7D2FE' }, // Indigo
    { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' }, // Amber
    { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4' }, // Teal
    { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' }, // Rose
  ];

  const renderInline = (text, seedIndex = 0) => {
    const tokens = [];
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;
    let kwCount = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(text.slice(lastIndex, match.index));
      }
      const raw = match[0];
      if (raw.startsWith('**') && raw.endsWith('**')) {
        const inner = raw.slice(2, -2).trim();
        const style = KEYWORD_STYLES[(seedIndex + kwCount) % KEYWORD_STYLES.length];
        kwCount += 1;
        tokens.push(
          <span
            key={`kw-${match.index}`}
            className="kw-highlight"
            style={{
              backgroundColor: style.bg,
              color: style.color,
              borderColor: style.border,
            }}
          >
            {inner}
          </span>
        );
      } else if (raw.startsWith('*') && raw.endsWith('*')) {
        tokens.push(
          <em key={`em-${match.index}`} className="em-text">
            {raw.slice(1, -1).trim()}
          </em>
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      tokens.push(text.slice(lastIndex));
    }
    return tokens;
  };

  const formatContent = (content) => {
    if (!content) return null;
    const lines = content.split('\n');
    let sectionIdx = 0;
    let inSubSection = false;

    return lines.map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) {
        inSubSection = false;
        return <div key={i} className="content-spacer" />;
      }

      // Markdown heading (### Title)
      if (/^#+\s*/.test(trimmed)) {
        const title = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '');
        return (
          <div key={i} className="summary-title">
            {title}
          </div>
        );
      }

      // Standalone bold title line: **Title**
      const standaloneBold = trimmed.match(/^\*\*([^*]+)\*\*$/);
      if (standaloneBold) {
        inSubSection = false;
        return (
          <div key={i} className="summary-title">
            {standaloneBold[1].trim()}
          </div>
        );
      }

      // Standalone italic closing note: *Note*
      const standaloneItalic = trimmed.match(/^\*([^*]+)\*$/);
      if (standaloneItalic) {
        return (
          <div key={i} className="summary-callout">
            {standaloneItalic[1].trim()}
          </div>
        );
      }

      // Bullet line starting with -, •, or single * (not **)
      const isDashBullet = /^[-•]\s+/.test(trimmed);
      const isStarBullet = /^\*\s+/.test(trimmed);
      if (isDashBullet || isStarBullet) {
        const body = trimmed.replace(/^[-•*]\s+/, '');
        const style = KEYWORD_STYLES[sectionIdx % KEYWORD_STYLES.length];

        // Header-only bullet like "- **Must-Do Experiences:**"
        const isSectionHeader = /^\*\*[^*]+:\*\*$/.test(body);
        if (isSectionHeader) {
          inSubSection = true;
          sectionIdx += 1;
          return (
            <div key={i} className="summary-section-label">
              <span className="bullet-dot" style={{ backgroundColor: style.color }} />
              {renderInline(body, sectionIdx)}
            </div>
          );
        }

        const useSubIndent = isStarBullet && inSubSection;
        const currentSeed = sectionIdx;
        if (isDashBullet) {
          inSubSection = false;
          sectionIdx += 1;
        }

        return (
          <div key={i} className={`content-line bullet ${useSubIndent ? 'sub-bullet' : ''}`}>
            <span className="bullet-dot" style={{ backgroundColor: style.color }} />
            <span className="bullet-body">{renderInline(body, currentSeed)}</span>
          </div>
        );
      }

      return (
        <div key={i} className="content-line">
          {renderInline(trimmed, sectionIdx)}
        </div>
      );
    });
  };

  return (
    <div className="insight-container animate-fade">
      <div className="text-center mb-60">
        <h1 className="huge-title">Insights <span className="highlight">& Summaries</span></h1>
        <p className="subtitle">Digest lengthy travel blogs in seconds with AI.</p>
      </div>

      <div className="layout-grid">
        <div className="input-side glass-panel">
          <h3>📝 Quick Summarizer</h3>
          <p>Paste the article content below</p>
          <textarea 
            rows="10" 
            placeholder="Paste your travel story here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          
          <div className="options-row">
            <div className={`opt ${mode === 'Abstractive' ? 'active' : ''}`} onClick={() => setMode('Abstractive')}>Abstractive</div>
            <div className={`opt ${mode === 'Extractive' ? 'active' : ''}`} onClick={() => setMode('Extractive')}>Extractive</div>
          </div>

          <button className="gen-btn" onClick={handleSummarize} disabled={loading}>
            {loading ? 'Thinking...' : '✨ Generate AI Snapshot'}
          </button>
        </div>

        <div className="output-side">
          {error && (
            <div className="error-card glass-panel animate-fade">
              <h3>⚠️ Error</h3>
              <div className="error-text">{error}</div>
            </div>
          )}
          {result ? (
            <div className="result-card glass-panel animate-fade">
              <div className="result-header">
                <h3>Snapshot Result</h3>
                <span className="mode-badge">{mode}</span>
              </div>
              <div className="result-text">{formatContent(result)}</div>
            </div>
          ) : !error ? (
            <div className="placeholder-card">
              Summaries will appear here after you click generate.
            </div>
          ) : null}
        </div>
      </div>

      <style jsx>{`
        .mb-60 { margin-bottom: 60px; }
        .huge-title { font-size: 5rem; margin: 0; }
        .highlight { color: var(--primary); }
        .subtitle { font-size: 1.2rem; color: var(--text-secondary); }

        .layout-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
        .input-side, .result-card, .error-card { padding: 30px; }
        .input-side h3, .result-card h3, .error-card h3 {
          font-size: 1.35rem;
          letter-spacing: -0.4px;
          margin-bottom: 6px;
        }
        .input-side > p { color: var(--text-secondary); font-size: 0.95rem; }
        .input-side textarea {
          width: 100%;
          border: 1.5px solid #E2E8F0;
          border-radius: 16px;
          padding: 18px;
          margin: 18px 0;
          font-family: inherit;
          font-size: 0.96rem;
          line-height: 1.6;
          outline: none;
          resize: vertical;
        }
        .input-side textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12); }

        .options-row { display: flex; gap: 10px; margin-bottom: 22px; }
        .opt { 
          padding: 8px 20px; 
          border-radius: 100px; 
          border: 1.5px solid #E2E8F0; 
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: 0.2s;
        }
        .opt.active { background: var(--primary-soft); color: var(--primary-dark); border-color: var(--primary); }

        .gen-btn {
          width: 100%;
          padding: 14px;
          border-radius: 14px;
          background: var(--primary-dark);
          color: white;
          border: none;
          font-weight: 800;
          font-size: 0.98rem;
        }
        .gen-btn:hover:not(:disabled) { background: var(--primary); }

        .result-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid #F1F5F9;
        }
        .result-header h3 { margin: 0; }
        .mode-badge {
          background: #ECFDF5;
          color: var(--primary-dark);
          border: 1px solid #A7F3D0;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 0.76rem;
          font-weight: 800;
        }

        .result-text { font-size: 0.96rem; line-height: 1.65; color: #334155; margin-top: 16px; }
        .summary-title {
          font-size: 1.15rem;
          font-weight: 800;
          color: var(--primary-dark);
          letter-spacing: -0.3px;
          padding: 10px 14px;
          margin-bottom: 12px;
          border-radius: 12px;
          background: linear-gradient(90deg, #ECFDF5 0%, #F0FDFA 100%);
          border-left: 4px solid var(--primary);
        }
        .summary-section-label {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 12px 0 6px;
        }
        .content-line { margin-bottom: 8px; }
        .content-line.bullet {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding-left: 2px;
        }
        .content-line.sub-bullet {
          padding-left: 24px;
        }
        .bullet-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 9px;
        }
        .bullet-body { flex: 1; }
        .kw-highlight {
          display: inline;
          font-weight: 700;
          padding: 1px 7px;
          border-radius: 6px;
          border: 1px solid transparent;
          box-decoration-break: clone;
          -webkit-box-decoration-break: clone;
        }
        .em-text {
          color: var(--primary-dark);
          font-style: italic;
        }
        .summary-callout {
          margin-top: 14px;
          padding: 12px 16px;
          border-radius: 12px;
          background: #F8FAFC;
          border-left: 3px solid var(--primary);
          color: #475569;
          font-style: italic;
          font-weight: 500;
        }
        .content-spacer { height: 6px; }
        .error-card { border-left: 4px solid #ef4444; }
        .error-text { font-size: 0.95rem; line-height: 1.6; color: #ef4444; margin-top: 10px; }

        .placeholder-card {
          min-height: 360px;
          border: 2px dashed #E2E8F0;
          border-radius: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          padding: 50px;
          text-align: center;
        }

        @media (max-width: 960px) {
          .layout-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default Insight;
