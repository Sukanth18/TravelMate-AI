import React, { useState, useEffect } from 'react';
import * as api from '../api';

const LOCAL_IMAGES = {
  hero: '/images/hero-india.jpg',
  'Tamil Nadu': '/images/dest-tamilnadu.jpg',
  Kerala: '/images/dest-kerala.jpg',
  Rajasthan: '/images/dest-rajasthan.jpg',
  'Uttar Pradesh': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1000',
  Karnataka: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Mysore_Palace_-_Night_lighting.jpg',
  'Andhra Pradesh': 'https://upload.wikimedia.org/wikipedia/commons/7/7f/Vizag_View_from_Kailasagiri.jpg',
  'Himachal Pradesh': 'https://upload.wikimedia.org/wikipedia/commons/f/fe/Solang_Valley_Manali.JPG',
  Goa: 'https://commons.wikimedia.org/wiki/Special:FilePath/Palolem_Beach,_South_Goa.jpg',
  Maharashtra: 'https://upload.wikimedia.org/wikipedia/commons/2/26/The_Gateway_of_India_%2C_Mumbai.jpg',
  Uttarakhand: 'https://upload.wikimedia.org/wikipedia/commons/8/85/Ganges_River_at_Rishikesh.jpg',
  Ooty: '/images/hero-india.jpg',
  Munnar: 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Tea_plantations_in_Munnar%2C_Kerala.jpg',
  'Alleppey (Backwaters)': '/images/dest-kerala.jpg',
  'Jaipur (Hawa Mahal)': '/images/dest-rajasthan.jpg',
  'Agra (Taj Mahal)': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1000',
  'Varanasi (Kashi)': 'https://s7ap1.scene7.com/is/image/incredibleindia/dashashwamedh-ghat-varanasi-uttar-pradesh-4-musthead-hero',
};

const STATE_CARDS = [
  {
    state: 'Tamil Nadu',
    tagline: 'Temples, misty hills & coastal heritage',
    image: '/images/dest-tamilnadu.jpg',
    placesCount: '10 places',
  },
  {
    state: 'Kerala',
    tagline: 'Serene backwaters & emerald tea estates',
    image: '/images/dest-kerala.jpg',
    placesCount: '10 places',
  },
  {
    state: 'Rajasthan',
    tagline: 'Royal palaces, pink cities & desert forts',
    image: '/images/dest-rajasthan.jpg',
    placesCount: '10 places',
  },
  {
    state: 'Uttar Pradesh',
    tagline: 'Timeless wonders & sacred river ghats',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1000',
    placesCount: '10 places',
  },
  {
    state: 'Karnataka',
    tagline: 'Coffee hills, royal palaces & golden beaches',
    image: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Mysore_Palace_-_Night_lighting.jpg',
    placesCount: '5 places',
  },
  {
    state: 'Andhra Pradesh',
    tagline: 'Coastal beaches, Eastern Ghats & sacred hills',
    image: 'https://upload.wikimedia.org/wikipedia/commons/7/7f/Vizag_View_from_Kailasagiri.jpg',
    placesCount: '5 places',
  },
  {
    state: 'Himachal Pradesh',
    tagline: 'Snowy Himalayan valleys, monasteries & pine trails',
    image: 'https://upload.wikimedia.org/wikipedia/commons/f/fe/Solang_Valley_Manali.JPG',
    placesCount: '5 places',
  },
  {
    state: 'Goa',
    tagline: 'Golden beaches, sea forts & Portuguese heritage',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Palolem_Beach,_South_Goa.jpg',
    placesCount: '5 places',
  },
  {
    state: 'Maharashtra',
    tagline: 'Iconic coast, Sahyadri forts & UNESCO caves',
    image: 'https://upload.wikimedia.org/wikipedia/commons/2/26/The_Gateway_of_India_%2C_Mumbai.jpg',
    placesCount: '5 places',
  },
  {
    state: 'Uttarakhand',
    tagline: 'Sacred river valleys, hill lakes & tiger reserves',
    image: 'https://upload.wikimedia.org/wikipedia/commons/8/85/Ganges_River_at_Rishikesh.jpg',
    placesCount: '5 places',
  },
];

