import React, { useState, useEffect, useRef } from 'react';
import * as api from '../api';

const SUGGESTIONS = [
  { icon: "🏔️", title: "5-day Ooty trip", prompt: "Plan a 5 day trip to Ooty" },
  { icon: "🏰", title: "3 days in Jaipur", prompt: "Plan a 3-day trip to Jaipur with heritage spots" },
  { icon: "🌴", title: "Kerala backwaters", prompt: "Best 4-day itinerary for Alleppey and Munnar" },
  { icon: "🎒", title: "Packing list", prompt: "What should I pack for a trip to Munnar?" },
];

const AIChat = ({ language, sidebarOpen, onToggleSidebar }) => {
  const [chats, setChats] = useState({
    "1": { name: "First Adventure 🌿", history: [] }
  });
  const [activeChat, setActiveChat] = useState("1");
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  // TTS State
  const [playback, setPlayback] = useState({ id: null, active: false, loading: false, speed: 1.0, mode: null });
  const audioRef = useRef(null);
  const ttsCacheRef = useRef({});
  const speechStateRef = useRef({ text: "", charIndex: 0 });
  const activeUtteranceRef = useRef(null);

  const LANG_LOCALES = {
    English: "en-IN",
    French: "fr-FR",
    Tamil: "ta-IN",
    Spanish: "es-ES",
    German: "de-DE",
    Italian: "it-IT",
    Portuguese: "pt-PT",
    Dutch: "nl-NL",
    Hindi: "hi-IN",
    Japanese: "ja-JP",
    Korean: "ko-KR",
    Russian: "ru-RU",
    Chinese: "zh-CN"
  };

  const cleanTextForSpeech = (text) =>
    (text || "")
      .replace(/[*_`#]+/g, "")
      .replace(/^\s*[-•]\s*/gm, "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

  const stopAllPlayback = (speedOverride) => {
    activeUtteranceRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayback(prev => ({
      id: null,
      active: false,
      loading: false,
      speed: speedOverride ?? prev.speed,
      mode: null
    }));
  };

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    stopAllPlayback();
  }, [activeChat, language]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats[activeChat].history, isTyping]);

  const sendMessage = async (text) => {
    const userMsg = (text || "").trim();
    if (!userMsg || isTyping) return;

    setInput("");

    setChats(prev => ({
      ...prev,
      [activeChat]: {
        ...prev[activeChat],
        history: [...prev[activeChat].history, { role: "user", content: userMsg }]
      }
    }));

    setIsTyping(true);
    try {
      const resp = await api.chat(userMsg, language);

      setChats(prev => ({
        ...prev,
        [activeChat]: {
          ...prev[activeChat],
          history: [...prev[activeChat].history, resp]
        }
      }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    await sendMessage(input);
  };

  const speakWithBrowser = (id, cleanText, startIndex, speed, voice, locale) => {
    const slice = cleanText.slice(startIndex);
    const utterance = new SpeechSynthesisUtterance(slice);
    utterance.voice = voice;
    utterance.lang = voice.lang || locale;
    utterance.rate = speed;

    speechStateRef.current = { text: cleanText, charIndex: startIndex };

    utterance.onboundary = (event) => {
      if (typeof event.charIndex === "number") {
        speechStateRef.current.charIndex = startIndex + event.charIndex;
      }
    };
    utterance.onend = () => {
      if (activeUtteranceRef.current === utterance) {
        activeUtteranceRef.current = null;
        setPlayback(prev => ({ id: null, active: false, loading: false, speed: prev.speed, mode: null }));
      }
    };
    utterance.onerror = (event) => {
      if (event.error === "canceled" || event.error === "interrupted") return;
      if (activeUtteranceRef.current === utterance) {
        activeUtteranceRef.current = null;
        setPlayback(prev => ({ id: null, active: false, loading: false, speed: prev.speed, mode: null }));
      }
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.cancel();
    setPlayback({ id, active: true, loading: false, speed, mode: "speech" });
    setTimeout(() => {
      if (activeUtteranceRef.current === utterance) {
        window.speechSynthesis.speak(utterance);
      }
    }, 10);
  };

  const toggleTTS = async (id, text) => {
    if (playback.id === id && (playback.active || playback.loading)) {
      stopAllPlayback();
      return;
    }

    const cleanText = cleanTextForSpeech(text);
    if (!cleanText) return;

    // 1. Prefer instant browser Web Speech API when a matching voice is available
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const locale = LANG_LOCALES[language] || "en-IN";
      const baseLang = locale.split("-")[0].toLowerCase();
      const voices = window.speechSynthesis.getVoices();
      const matchingVoice =
        voices.find(v => v.lang.toLowerCase() === locale.toLowerCase()) ||
        voices.find(v => v.lang.toLowerCase().startsWith(baseLang));

      if (matchingVoice) {
        if (audioRef.current) audioRef.current.pause();
        speakWithBrowser(id, cleanText, 0, playback.speed, matchingVoice, locale);
        return;
      }
    }

    // 2. Fallback to backend gTTS (cached, correct MP3 MIME type, with loading state)
    const cacheKey = `${activeChat}:${id}:${language}`;
    try {
      stopAllPlayback();
      setPlayback(prev => ({ id, active: false, loading: true, speed: prev.speed, mode: "audio" }));

      let audioB64 = ttsCacheRef.current[cacheKey];
      if (!audioB64) {
        const data = await api.getTTS(cleanText, language);
        audioB64 = data?.audio;
        if (audioB64) ttsCacheRef.current[cacheKey] = audioB64;
      }

      if (!audioB64) {
        setPlayback(prev => ({ id: null, active: false, loading: false, speed: prev.speed, mode: null }));
        return;
      }

      const audio = new Audio("data:audio/mpeg;base64," + audioB64);
      audio.playbackRate = playback.speed;
      audio.onended = () =>
        setPlayback(prev => ({ id: null, active: false, loading: false, speed: prev.speed, mode: null }));
      audioRef.current = audio;
      await audio.play();
      setPlayback(prev => ({ id, active: true, loading: false, speed: prev.speed, mode: "audio" }));
    } catch (err) {
      console.error("TTS playback failed:", err);
      setPlayback(prev => ({ id: null, active: false, loading: false, speed: prev.speed, mode: null }));
    }
  };

  const changeSpeed = (speed) => {
    setPlayback(prev => ({ ...prev, speed }));
    if (playback.mode === "audio" && audioRef.current) {
      audioRef.current.playbackRate = speed;
    } else if (playback.mode === "speech" && playback.active && "speechSynthesis" in window) {
      const locale = LANG_LOCALES[language] || "en-IN";
      const baseLang = locale.split("-")[0].toLowerCase();
      const voices = window.speechSynthesis.getVoices();
      const matchingVoice =
        voices.find(v => v.lang.toLowerCase() === locale.toLowerCase()) ||
        voices.find(v => v.lang.toLowerCase().startsWith(baseLang));
      if (matchingVoice && speechStateRef.current.text) {
        speakWithBrowser(
          playback.id,
          speechStateRef.current.text,
          speechStateRef.current.charIndex,
          speed,
          matchingVoice,
          locale
        );
      }
    }
  };

  const currentHistory = chats[activeChat].history;

  // Render inline **bold** markdown safely as React elements
  const renderInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  // Format response for headings, bullets, bold text, and separation
  const formatContent = (content) => {
    if (!content) return null;
    return content.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return <div key={i} className="content-line" />;
      }
      if (trimmed.startsWith('###')) {
        return <div key={i} className="content-line"><strong>{renderInline(trimmed.replace(/^#+\s*/, ''))}</strong></div>;
      }
      if (trimmed.startsWith('-') || trimmed.startsWith('*') && !trimmed.startsWith('**')) {
        return <div key={i} className="content-line bullet">{renderInline(line)}</div>;
      }
      return <div key={i} className="content-line">{renderInline(line)}</div>;
    });
  };

  return (
    <div className="chat-layout animate-fade">
      <aside className={`chat-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-content">
          <h3>My Journeys</h3>
          <button className="new-chat-btn" onClick={() => {
            const id = Date.now().toString();
            setChats(v => ({ ...v, [id]: { name: `Journey ${Object.keys(v).length + 1} 🌿`, history: [] } }));
            setActiveChat(id);
          }}>
            + New Trip
          </button>

          <div className="chat-list">
            {Object.keys(chats).map(id => (
              <div
                key={id}
                className={`chat-item ${activeChat === id ? 'active' : ''}`}
                onClick={() => setActiveChat(id)}
              >
                {chats[id].name}
              </div>
            ))}
          </div>
        </div>
      </aside>

      <div className="chat-main animate-scale">
        <div className="chat-header">
          <div className="header-left">
            {onToggleSidebar && (
              <button
                type="button"
                className="sidebar-toggle-btn"
                onClick={onToggleSidebar}
                title="Toggle saved journeys"
              >
                {sidebarOpen ? "✕" : "☰"}
              </button>
            )}
            <div className="active-tag">{chats[activeChat].name}</div>
          </div>
          <div className="header-right">
            <span className="status-pill"><span className="status-dot" /> Ready</span>
            <span className="lang-pill">🌐 {language}</span>
          </div>
        </div>

        {currentHistory.length === 0 ? (
          <div className="chat-empty">
            <div className="bg-glow"></div>
            <div className="bg-pattern"></div>
            <div className="empty-inner">
              <div className="hero-pill">✨ AI-Powered Travel Concierge</div>
              <h1>
                Inspiring Exploration &amp;{' '}
                <span className="highlight">Endless Possibilities</span>
              </h1>
              <p className="empty-sub">
                Your gateway to Incredible India. Ask for day-by-day plans, local heritage insights, or smart packing tips.
              </p>

              <div className="suggestion-grid">
                {SUGGESTIONS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="suggestion-card"
                    onClick={() => sendMessage(item.prompt)}
                  >
                    <span className="sug-icon">{item.icon}</span>
                    <div className="sug-text">
                      <span className="sug-title">{item.title}</span>
                      <span className="sug-prompt">{item.prompt}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="messages-container">
            {currentHistory.map((m, i) => (
              <div key={i} className={`msg-row ${m.role} animate-slide-up`}>
                {m.role === 'bot' && <div className="bot-avatar">🌿</div>}
                <div className="msg-bubble shadow-sm">
                  <div className="msg-text">
                    {formatContent(m.content)}
                  </div>

                  {m.role === 'bot' && (
                    <div className="tts-controls">
                      <div className="tts-main-btns">
                        <button
                          className={`tts-btn ${playback.id === i && (playback.active || playback.loading) ? 'playing' : ''}`}
                          onClick={() => toggleTTS(i, m.content)}
                        >
                          {playback.id === i && playback.loading
                            ? '⏳ Loading...'
                            : playback.id === i && playback.active
                              ? '⏹️ Stop'
                              : '▶️ Play'}
                        </button>
                      </div>

                      <div className="speed-picker">
                        {[0.5, 1.0, 1.5, 2.0].map(s => (
                          <button
                            key={s}
                            className={`speed-btn ${playback.speed === s ? 'active' : ''}`}
                            onClick={() => changeSpeed(s)}
                          >
                            {s}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="msg-row bot animate-fade">
                <div className="bot-avatar">🌿</div>
                <div className="msg-bubble typing">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        )}

        <form className="input-bar" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Plan my 3-day trip to Jaipur..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
          />
          <button type="submit" className="send-btn" disabled={isTyping || !input.trim()}>
            {isTyping ? "Thinking..." : "Send 🛫"}
          </button>
        </form>
      </div>

      <style jsx>{`
        .chat-layout { display: flex; height: calc(100vh - 120px); min-height: 540px; gap: 24px; }
        
        .chat-sidebar {
          width: 0; overflow: hidden; transition: 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          background: #F8FAFC; border-radius: 28px; border: 1px solid #E2E8F0; opacity: 0;
        }
        .chat-sidebar.open { width: 290px; padding: 26px; opacity: 1; }
        .sidebar-content h3 { font-size: 1.1rem; letter-spacing: -0.4px; margin-bottom: 16px; }

        .new-chat-btn {
          width: 100%; padding: 12px; border-radius: 14px; background: var(--primary);
          color: white; border: none; font-weight: 700; font-size: 0.92rem; margin-bottom: 20px;
          box-shadow: 0 8px 18px rgba(16, 185, 129, 0.22);
        }
        .new-chat-btn:hover { background: #059669; transform: translateY(-1px); }

        .chat-item {
          padding: 12px 16px; border-radius: 12px; cursor: pointer; font-weight: 600; font-size: 0.9rem;
          color: var(--text-secondary); margin-bottom: 6px; transition: 0.2s;
        }
        .chat-item:hover { background: rgba(255,255,255,0.7); }
        .chat-item.active { background: white; color: var(--primary-dark); box-shadow: 0 4px 12px rgba(15,23,42,0.05); }

        .chat-main { 
          flex: 1; display: flex; flex-direction: column;
          background: linear-gradient(180deg, #FFFFFF 0%, #FBFEFC 100%);
          border-radius: 32px; box-shadow: 0 18px 55px rgba(6, 78, 59, 0.06);
          overflow: hidden; border: 1px solid #E2F1EA; position: relative;
        }

        .chat-header {
          padding: 16px 28px; border-bottom: 1px solid #ECFDF5;
          display: flex; align-items: center; justify-content: space-between;
          background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(10px);
          z-index: 2;
        }
        .header-left, .header-right { display: flex; align-items: center; gap: 12px; }
        .sidebar-toggle-btn {
          width: 34px; height: 34px; border-radius: 10px;
          border: 1px solid #E2E8F0; background: #F8FAFC;
          color: var(--text-color); font-size: 0.95rem; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
          transition: 0.2s;
        }
        .sidebar-toggle-btn:hover { background: #ECFDF5; border-color: var(--primary); color: var(--primary-dark); }
        .active-tag { font-weight: 800; color: var(--primary-dark); font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.8px; }
        .status-pill, .lang-pill {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 0.78rem; font-weight: 700; padding: 5px 12px; border-radius: 999px;
        }
        .status-pill { background: #ECFDF5; color: var(--primary-dark); }
        .status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2); }
        .lang-pill { background: #F8FAFC; color: var(--text-secondary); border: 1px solid #E2E8F0; }

        .chat-empty {
          flex: 1; display: flex; align-items: center; justify-content: center;
          padding: 24px 6%; position: relative; overflow: hidden;
        }
        .bg-glow {
          position: absolute; top: 50%; left: 50%; transform: translate(-50%, -55%);
          width: 560px; height: 380px; pointer-events: none;
          background: radial-gradient(ellipse at center, rgba(16, 185, 129, 0.14) 0%, rgba(52, 211, 153, 0.05) 45%, transparent 72%);
        }
        .bg-pattern {
          position: absolute; inset: 0; pointer-events: none; opacity: 0.45;
          background-image: radial-gradient(#CBD5E1 1px, transparent 1px);
          background-size: 26px 26px;
          mask-image: radial-gradient(ellipse at center, black 15%, transparent 70%);
          -webkit-mask-image: radial-gradient(ellipse at center, black 15%, transparent 70%);
        }
        .empty-inner {
          position: relative; z-index: 1; max-width: 780px; width: 100%;
          display: flex; flex-direction: column; align-items: center; text-align: center;
        }
        .hero-pill {
          display: inline-flex; align-items: center; gap: 6px;
          background: #ECFDF5; color: var(--primary-dark);
          border: 1px solid #A7F3D0; border-radius: 999px;
          padding: 6px 16px; font-size: 0.78rem; font-weight: 800;
          letter-spacing: 0.4px; margin-bottom: 18px;
        }
        .chat-empty h1 {
          font-size: clamp(2rem, 3.2vw, 2.75rem);
          line-height: 1.15; letter-spacing: -1.1px;
          margin-bottom: 12px; max-width: 640px;
        }
        .empty-sub {
          font-size: 0.98rem; color: var(--text-secondary);
          max-width: 500px; line-height: 1.6; margin-bottom: 30px;
        }

        .suggestion-grid {
          display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px; width: 100%; max-width: 660px;
        }
        .suggestion-card {
          display: flex; align-items: center; gap: 12px; text-align: left;
          background: rgba(255, 255, 255, 0.9); border: 1px solid #E2E8F0;
          border-radius: 18px; padding: 14px 16px;
          box-shadow: 0 4px 16px rgba(15, 23, 42, 0.03);
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .suggestion-card:hover {
          transform: translateY(-2px);
          border-color: var(--primary);
          box-shadow: 0 12px 28px rgba(16, 185, 129, 0.14);
          background: white;
        }
        .sug-icon {
          width: 40px; height: 40px; flex-shrink: 0; border-radius: 12px;
          background: #ECFDF5; display: flex; align-items: center; justify-content: center;
          font-size: 1.2rem;
        }
        .sug-text { display: flex; flex-direction: column; min-width: 0; }
        .sug-title { font-size: 0.9rem; font-weight: 800; color: var(--text-color); line-height: 1.25; }
        .sug-prompt {
          font-size: 0.78rem; color: var(--text-secondary); font-weight: 500;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }

        .messages-container {
          flex: 1; overflow-y: auto; padding: 26px 5%; display: flex;
          flex-direction: column; gap: 18px; scroll-behavior: smooth;
        }

        .msg-row { display: flex; gap: 12px; width: 100%; }
        .msg-row.user { justify-content: flex-end; }
        
        .bot-avatar { width: 34px; height: 34px; flex-shrink: 0; background: var(--primary-soft); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1rem; }
        
        .msg-bubble { 
          max-width: 82%; min-width: 120px; padding: 16px 22px; border-radius: 20px; font-size: 0.95rem; 
          line-height: 1.6; position: relative; word-wrap: break-word;
        }
        .user .msg-bubble { background: var(--primary); color: white; border-bottom-right-radius: 4px; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.18); }
        .bot .msg-bubble { background: #F8FAFC; color: var(--text-color); border-bottom-left-radius: 4px; border: 1px solid #E2E8F0; }

        .msg-text { white-space: pre-wrap; font-weight: 500; }
        .content-line { margin-bottom: 6px; }
        .content-line.bullet { padding-left: 14px; position: relative; font-weight: 500; }

        .tts-controls {
          margin-top: 18px; padding-top: 14px; border-top: 1px dashed #E2E8F0;
          display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between;
        }

        .tts-main-btns { display: flex; gap: 10px; }
        .tts-btn { 
          background: #F1F5F9; border: none; padding: 7px 16px; border-radius: 100px;
          font-weight: 700; font-size: 0.82rem; color: var(--text-secondary);
        }
        .tts-btn.playing { background: var(--primary); color: white; }

        .speed-picker { display: flex; gap: 6px; }
        .speed-btn {
          background: transparent; border: 1px solid #E2E8F0; padding: 4px 11px;
          border-radius: 100px; font-size: 0.74rem; font-weight: 700; color: #94A3B8;
        }
        .speed-btn.active { background: #E2E8F0; color: var(--text-color); border-color: #CBD5E1; }

        .typing { display: flex; gap: 5px; padding: 15px 22px !important; }
        .typing .dot { width: 6px; height: 6px; background: #10B981; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out both; }
        .typing .dot:nth-child(1) { animation-delay: -0.32s; }
        .typing .dot:nth-child(2) { animation-delay: -0.16s; }
        @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1.0); } }

        .input-bar {
          margin: 14px 6% 24px 6%; padding: 8px 8px 8px 24px; display: flex; align-items: center; gap: 12px;
          background: white; border: 1.5px solid #E2E8F0; border-radius: 999px;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
          position: relative; z-index: 2;
        }
        .input-bar:focus-within {
          border-color: var(--primary);
          box-shadow: 0 12px 32px rgba(16, 185, 129, 0.14);
        }
        .input-bar input {
          flex: 1; border: none; background: transparent;
          font-size: 0.98rem; font-weight: 500; outline: none; color: var(--text-color);
          font-family: inherit;
        }
        .input-bar input::placeholder { color: #94A3B8; }
        .send-btn { 
          background: var(--primary-dark); color: white; border: none; 
          padding: 12px 28px; border-radius: 999px; font-weight: 700; font-size: 0.92rem;
          white-space: nowrap;
        }
        .send-btn:hover:not(:disabled) { background: var(--primary); transform: translateY(-1px); }
        .send-btn:disabled { opacity: 0.65; cursor: not-allowed; }

        @media (max-width: 720px) {
          .suggestion-grid { grid-template-columns: 1fr; }
          .header-right { display: none; }
          .input-bar { margin: 12px 4% 18px 4%; }
        }
      `}</style>
    </div>
  );
};

export default AIChat;
