import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';

const STATE_REGION_MAP = {
  // South India
  'Andhra Pradesh': 'South India',
  Karnataka: 'South India',
  Kerala: 'South India',
  'Tamil Nadu': 'South India',
  Telangana: 'South India',
  // North India
  'Himachal Pradesh': 'North India',
  Uttarakhand: 'North India',
  'Uttar Pradesh': 'North India',
  Rajasthan: 'North India',
  Punjab: 'North India',
  Haryana: 'North India',
  // West India
  Goa: 'West India',
  Gujarat: 'West India',
  Maharashtra: 'West India',
  // Central India
  'Madhya Pradesh': 'Central India',
  Chhattisgarh: 'Central India',
  // East India
  'West Bengal': 'East India',
  Odisha: 'East India',
  Bihar: 'East India',
  Jharkhand: 'East India',
  // Northeast India
  Meghalaya: 'Northeast India',
  Assam: 'Northeast India',
  Sikkim: 'Northeast India',
  'Arunachal Pradesh': 'Northeast India',
  Nagaland: 'Northeast India',
  Manipur: 'Northeast India',
  Mizoram: 'Northeast India',
  Tripura: 'Northeast India',
  // Union Territories
  'Andaman and Nicobar Islands': 'Union Territories',
  Chandigarh: 'Union Territories',
  'Dadra and Nagar Haveli and Daman and Diu': 'Union Territories',
  Delhi: 'Union Territories',
  'Jammu and Kashmir': 'Union Territories',
  Ladakh: 'Union Territories',
  Lakshadweep: 'Union Territories',
  Puducherry: 'Union Territories',
};

const REGION_ORDER = [
  'South India',
  'North India',
  'West India',
  'Central India',
  'East India',
  'Northeast India',
  'Union Territories',
  'Other Regions',
];