const FALLBACK_DESTINATIONS = [
  {
    name: 'Munnar',
    state: 'Kerala',
    category: 'Hills',
    description: 'Sprawling emerald tea estates, misty viewpoints, and serene mountain trails.',
    best_time: 'September to March',
    image: '/images/hero-india.jpg',
  },
  {
    name: 'Agra (Taj Mahal)',
    state: 'Uttar Pradesh',
    category: 'Heritage',
    description: 'The iconic marble monument glowing softly at sunrise beside calm reflecting pools.',
    best_time: 'October to March',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1000',
  },
  {
    name: 'Alleppey (Backwaters)',
    state: 'Kerala',
    category: 'Coastal',
    description: 'Traditional houseboats drifting across palm-lined canals and tranquil lagoons.',
    best_time: 'November to February',
    image: '/images/dest-kerala.jpg',
  },
  {
    name: 'Jaipur (Hawa Mahal)',
    state: 'Rajasthan',
    category: 'Heritage',
    description: 'The Pink City of sandstone palaces, grand forts, and bustling craft bazaars.',
    best_time: 'October to March',
    image: '/images/dest-rajasthan.jpg',
  },
  {
    name: 'Varanasi (Kashi)',
    state: 'Uttar Pradesh',
    category: 'Spirituality',
    description: 'Ancient river ghats illuminated by evening aarti lamps along the sacred Ganges.',
    best_time: 'October to March',
    image: 'https://s7ap1.scene7.com/is/image/incredibleindia/dashashwamedh-ghat-varanasi-uttar-pradesh-4-musthead-hero',
  },
  {
    name: 'Madurai (Meenakshi Temple)',
    state: 'Tamil Nadu',
    category: 'Temples',
    description: 'Towering sculpted gopurams and living Dravidian architecture in southern India.',
    best_time: 'October to March',
    image: '/images/dest-tamilnadu.jpg',
  },
];

const FEATURES = [
  {
    page: 'AI Chat',
    icon: '💬',
    title: 'Multilingual AI Chat',
    desc: 'Ask for routes, culture tips, and packing lists in 13 languages with instant voice playback.',
  },
  {
    page: 'Itinerary',
    icon: '🗓️',
    title: 'Smart Itinerary Planner',
    desc: 'Generate structured day-by-day travel plans tailored to your pace and interests.',
  },
  {
    page: 'Explore',
    icon: '🧭',
    title: 'Curated Explorer',
    desc: 'Browse hand-picked destinations with entry fees, best seasons, and must-see sights.',
  },
  {
    page: 'Insight',
    icon: '✨',
    title: 'AI Summarizer',
    desc: 'Turn long travel guides into quick summaries or 3 crisp key takeaways.',
  },
  {
    page: 'Blog',
    icon: '📓',
    title: 'Travel Journal',
    desc: 'Save memories, tips, and impressions with searchable tags across your journeys.',
  },
];

