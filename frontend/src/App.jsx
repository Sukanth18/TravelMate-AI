import React, { useState } from 'react';
import Home from './pages/Home';
import AIChat from './pages/AIChat';
import Explore from './pages/Explore';
import Insight from './pages/Insight';
import Blog from './pages/Blog';
import Itinerary from './pages/Itinerary';
import './index.css';

function App() {
  const [activePage, setActivePage] = useState('Home');
  const [exploreState, setExploreState] = useState('');
  const [language, setLanguage] = useState('English');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pages = ["Home", "AI Chat", "Insight", "Explore", "Blog", "Itinerary"];

  const navigateTo = (page, state = '') => {
    if (page === 'Explore' && state) {
      setExploreState(state);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div
          className="nav-logo"
          onClick={() => {
            if (activePage === 'AI Chat') {
              setSidebarOpen(!sidebarOpen);
            } else {
              navigateTo('Home');
            }
          }}
          title={activePage === 'AI Chat' ? 'Toggle chat sidebar' : 'Go to Home'}
        >
          <span className="logo-icon">🌿</span>
          <span className="logo-text">TravelMate</span>
        </div>

        <div className="nav-links">
          {pages.map(p => (
            <div
              key={p}
              className={`nav-item ${activePage === p ? 'active' : ''}`}
              onClick={() => navigateTo(p)}
            >
              {p}
              {activePage === p && <div className="active-line" />}
            </div>
          ))}
        </div>

        <div className="nav-actions">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="lang-select"
          >
            <option>English</option>
            <option>French</option>
            <option>Tamil</option>
            <option>Hindi</option>
            <option>Spanish</option>
            <option>German</option>
            <option>Italian</option>
            <option>Portuguese</option>
            <option>Dutch</option>
            <option>Japanese</option>
            <option>Korean</option>
            <option>Russian</option>
            <option>Chinese</option>
          </select>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content container mt-navbar">
        {activePage === 'Home' && <Home onNavigate={navigateTo} />}
        {activePage === 'AI Chat' && (
          <AIChat
            language={language}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          />
        )}
        {activePage === 'Explore' && <Explore initialState={exploreState} />}
        {activePage === 'Insight' && <Insight />}
        {activePage === 'Blog' && <Blog />}
        {activePage === 'Itinerary' && <Itinerary language={language} />}
      </main>

      <style jsx>{`
        .navbar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 70px;
          background: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 5%;
          z-index: 1000;
          border-bottom: 2px solid #F0FDF4;
        }
        .nav-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
        }
        .logo-icon { font-size: 1.8rem; }
        .logo-text { font-weight: 900; font-size: 1.4rem; color: var(--primary); letter-spacing: -1px; }

        .nav-links {
          display: flex;
          gap: 40px;
          height: 100%;
        }
        .nav-item {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          color: var(--text-secondary);
          font-weight: 500;
          cursor: pointer;
          position: relative;
          padding: 0 5px;
        }
        .nav-item.active { color: var(--text-color); font-weight: 700; }
        .active-line {
          position: absolute;
          bottom: 15px;
          width: 25px;
          height: 3px;
          background: var(--primary);
          border-radius: 10px;
        }

        .lang-select {
          padding: 8px 12px;
          border-radius: 10px;
          border: 1px solid var(--border-color);
          background: #F8FAFC;
          font-family: inherit;
          color: var(--text-color);
          font-weight: 600;
        }

        .container {
          padding: 0 5%;
        }
        .mt-navbar {
          padding-top: 100px;
        }
      `}</style>
    </div>
  );
}

export default App;