const Explore = ({ initialState = "" }) => {
  const [regions, setRegions] = useState([]);
  const [selectedState, setSelectedState] = useState("");
  const [currentPlaces, setCurrentPlaces] = useState([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // In-memory cache so revisiting any state is instant
  const cacheRef = useRef({});

  // Load state list once
  useEffect(() => {
    let active = true;
    const loadStates = async () => {
      try {
        const states = await api.getRegions();
        if (!active) return;
        const sorted = [...states].sort((a, b) => a.localeCompare(b));
        setRegions(sorted);
        const startState =
          initialState && states.includes(initialState)
            ? initialState
            : "";
        setSelectedState(startState);
      } catch (err) {
        console.error("Error fetching regions:", err);
      } finally {
        if (active) setLoadingStates(false);
      }
    };
    loadStates();
    return () => {
      active = false;
    };
  }, []);

  // React to navigation from Home state cards
  useEffect(() => {
    if (initialState && regions.includes(initialState)) {
      setSelectedState(initialState);
      setActiveCategory("All");
      setSearchQuery("");
    }
  }, [initialState, regions]);

  // Lazy-fetch only the selected state (cached)
  useEffect(() => {
    if (!selectedState) {
      setCurrentPlaces([]);
      return;
    }
    let active = true;

    const loadStatePlaces = async () => {
      if (cacheRef.current[selectedState]) {
        setCurrentPlaces(cacheRef.current[selectedState]);
        return;
      }
      setLoadingPlaces(true);
      try {
        const stateObj = await api.getRegionPlaces(selectedState);
        if (!active) return;
        const list = Object.entries(stateObj || {}).map(([name, details]) => ({
          name,
          ...details,
        }));
        cacheRef.current[selectedState] = list;
        setCurrentPlaces(list);
      } catch (err) {
        console.error(`Error fetching places for ${selectedState}:`, err);
        if (active) setCurrentPlaces([]);
      } finally {
        if (active) setLoadingPlaces(false);
      }
    };

    loadStatePlaces();
    return () => {
      active = false;
    };
  }, [selectedState]);

  // Group available states by region for the dropdown
  const groupedRegions = useMemo(() => {
    const groups = {};
    regions.forEach((state) => {
      const region = STATE_REGION_MAP[state] || 'Other Regions';
      if (!groups[region]) groups[region] = [];
      groups[region].push(state);
    });
    return REGION_ORDER.filter((r) => groups[r]?.length).map((r) => ({
      region: r,
      states: groups[r],
    }));
  }, [regions]);

  // Derive category filter chips from the currently loaded state
  const categoryOptions = useMemo(() => {
    const set = new Set();
    currentPlaces.forEach((p) => {
      if (p.category) {
        p.category.split('/').forEach((part) => set.add(part.trim()));
      }
    });
    return ['All', ...Array.from(set).sort()];
  }, [currentPlaces]);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentPlaces.filter((p) => {
      const matchesCat =
        activeCategory === 'All' ||
        (p.category || '').toLowerCase().includes(activeCategory.toLowerCase());
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.attractions || []).some((a) => a.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [currentPlaces, activeCategory, searchQuery]);

  const handleStateChange = (newState) => {
    setSelectedState(newState);
    setActiveCategory('All');
    setSearchQuery('');
  };

  if (loadingStates) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading your Indian Odyssey...</p>
      </div>
    );
  }

  return (
    <div className="explore-container animate-fade">
      <div className="hero-text text-center">
        <h1>
          Experience <span className="highlight">India</span>
        </h1>
        <p>
          Explore 28 states &amp; 8 union territories — choose any region below to view every destination.
        </p>
      </div>

      {/* Scalable Dropdown + Search Bar */}
      <div className="controls-bar">
        <div className="select-wrap">
          <label htmlFor="state-select">SELECT STATE</label>
          <div className="select-box">
            <span className="select-icon">📍</span>
            <select
              id="state-select"
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
            >
              <option value="">-- Choose a state or UT --</option>
              {groupedRegions.map((group) => (
                <optgroup key={group.region} label={group.region}>
                  {group.states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        <div className="search-wrap">
          <label htmlFor="place-search">FILTER PLACES</label>
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              id="place-search"
              type="text"
              disabled={!selectedState}
              placeholder={
                selectedState
                  ? `Search places or attractions in ${selectedState}...`
                  : 'Select a state or UT first...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Chips */}
      {selectedState && categoryOptions.length > 2 && (
        <div className="cat-chips">
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-chip ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Places Display */}
      {!selectedState ? (
        <div className="choose-prompt">
          <div className="choose-icon">🧭</div>
          <h3>Pick a State or Union Territory</h3>
          <p>Use the dropdown above or jump straight to a popular destination below.</p>
          <div className="popular-grid">
            {[
              'Kerala',
              'Tamil Nadu',
              'Rajasthan',
              'Goa',
              'Himachal Pradesh',
              'Karnataka',
              'Maharashtra',
              'Uttarakhand',
              'Andhra Pradesh',
              'Ladakh',
              'Jammu and Kashmir',
              'Delhi',
            ]
              .filter((name) => regions.includes(name))
              .map((name) => (
                <button
                  key={name}
                  type="button"
                  className="popular-pill"
                  onClick={() => handleStateChange(name)}
                >
                  📍 {name}
                </button>
              ))}
          </div>
        </div>
      ) : (
      <div className="places-showcase">
        <div className="section-header">
          <div>
            <h2>{selectedState}</h2>
            <div className="header-line"></div>
          </div>
          <span className="count-badge">
            {loadingPlaces
              ? 'Loading...'
              : `${filteredPlaces.length} ${filteredPlaces.length === 1 ? 'Place' : 'Places'}`}
          </span>
        </div>

        {loadingPlaces ? (
          <div className="loading-inline">
            <div className="spinner"></div>
            <p>Loading destinations in {selectedState}...</p>
          </div>
        ) : filteredPlaces.length === 0 ? (
          <div className="empty-state">
            <p>No destinations match your filter in {selectedState}.</p>
            <button
              type="button"
              className="reset-btn"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="places-list">
            {filteredPlaces.map((p, i) => (
              <div
                key={`${selectedState}-${p.name}`}
                className="place-wide-card animate-slide-up"
                style={{ animationDelay: `${Math.min(i, 6) * 0.06}s` }}
              >
                <div className="place-image">
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallback) {
                        e.currentTarget.dataset.fallback = '1';
                        e.currentTarget.src = '/images/hero-india.jpg';
                      }
                    }}
                  />
                  <div className="place-category">{p.category}</div>
                </div>
                <div className="place-content">
                  <div className="place-header">
                    <h3>{p.name.split('(')[0].trim()}</h3>
                    <span className="place-tag">📍 {selectedState}</span>
                  </div>
                  <p className="place-desc">{p.description}</p>

                  <div className="place-details-grid">
                    <div className="detail-item">
                      <span className="label">BEST TIME TO VISIT</span>
                      <p>🕒 {p.best_time}</p>
                    </div>
                    <div className="detail-item">
                      <span className="label">ENTRY FEE</span>
                      <p>🎟️ {p.entry_fee}</p>
                    </div>
                    <div className="detail-item full">
                      <span className="label">MUST-SEE ATTRACTIONS</span>
                      <p>✨ {(p.attractions || []).join(' • ')}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      <style jsx>{`
        .explore-container { padding-bottom: 100px; }
        .hero-text { margin-bottom: 42px; }
        .hero-text h1 { font-size: clamp(2.8rem, 5vw, 4.4rem); line-height: 1.05; margin-bottom: 12px; letter-spacing: -1.5px; }
        .highlight { color: var(--primary); }
        .hero-text p { font-size: 1.1rem; color: var(--text-secondary); }

        .loading-screen, .loading-inline {
          min-height: 40vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 18px;
          color: var(--primary);
        }
        .spinner {
          width: 46px;
          height: 46px;
          border: 4px solid #E2E8F0;
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Controls Bar */
        .controls-bar {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 20px;
          max-width: 1020px;
          margin: 0 auto 24px;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(18px);
          padding: 20px 24px;
          border-radius: 26px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 12px 35px rgba(15, 23, 42, 0.05);
        }
        .controls-bar label {
          display: block;
          font-size: 0.7rem;
          font-weight: 800;
          letter-spacing: 1.2px;
          color: #94A3B8;
          margin-bottom: 8px;
        }
        .select-box, .search-box {
          position: relative;
          display: flex;
          align-items: center;
        }
        .select-icon, .search-icon {
          position: absolute;
          left: 14px;
          font-size: 1.05rem;
          pointer-events: none;
        }
        .select-box select, .search-box input {
          width: 100%;
          padding: 13px 16px 13px 42px;
          border-radius: 14px;
          border: 1.5px solid #E2E8F0;
          background: #F8FAFC;
          font-family: inherit;
          font-size: 0.96rem;
          font-weight: 700;
          color: var(--text-color);
          outline: none;
          transition: 0.2s;
        }
        .search-box input {
          padding-right: 38px;
          font-weight: 600;
        }
        .select-box select:focus, .search-box input:focus {
          border-color: var(--primary);
          background: white;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
        }
        .clear-btn {
          position: absolute;
          right: 10px;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          border: none;
          background: #E2E8F0;
          color: #475569;
          font-size: 0.78rem;
          font-weight: 800;
        }

        .cat-chips {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 10px;
          margin: 0 auto 42px;
          max-width: 1020px;
        }
        .cat-chip {
          padding: 8px 18px;
          border-radius: 999px;
          border: 1.5px solid #E2E8F0;
          background: white;
          color: var(--text-secondary);
          font-size: 0.85rem;
          font-weight: 700;
          transition: 0.2s;
        }
        .cat-chip:hover {
          border-color: var(--primary);
          color: var(--primary-dark);
        }
        .cat-chip.active {
          background: var(--primary);
          border-color: var(--primary);
          color: white;
          box-shadow: 0 6px 18px rgba(16, 185, 129, 0.25);
        }

        .section-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 34px;
        }
        .section-header h2 { font-size: 2.3rem; letter-spacing: -1px; margin-bottom: 8px; }
        .header-line { width: 72px; height: 5px; background: var(--primary); border-radius: 10px; }
        .count-badge {
          background: #ECFDF5;
          color: var(--primary-dark);
          border: 1px solid #A7F3D0;
          padding: 7px 16px;
          border-radius: 999px;
          font-size: 0.84rem;
          font-weight: 800;
        }

        .empty-state {
          padding: 60px 24px;
          text-align: center;
          background: #F8FAFC;
          border: 2px dashed #E2E8F0;
          border-radius: 28px;
          color: var(--text-secondary);
        }
        .reset-btn {
          margin-top: 14px;
          padding: 10px 22px;
          border-radius: 999px;
          border: none;
          background: var(--primary-dark);
          color: white;
          font-weight: 700;
        }

        .choose-prompt {
          max-width: 920px;
          margin: 12px auto 0;
          padding: 54px 36px;
          text-align: center;
          background: linear-gradient(180deg, #FFFFFF 0%, #F0FDF4 100%);
          border: 1.5px dashed #A7F3D0;
          border-radius: 32px;
        }
        .choose-icon {
          font-size: 2.8rem;
          margin-bottom: 12px;
        }
        .choose-prompt h3 {
          font-size: 1.6rem;
          letter-spacing: -0.5px;
          margin-bottom: 8px;
          color: var(--primary-dark);
        }
        .choose-prompt p {
          color: var(--text-secondary);
          font-size: 0.98rem;
          margin-bottom: 26px;
        }
        .popular-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 10px;
        }
        .popular-pill {
          padding: 10px 18px;
          border-radius: 999px;
          border: 1.5px solid #E2E8F0;
          background: white;
          color: var(--text-color);
          font-weight: 700;
          font-size: 0.88rem;
          transition: 0.25s;
        }
        .popular-pill:hover {
          border-color: var(--primary);
          color: var(--primary-dark);
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(16, 185, 129, 0.14);
        }
        .search-box input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .places-list { display: flex; flex-direction: column; gap: 32px; }

        .place-wide-card {
          display: flex;
          background: white;
          border-radius: 32px;
          overflow: hidden;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.03);
          border: 1px solid #F1F5F9;
          transition: 0.4s;
        }
        .place-wide-card:hover { transform: translateY(-6px); box-shadow: 0 24px 55px rgba(0, 0, 0, 0.08); }

        .place-image { flex: 0 0 430px; position: relative; min-height: 320px; overflow: hidden; background: #E2E8F0; }
        .place-image img { width: 100%; height: 100%; object-fit: cover; transition: 0.7s; display: block; }
        .place-wide-card:hover .place-image img { transform: scale(1.06); }
        .place-category {
          position: absolute;
          top: 22px;
          left: 22px;
          background: rgba(255, 255, 255, 0.92);
          padding: 7px 16px;
          border-radius: 100px;
          font-weight: 800;
          font-size: 0.74rem;
          color: var(--primary-dark);
          backdrop-filter: blur(10px);
        }

        .place-content { flex: 1; padding: 38px 44px; display: flex; flex-direction: column; justify-content: center; }
        .place-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; margin-bottom: 12px; }
        .place-header h3 { font-size: 1.95rem; margin: 0; letter-spacing: -0.6px; color: var(--text-color); }
        .place-tag { font-weight: 700; color: var(--primary); white-space: nowrap; font-size: 0.92rem; }

        .place-desc { font-size: 1.02rem; color: var(--text-secondary); line-height: 1.65; margin-bottom: 24px; }

        .place-details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
        .detail-item .label { font-size: 0.7rem; font-weight: 800; color: #94A3B8; letter-spacing: 1px; }
        .detail-item p { font-size: 0.96rem; font-weight: 700; margin-top: 4px; }
        .detail-item.full { grid-column: span 2; padding-top: 14px; border-top: 1px dashed #E2E8F0; }

        @media (max-width: 1100px) {
          .controls-bar { grid-template-columns: 1fr; position: static; }
          .place-wide-card { flex-direction: column; }
          .place-image { flex: 0 0 280px; width: 100%; }
          .place-content { padding: 30px; }
        }
      `}</style>
    </div>
  );
};

export default Explore;