const Home = ({ onNavigate }) => {
  const [featured, setFeatured] = useState(FALLBACK_DESTINATIONS);

  useEffect(() => {
    let active = true;
    const loadPlaces = async () => {
      try {
        const data = await api.getCuratedPlaces();
        if (!active || !Array.isArray(data) || data.length === 0) return;
        // Skip Udaipur's tiny 96x65 backend thumbnail or prefer crisp local images when available
        const curated = data.slice(0, 6).map((place) => {
          const isTinyThumb = typeof place.image === 'string' && place.image.includes('width-96');
          const preferredImage =
            LOCAL_IMAGES[place.name] ||
            (isTinyThumb ? LOCAL_IMAGES[place.state] : place.image) ||
            LOCAL_IMAGES[place.state] ||
            LOCAL_IMAGES.hero;
          return { ...place, image: preferredImage };
        });
        setFeatured(curated);
      } catch {
        // Keep high-res fallback destinations if backend is offline
      }
    };
    loadPlaces();
    return () => {
      active = false;
    };
  }, []);

  const handleImgError = (e, state) => {
    const fallback = LOCAL_IMAGES[state] || LOCAL_IMAGES.hero;
    if (e.currentTarget.src !== window.location.origin + fallback) {
      e.currentTarget.src = fallback;
    }
  };

  return (
    <div className="home-container animate-fade">
      {/* Hero Banner */}
      <section className="hero-section">
        <img
          src="/images/hero-india.jpg"
          alt="Misty tea plantations in Incredible India"
          className="hero-bg"
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-badge">🌿 Multilingual AI Tourism Platform</div>
          <h1>
            Discover <span className="hero-accent">Incredible India</span> with Ease
          </h1>
          <p className="hero-subtitle">
            Plan bespoke itineraries, explore curated destinations, chat in 13 languages with instant
            voice, and capture every memory in your travel journal.
          </p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => onNavigate('AI Chat')}>
              Start AI Chat →
            </button>
            <button className="btn-glass" onClick={() => onNavigate('Itinerary')}>
              Plan a Trip
            </button>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="stats-strip glass-panel">
        <div className="stat-item">
          <span className="stat-value">170+</span>
          <span className="stat-label">Curated Places</span>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-value">36</span>
          <span className="stat-label">States &amp; UTs</span>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-value">13</span>
          <span className="stat-label">Languages</span>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-value">24/7</span>
          <span className="stat-label">AI Travel Guide</span>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">HAND-PICKED FOR YOU</span>
            <h2>Featured Destinations</h2>
          </div>
          <button className="link-btn" onClick={() => onNavigate('Explore')}>
            Browse all 28 states &amp; 8 UTs →
          </button>
        </div>

        <div className="dest-grid">
          {featured.map((place, idx) => (
            <article
              key={`${place.name}-${idx}`}
              className="dest-card"
              onClick={() => onNavigate('Explore', place.state)}
            >
              <div className="dest-img-wrap">
                <img
                  src={place.image}
                  alt={place.name}
                  loading="lazy"
                  onError={(e) => handleImgError(e, place.state)}
                />
                <span className="dest-badge">{place.category}</span>
              </div>
              <div className="dest-body">
                <div className="dest-meta">
                  <span className="dest-state">📍 {place.state}</span>
                  <span className="dest-season">🕒 {place.best_time}</span>
                </div>
                <h3>{place.name.split('(')[0].trim()}</h3>
                <p>{place.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Explore by State */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">REGIONS OF INDIA</span>
            <h2>Explore by State</h2>
          </div>
        </div>

        <div className="state-grid">
          {STATE_CARDS.map((item) => (
            <div
              key={item.state}
              className="state-card"
              onClick={() => onNavigate('Explore', item.state)}
            >
              <img src={item.image} alt={item.state} loading="lazy" />
              <div className="state-overlay" />
              <div className="state-info">
                <span className="state-count">{item.placesCount}</span>
                <h3>{item.state}</h3>
                <p>{item.tagline}</p>
                <span className="state-cta">Discover →</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="home-section">
        <div className="section-head center-head">
          <span className="eyebrow">EVERYTHING IN ONE PLACE</span>
          <h2>Your Complete AI Travel Companion</h2>
        </div>

        <div className="features-grid">
          {FEATURES.map((f) => (
            <div key={f.page} className="feature-card" onClick={() => onNavigate(f.page)}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="feature-link">Open {f.page} →</span>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="cta-banner">
        <div className="cta-copy">
          <h2>Ready for your next escape?</h2>
          <p>Tell TravelMate where you want to go and get a complete day-by-day plan in seconds.</p>
        </div>
        <div className="cta-buttons">
          <button className="btn-light" onClick={() => onNavigate('Itinerary')}>
            Build Itinerary
          </button>
          <button className="btn-outline-light" onClick={() => onNavigate('Blog')}>
            Open Journal
          </button>
        </div>
      </section>

      <style jsx>{`
        .home-container {
          padding-bottom: 90px;
        }

        /* Hero */
        .hero-section {
          position: relative;
          height: clamp(460px, 66vh, 620px);
          border-radius: 36px;
          overflow: hidden;
          display: flex;
          align-items: flex-end;
          box-shadow: 0 25px 60px rgba(6, 78, 59, 0.16);
        }
        .hero-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transform: scale(1.02);
        }
        .hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(6, 78, 59, 0.18) 0%,
            rgba(6, 78, 59, 0.42) 45%,
            rgba(2, 44, 34, 0.88) 100%
          );
        }
        .hero-content {
          position: relative;
          z-index: 2;
          padding: clamp(32px, 5vw, 68px);
          max-width: 780px;
          color: white;
        }
        .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.18);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 0.85rem;
          font-weight: 700;
          margin-bottom: 20px;
          letter-spacing: 0.3px;
        }
        .hero-content h1 {
          color: white;
          font-size: clamp(2.4rem, 5vw, 4.4rem);
          line-height: 1.05;
          letter-spacing: -2px;
          margin-bottom: 18px;
        }
        .hero-accent {
          color: #6EE7B7;
        }
        .hero-subtitle {
          font-size: clamp(1rem, 1.4vw, 1.2rem);
          color: rgba(255, 255, 255, 0.9);
          max-width: 600px;
          margin-bottom: 30px;
          line-height: 1.65;
        }
        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
        }
        .btn-primary {
          background: var(--primary);
          color: white;
          border: none;
          padding: 15px 32px;
          border-radius: 999px;
          font-size: 1rem;
          font-weight: 800;
          box-shadow: 0 12px 30px rgba(16, 185, 129, 0.38);
        }
        .btn-primary:hover {
          transform: translateY(-2px);
          background: #059669;
        }
        .btn-glass {
          background: rgba(255, 255, 255, 0.16);
          backdrop-filter: blur(12px);
          color: white;
          border: 1.5px solid rgba(255, 255, 255, 0.45);
          padding: 15px 32px;
          border-radius: 999px;
          font-size: 1rem;
          font-weight: 700;
        }
        .btn-glass:hover {
          background: rgba(255, 255, 255, 0.28);
          transform: translateY(-2px);
        }

        /* Stats Strip */
        .stats-strip {
          max-width: 960px;
          margin: -42px auto 0;
          position: relative;
          z-index: 3;
          display: flex;
          align-items: center;
          justify-content: space-around;
          padding: 26px 32px;
          border-radius: 26px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(16px);
          box-shadow: 0 16px 45px rgba(15, 23, 42, 0.08);
          border: 1px solid #E2E8F0;
        }
        .stats-strip:hover {
          transform: none;
        }
        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 2px;
        }
        .stat-value {
          font-size: 1.85rem;
          font-weight: 900;
          color: var(--primary-dark);
          letter-spacing: -1px;
        }
        .stat-label {
          font-size: 0.85rem;
          color: var(--text-secondary);
          font-weight: 600;
        }
        .stat-divider {
          width: 1px;
          height: 38px;
          background: #E2E8F0;
        }

        /* Sections */
        .home-section {
          margin-top: 84px;
        }
        .section-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 34px;
          flex-wrap: wrap;
        }
        .center-head {
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        .eyebrow {
          display: inline-block;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 1.6px;
          color: var(--primary);
          margin-bottom: 8px;
        }
        .section-head h2 {
          font-size: clamp(1.9rem, 3vw, 2.6rem);
          letter-spacing: -1.2px;
        }
        .link-btn {
          background: transparent;
          border: none;
          color: var(--primary-dark);
          font-weight: 800;
          font-size: 0.98rem;
          padding: 8px 4px;
        }
        .link-btn:hover {
          color: var(--primary);
          transform: translateX(4px);
        }

        /* Destination Cards */
        .dest-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 28px;
        }
        .dest-card {
          background: white;
          border-radius: 26px;
          overflow: hidden;
          border: 1px solid #F1F5F9;
          box-shadow: 0 10px 35px rgba(15, 23, 42, 0.04);
          cursor: pointer;
          transition: transform 0.35s ease, box-shadow 0.35s ease;
          display: flex;
          flex-direction: column;
        }
        .dest-card:hover {
          transform: translateY(-7px);
          box-shadow: 0 24px 50px rgba(6, 78, 59, 0.12);
        }
        .dest-img-wrap {
          position: relative;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: #E2E8F0;
        }
        .dest-img-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s ease;
        }
        .dest-card:hover .dest-img-wrap img {
          transform: scale(1.07);
        }
        .dest-badge {
          position: absolute;
          top: 16px;
          left: 16px;
          background: rgba(255, 255, 255, 0.92);
          color: var(--primary-dark);
          padding: 6px 14px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.3px;
          backdrop-filter: blur(8px);
        }
        .dest-body {
          padding: 22px 24px 26px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }
        .dest-meta {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-secondary);
        }
        .dest-state {
          color: var(--primary);
        }
        .dest-body h3 {
          font-size: 1.38rem;
          letter-spacing: -0.5px;
          margin-top: 2px;
        }
        .dest-body p {
          color: var(--text-secondary);
          font-size: 0.94rem;
          line-height: 1.55;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* State Cards */
        .state-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 18px;
        }
        .state-card {
          position: relative;
          height: 320px;
          border-radius: 26px;
          overflow: hidden;
          cursor: pointer;
          box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
          transition: transform 0.35s ease, box-shadow 0.35s ease;
        }
        .state-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 22px 46px rgba(6, 78, 59, 0.2);
        }
        .state-card img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s ease;
        }
        .state-card:hover img {
          transform: scale(1.08);
        }
        .state-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(2, 44, 34, 0.08) 0%,
            rgba(2, 44, 34, 0.85) 100%
          );
        }
        .state-info {
          position: relative;
          z-index: 2;
          height: 100%;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          color: white;
        }
        .state-count {
          display: inline-block;
          width: fit-content;
          font-size: 0.72rem;
          font-weight: 700;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(8px);
          padding: 4px 12px;
          border-radius: 999px;
          margin-bottom: 10px;
        }
        .state-info h3 {
          color: white;
          font-size: 1.5rem;
          letter-spacing: -0.5px;
          margin-bottom: 6px;
        }
        .state-info p {
          font-size: 0.88rem;
          color: rgba(255, 255, 255, 0.88);
          line-height: 1.45;
          margin-bottom: 12px;
        }
        .state-cta {
          font-size: 0.85rem;
          font-weight: 800;
          color: #6EE7B7;
        }

        /* Features */
        .features-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 18px;
        }
        .feature-card {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 24px;
          padding: 26px 22px;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .feature-card:hover {
          background: white;
          border-color: var(--primary);
          transform: translateY(-5px);
          box-shadow: 0 18px 40px rgba(16, 185, 129, 0.12);
        }
        .feature-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: var(--primary-soft);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.45rem;
          margin-bottom: 4px;
        }
        .feature-card h3 {
          font-size: 1.08rem;
          letter-spacing: -0.3px;
        }
        .feature-card p {
          font-size: 0.88rem;
          color: var(--text-secondary);
          line-height: 1.5;
          flex: 1;
        }
        .feature-link {
          font-size: 0.82rem;
          font-weight: 800;
          color: var(--primary-dark);
          margin-top: 6px;
        }

        /* CTA Banner */
        .cta-banner {
          margin-top: 84px;
          border-radius: 32px;
          padding: 50px 54px;
          background: linear-gradient(120deg, #064E3B 0%, #059669 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 30px;
          flex-wrap: wrap;
          box-shadow: 0 24px 60px rgba(6, 78, 59, 0.22);
        }
        .cta-copy h2 {
          color: white;
          font-size: clamp(1.8rem, 3vw, 2.4rem);
          letter-spacing: -1px;
          margin-bottom: 8px;
        }
        .cta-copy p {
          color: rgba(255, 255, 255, 0.88);
          font-size: 1.05rem;
        }
        .cta-buttons {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
        }
        .btn-light {
          background: white;
          color: var(--primary-dark);
          border: none;
          padding: 14px 30px;
          border-radius: 999px;
          font-weight: 800;
          font-size: 0.98rem;
        }
        .btn-light:hover {
          transform: translateY(-2px);
          background: #ECFDF5;
        }
        .btn-outline-light {
          background: transparent;
          color: white;
          border: 1.5px solid rgba(255, 255, 255, 0.55);
          padding: 14px 30px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 0.98rem;
        }
        .btn-outline-light:hover {
          background: rgba(255, 255, 255, 0.14);
          transform: translateY(-2px);
        }

        @media (max-width: 1200px) {
          .features-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .state-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 960px) {
          .dest-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .stats-strip {
            margin: 24px 0 0;
            flex-wrap: wrap;
            gap: 20px;
          }
          .stat-divider {
            display: none;
          }
          .features-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .dest-grid,
          .state-grid,
          .features-grid {
            grid-template-columns: 1fr;
          }
          .cta-banner {
            padding: 36px 28px;
          }
        }
      `}</style>
    </div>
  );
};

export default Home;
