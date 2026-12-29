import React, { useState } from 'react';
import * as api from '../api';

const TIER_RATES = {
  Budget: { stayPerRoom: 1600, foodPerPerson: 550, transportPerDay: 700, activitiesPerPerson: 350, icon: '🎒' },
  'Mid-Range': { stayPerRoom: 4200, foodPerPerson: 1100, transportPerDay: 1800, activitiesPerPerson: 750, icon: '✨' },
  Luxury: { stayPerRoom: 11000, foodPerPerson: 2400, transportPerDay: 4200, activitiesPerPerson: 1800, icon: '👑' },
};

const COMPANION_CONFIG = {
  Solo: { people: 1, rooms: 1 },
  Couple: { people: 2, rooms: 1 },
  Family: { people: 4, rooms: 2 },
  Group: { people: 6, rooms: 3 },
};

const WMO_WEATHER = (code) => {
  if (code === 0) return { label: 'Clear Sky', icon: '☀️' };
  if (code <= 3) return { label: 'Partly Cloudy', icon: '⛅' };
  if (code <= 48) return { label: 'Misty / Foggy', icon: '🌫️' };
  if (code <= 57) return { label: 'Light Drizzle', icon: '🌦️' };
  if (code <= 67) return { label: 'Rainy', icon: '🌧️' };
  if (code <= 77) return { label: 'Snowy', icon: '❄️' };
  if (code <= 82) return { label: 'Rain Showers', icon: '🌦️' };
  if (code <= 86) return { label: 'Snow Showers', icon: '🌨️' };
  if (code >= 95) return { label: 'Thunderstorm', icon: '⛈️' };
  return { label: 'Variable', icon: '🌤️' };
};

const getPackingTip = (temp, maxRainProb) => {
  if (maxRainProb >= 50) return 'Pack an umbrella, rain jacket, and quick-dry footwear.';
  if (temp <= 14) return 'Bring warm layers, a jacket, and lip balm for chilly weather.';
  if (temp >= 32) return 'Carry sunscreen, sunglasses, light cottons, and extra water.';
  return 'Pleasant travel weather — light layers and comfy walking shoes work great.';
};

const formatINR = (num) => '₹' + Math.round(num).toLocaleString('en-IN');

const fetchLiveWeather = async (destination) => {
  const cleanName = destination.split('(')[0].trim();
  if (!cleanName) return null;
  const geoResp = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanName)}&count=1&language=en&format=json`
  );
  const geoData = await geoResp.json();
  const loc = geoData?.results?.[0];
  if (!loc) return null;

  const wxResp = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=auto`
  );
  const wx = await wxResp.json();
  if (!wx?.current) return null;

  const forecast = (wx.daily?.time || []).map((dateStr, idx) => ({
    date: new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
    max: Math.round(wx.daily.temperature_2m_max[idx]),
    min: Math.round(wx.daily.temperature_2m_min[idx]),
    rainProb: wx.daily.precipitation_probability_max?.[idx] ?? 0,
    ...WMO_WEATHER(wx.daily.weather_code[idx]),
  }));

  const maxRainProb = Math.max(0, ...forecast.map(d => d.rainProb));
  return {
    locationName: `${loc.name}${loc.admin1 ? `, ${loc.admin1}` : ''}`,
    temp: Math.round(wx.current.temperature_2m),
    humidity: Math.round(wx.current.relative_humidity_2m),
    wind: Math.round(wx.current.wind_speed_10m),
    ...WMO_WEATHER(wx.current.weather_code),
    forecast,
    tip: getPackingTip(wx.current.temperature_2m, maxRainProb),
  };
};

const Itinerary = ({ language = "English" }) => {
  const [formData, setFormData] = useState({
    dest: "",
    days: 3,
    travelers: "Solo",
    tier: "Mid-Range",
    interests: []
  });
  const [result, setResult] = useState("");
  const [itiError, setItiError] = useState("");
  const [weather, setWeather] = useState(null);
  const [weatherStatus, setWeatherStatus] = useState(""); // '', 'loading', 'error'
  const [loading, setLoading] = useState(false);

  const interestOptions = ["History", "Nature", "Food", "Adventure", "Shopping", "Spirituality"];

  const safeDays = Math.min(15, Math.max(1, Number(formData.days) || 1));
  const comp = COMPANION_CONFIG[formData.travelers] || COMPANION_CONFIG.Solo;
  const rate = TIER_RATES[formData.tier] || TIER_RATES['Mid-Range'];
  const stayNights = Math.max(0, safeDays - 1);
  const budget = {
    stay: stayNights * comp.rooms * rate.stayPerRoom,
    food: safeDays * comp.people * rate.foodPerPerson,
    transport: safeDays * rate.transportPerDay,
    activities: safeDays * comp.people * rate.activitiesPerPerson,
  };
  budget.total = budget.stay + budget.food + budget.transport + budget.activities;
  budget.perDay = budget.total / safeDays;
  budget.perPerson = budget.total / comp.people;

  const handleWeatherLookup = async (destOverride) => {
    const target = (destOverride ?? formData.dest).trim();
    if (!target) return;
    setWeatherStatus('loading');
    try {
      const data = await fetchLiveWeather(target);
      if (data) {
        setWeather(data);
        setWeatherStatus('');
      } else {
        setWeather(null);
        setWeatherStatus('error');
      }
    } catch {
      setWeather(null);
      setWeatherStatus('error');
    }
  };

  const handleGen = async () => {
    if (!formData.dest.trim()) return;
    setLoading(true);
    setItiError("");

    const interestsText = formData.interests.length > 0
      ? formData.interests.join(", ")
      : "General sightseeing, local culture, and food";

    try {
      const resp = await api.generateItinerary(
        formData.dest.trim(),
        safeDays,
        formData.travelers,
        interestsText,
        language
      );
      if (resp?.itinerary) {
        setResult(resp.itinerary);
      } else if (resp?.detail) {
        setResult("");
        setItiError("Backend rejected the request (422). Please restart the backend server and try again.");
      } else {
        setResult("");
        setItiError("No itinerary returned. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setResult("");
      setItiError("Could not reach the backend server. Make sure python server.py is running on http://localhost:8000.");
    } finally {
      setLoading(false);
    }
  };

  const parseTimeline = (text) => {
    if (!text) return [];
    const normalized = text.replace(/\r\n/g, '\n');
    const sections = normalized.split(/(?:^|\n)\s*(?:#{1,4}\s*|\*\*)?Day\s+(\d+)\b[^\n]*/i);
    const parsed = [];

    for (let i = 1; i < sections.length; i += 2) {
      const dayNum = sections[i].trim();
      const body = sections[i + 1] || '';
      const activities = body
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^[-*•]\s+/.test(l))
        .map((l) => {
          const clean = l.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').trim();
          // Match leading time like "08:30 AM" followed by "-", "–", "—", or ":"
          const timeMatch = clean.match(/^(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)\s*(?:[-–—:]\s*)+(.*)$/);
          if (timeMatch) {
            return {
              time: timeMatch[1].toUpperCase().replace(/\s+/g, ' ').trim(),
              desc: timeMatch[2].trim(),
            };
          }
          // Generic fallback: split on first " - ", " – ", or " — "
          const sepMatch = clean.match(/^(.*?)\s+[-–—]\s+(.*)$/);
          if (sepMatch && sepMatch[1].length <= 20) {
            return { time: sepMatch[1].trim(), desc: sepMatch[2].trim() };
          }
          return { time: 'Anytime', desc: clean };
        })
        .filter((a) => a.desc);

      if (activities.length > 0) {
        parsed.push({ day: dayNum, activities });
      }
    }
    return parsed;
  };

  const renderActivityDesc = (desc) => {
    const colonIdx = desc.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 48) {
      return (
        <>
          <strong className="act-title">{desc.slice(0, colonIdx)}</strong>
          <span>: {desc.slice(colonIdx + 1).trim()}</span>
        </>
      );
    }
    return desc;
  };

  const timelineData = parseTimeline(result);

  return (
    <div className="iti-container animate-fade">
      <div className="hero-section text-center">
        <h1 className="huge-title">AI Dream <span className="highlight">Planner</span></h1>
        <p className="subtitle">Precision planning for your next Indian subcontinent adventure.</p>
      </div>

      <div className="layout-grid">
        <div className="sidebar-config animate-slide-left">
          <div className="config-card glass-panel">
            <h3>🛠️ Trip Parameters</h3>
            
            <div className="form-group">
              <label>Where to?</label>
              <div className="input-with-icon">
                <span>📍</span>
                <input 
                  type="text" 
                  placeholder="e.g. Udaipur, Kerala..."
                  value={formData.dest}
                  onChange={(e) => setFormData({...formData, dest: e.target.value})}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Days</label>
                <input 
                  type="number" 
                  min="1" max="15"
                  value={formData.days}
                  onChange={(e) => setFormData({...formData, days: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Companions</label>
                <select 
                  value={formData.travelers}
                  onChange={(e) => setFormData({...formData, travelers: e.target.value})}
                >
                  <option>Solo</option>
                  <option>Couple</option>
                  <option>Family</option>
                  <option>Group</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Budget Tier</label>
              <div className="tier-row">
                {Object.keys(TIER_RATES).map((tierName) => (
                  <button
                    key={tierName}
                    type="button"
                    className={`tier-chip ${formData.tier === tierName ? 'active' : ''}`}
                    onClick={() => setFormData({ ...formData, tier: tierName })}
                  >
                    {TIER_RATES[tierName].icon} {tierName}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Aesthetic & Vibe</label>
              <div className="interest-grid">
                {interestOptions.map(opt => (
                  <button 
                    key={opt}
                    className={`vibe-chip ${formData.interests.includes(opt) ? 'active' : ''}`}
                    onClick={() => {
                      const newI = formData.interests.includes(opt) 
                        ? formData.interests.filter(i => i !== opt)
                        : [...formData.interests, opt];
                      setFormData({...formData, interests: newI});
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="btn-row">
              <button className="generate-btn" onClick={handleGen} disabled={loading}>
                {loading ? (
                  <div className="loader-container">
                    <div className="mini-spinner"></div>
                    <span>Mapping your journey...</span>
                  </div>
                ) : '✨ Generate Timeline'}
              </button>
              <button
                type="button"
                className="weather-check-btn"
                onClick={() => handleWeatherLookup()}
                disabled={!formData.dest.trim() || weatherStatus === 'loading'}
              >
                {weatherStatus === 'loading' ? 'Checking live weather...' : '🌤️ Check Live Weather'}
              </button>
            </div>
          </div>

          {/* Budget Estimator Card */}
          <div className="budget-card glass-panel">
            <div className="budget-head">
              <div>
                <span className="mini-eyebrow">ESTIMATED TRIP COST</span>
                <h3>💰 Budget Estimator</h3>
              </div>
              <span className="tier-badge">{formData.tier}</span>
            </div>
            <div className="budget-total">{formatINR(budget.total)}</div>
            <p className="budget-meta">
              For {comp.people} traveler{comp.people > 1 ? 's' : ''} · {safeDays} day{safeDays > 1 ? 's' : ''} ·{' '}
              {stayNights === 0
                ? 'Day trip (no overnight stay)'
                : `${comp.rooms} room${comp.rooms > 1 ? 's' : ''} (${stayNights} night${stayNights > 1 ? 's' : ''})`}
            </p>
            <div className="budget-breakdown">
              <div className="b-row">
                <span>🏨 Stay</span>
                <strong>{stayNights === 0 ? '₹0 (Day trip)' : formatINR(budget.stay)}</strong>
              </div>
              <div className="b-row"><span>🍽️ Food & Cafés</span><strong>{formatINR(budget.food)}</strong></div>
              <div className="b-row"><span>🚕 Local Transport</span><strong>{formatINR(budget.transport)}</strong></div>
              <div className="b-row"><span>🎟️ Sightseeing</span><strong>{formatINR(budget.activities)}</strong></div>
            </div>
            <div className="budget-foot">
              <div><span>Per day</span><strong>{formatINR(budget.perDay)}</strong></div>
              <div><span>Per person</span><strong>{formatINR(budget.perPerson)}</strong></div>
            </div>
            <p className="budget-note">* Indicative INR estimate; excludes flights/trains to destination.</p>
          </div>
        </div>

        <div className="timeline-view">
          {/* Live Weather Panel */}
          {weatherStatus === 'loading' && (
            <div className="weather-card glass-panel animate-fade">
              <div className="weather-loading">🌤️ Fetching live weather from Open-Meteo...</div>
            </div>
          )}
          {weatherStatus === 'error' && !weather && (
            <div className="weather-card weather-error glass-panel animate-fade">
              <span>Couldn't find live weather for “{formData.dest}”. Try a city name like <strong>Jaipur</strong>, <strong>Munnar</strong>, or <strong>Goa</strong>.</span>
            </div>
          )}
          {weather && (
            <div className="weather-card glass-panel animate-fade">
              <div className="weather-top">
                <div className="weather-main">
                  <div className="weather-icon">{weather.icon}</div>
                  <div>
                    <div className="weather-temp">{weather.temp}°C</div>
                    <div className="weather-loc">{weather.locationName} · {weather.label}</div>
                  </div>
                </div>
                <div className="weather-stats">
                  <span>💧 {weather.humidity}% humidity</span>
                  <span>💨 {weather.wind} km/h wind</span>
                </div>
              </div>
              <div className="forecast-strip">
                {weather.forecast.map((d, i) => (
                  <div key={i} className="forecast-pill">
                    <span className="f-date">{i === 0 ? 'Today' : d.date}</span>
                    <span className="f-icon">{d.icon}</span>
                    <span className="f-temp">{d.max}° / {d.min}°</span>
                    <span className="f-rain">💧 {d.rainProb}%</span>
                  </div>
                ))}
              </div>
              <div className="weather-tip">🎒 <strong>Packing tip:</strong> {weather.tip}</div>
            </div>
          )}
          {itiError && (
            <div className="weather-card iti-error glass-panel animate-fade">
              <span>⚠️ {itiError}</span>
            </div>
          )}
          {result ? (
            timelineData.length > 0 ? (
              <div className="timeline-container animate-slide-right">
                {timelineData.map((dayData, idx) => (
                  <div key={idx} className="timeline-day">
                    <div className="day-marker">
                      <div className="day-badge">Day {dayData.day}</div>
                      <div className="day-line"></div>
                    </div>

                    <div className="day-activities">
                      {dayData.activities.map((act, i) => (
                        <div key={i} className="activity-item animate-fade-in" style={{animationDelay: `${i * 0.1}s`}}>
                          <div className="time-node">
                            <span className="dot"></span>
                            <span className="time">{act.time}</span>
                          </div>
                          <div className="activity-card">
                            <p>{renderActivityDesc(act.desc)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="activity-card raw-fallback animate-fade">
                <p style={{ whiteSpace: 'pre-wrap' }}>{result.replace(/\*\*/g, '')}</p>
              </div>
            )
          ) : (
            <div className="timeline-placeholder glass-panel">
              <div className="placeholder-icon">🗺️</div>
              <h3>Ready to explore?</h3>
              <p>Fill in your preferences on the left and our AI will weave a perfect timeline for your trip.</p>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .iti-container { padding-bottom: 80px; }
        .hero-section { margin-bottom: 60px; }
        .huge-title { font-size: 4.5rem; line-height: 1; margin-bottom: 10px; }
        .subtitle { font-size: 1.25rem; color: var(--text-secondary); max-width: 600px; margin: 0 auto; }
        
        .layout-grid { display: grid; grid-template-columns: 380px 1fr; gap: 50px; align-items: start; }
        
        .config-card { padding: 34px; border-radius: 30px; }
        .config-card h3 { font-size: 1.4rem; margin-bottom: 24px; letter-spacing: -0.4px; }
        .sidebar-config { display: flex; flex-direction: column; gap: 24px; }

        .tier-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .tier-chip {
          padding: 9px 8px; border-radius: 12px; border: 2px solid #F1F5F9; background: white;
          font-weight: 700; font-size: 0.78rem; cursor: pointer; transition: 0.25s;
          color: var(--text-secondary);
        }
        .tier-chip.active {
          background: #ECFDF5; color: var(--primary-dark); border-color: var(--primary);
        }

        .btn-row { display: flex; flex-direction: column; gap: 10px; margin-top: 22px; }
        .generate-btn {
          width: 100%; padding: 17px; border-radius: 18px; background: var(--primary-dark);
          color: white; border: none; font-weight: 800; font-size: 1.02rem; cursor: pointer; transition: 0.3s;
        }
        .generate-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 14px 28px rgba(6, 78, 59, 0.2); }
        .generate-btn:disabled { opacity: 0.7; cursor: not-allowed; }
        .weather-check-btn {
          width: 100%; padding: 11px 14px; border-radius: 14px; background: #F0FDF4;
          border: 1.5px solid #A7F3D0; color: var(--primary-dark); font-weight: 700; font-size: 0.86rem;
        }
        .weather-check-btn:hover:not(:disabled) { background: #DCFCE7; }
        .weather-check-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        /* Budget Estimator */
        .budget-card { padding: 26px 28px; border-radius: 28px; }
        .budget-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
        .mini-eyebrow { font-size: 0.68rem; font-weight: 800; letter-spacing: 1.2px; color: var(--primary); display: block; margin-bottom: 2px; }
        .budget-card h3 { font-size: 1.18rem; letter-spacing: -0.3px; margin: 0; }
        .tier-badge {
          background: #ECFDF5; color: var(--primary-dark); border: 1px solid #A7F3D0;
          font-size: 0.72rem; font-weight: 800; padding: 4px 10px; border-radius: 999px;
        }
        .budget-total { font-size: 2.1rem; font-weight: 900; color: var(--primary-dark); letter-spacing: -1px; margin-top: 12px; }
        .budget-meta { font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 14px; font-weight: 600; }
        .budget-breakdown { display: flex; flex-direction: column; gap: 8px; padding: 12px 0; border-top: 1px dashed #E2E8F0; border-bottom: 1px dashed #E2E8F0; }
        .b-row { display: flex; justify-content: space-between; font-size: 0.88rem; color: #334155; }
        .budget-foot { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
        .budget-foot > div { background: #F8FAFC; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
        .budget-foot span { font-size: 0.72rem; color: var(--text-secondary); font-weight: 600; }
        .budget-foot strong { font-size: 0.96rem; color: var(--text-color); }
        .budget-note { font-size: 0.72rem; color: #94A3B8; margin-top: 10px; }

        /* Live Weather */
        .timeline-view { display: flex; flex-direction: column; gap: 24px; }
        .weather-card {
          padding: 22px 26px; border-radius: 26px;
          background: linear-gradient(125deg, #F0FDF4 0%, #FFFFFF 60%, #ECFEFF 100%);
          border: 1px solid #A7F3D0;
        }
        .weather-card:hover { transform: none; }
        .weather-loading { font-size: 0.92rem; font-weight: 600; color: var(--primary-dark); }
        .weather-error { font-size: 0.9rem; color: #64748B; background: #F8FAFC; border-color: #E2E8F0; }
        .iti-error { font-size: 0.92rem; font-weight: 600; color: #B91C1C; background: #FEF2F2; border-color: #FECACA; }
        .raw-fallback { border-left: 4px solid var(--primary); }
        .weather-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
        .weather-main { display: flex; align-items: center; gap: 14px; }
        .weather-icon { font-size: 2.6rem; line-height: 1; }
        .weather-temp { font-size: 1.9rem; font-weight: 900; color: var(--primary-dark); letter-spacing: -0.8px; line-height: 1; }
        .weather-loc { font-size: 0.88rem; color: var(--text-secondary); font-weight: 600; margin-top: 3px; }
        .weather-stats { display: flex; gap: 14px; font-size: 0.84rem; font-weight: 700; color: #334155; }
        .forecast-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 16px; }
        .forecast-pill {
          background: rgba(255, 255, 255, 0.85); border: 1px solid #E2E8F0; border-radius: 14px;
          padding: 10px 8px; display: flex; flex-direction: column; align-items: center; gap: 3px;
        }
        .f-date { font-size: 0.72rem; font-weight: 800; color: var(--text-secondary); text-transform: uppercase; }
        .f-icon { font-size: 1.35rem; }
        .f-temp { font-size: 0.84rem; font-weight: 800; color: var(--text-color); }
        .f-rain { font-size: 0.72rem; color: #0284C7; font-weight: 700; }
        .weather-tip {
          margin-top: 14px; padding: 10px 14px; border-radius: 12px;
          background: rgba(255, 255, 255, 0.85); font-size: 0.84rem; color: #334155;
        }

        @media (max-width: 720px) {
          .forecast-strip { grid-template-columns: repeat(2, 1fr); }
        }
        
        .form-group { margin-bottom: 25px; }
        .form-group label { display: block; font-size: 0.8rem; font-weight: 800; text-transform: uppercase; color: #94A3B8; margin-bottom: 10px; letter-spacing: 1px; }
        
        .input-with-icon { position: relative; }
        .input-with-icon span { position: absolute; left: 18px; top: 15px; font-size: 1.2rem; }
        .input-with-icon input { padding-left: 50px !important; }
        
        input, select {
          width: 100%; padding: 15px 20px; border-radius: 15px; border: 2px solid #F1F5F9; background: #F8FAFC; 
          font-size: 1rem; font-weight: 600; outline: none; transition: 0.3s;
        }
        input:focus { border-color: var(--primary); background: white; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1); }
        
        .form-row { display: grid; grid-template-columns: 80px 1fr; gap: 15px; }
        
        .interest-grid { display: flex; flex-wrap: wrap; gap: 8px; }
        .vibe-chip { 
          padding: 8px 18px; border-radius: 100px; border: 2px solid #F1F5F9; background: white;
          font-weight: 700; font-size: 0.85rem; cursor: pointer; transition: 0.3s;
        }
        .vibe-chip.active { background: var(--primary); color: white; border-color: var(--primary); transform: translateY(-2px); }

        .loader-container { display: flex; align-items: center; justify-content: center; gap: 15px; }
        .mini-spinner { width: 20px; height: 20px; border: 3px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Timeline Styles */
        .timeline-container { display: flex; flex-direction: column; gap: 40px; }
        .timeline-day { display: flex; gap: 30px; }
        
        .day-marker { flex: 0 0 100px; text-align: right; position: relative; }
        .day-badge { 
          background: var(--primary); color: white; padding: 10px 15px; border-radius: 12px; 
          font-weight: 900; font-size: 0.9rem; text-transform: uppercase; display: inline-block;
          box-shadow: 0 5px 15px rgba(16, 185, 129, 0.2);
        }
        .day-line { position: absolute; top: 50px; right: 20px; bottom: -40px; width: 3px; background: #E2E8F0; border-radius: 10px; }
        .timeline-day:last-child .day-line { display: none; }

        .day-activities { flex: 1; display: flex; flex-direction: column; gap: 20px; }
        .activity-item { display: flex; gap: 25px; align-items: flex-start; }
        
        .time-node { flex: 0 0 100px; display: flex; flex-direction: column; align-items: flex-start; margin-top: 10px; }
        .time-node .dot { width: 10px; height: 10px; background: var(--primary); border-radius: 50%; margin-bottom: 5px; box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.1); }
        .time-node .time { font-weight: 800; font-size: 0.8rem; color: var(--text-secondary); }
        
        .activity-card { 
          flex: 1; background: white; padding: 20px 30px; border-radius: 20px; 
          box-shadow: 0 4px 20px rgba(0,0,0,0.02); border: 1px solid #F1F5F9;
        }
        .activity-card p { margin: 0; font-weight: 500; color: #334155; line-height: 1.6; }
        .act-title { font-weight: 800; color: #0284C7; }

        .timeline-placeholder { 
          height: 100%; min-height: 500px; display: flex; flex-direction: column; align-items: center; justify-content: center; 
          text-align: center; color: var(--text-secondary); padding: 60px; border: 2px dashed #E2E8F0;
        }
        .placeholder-icon { font-size: 4rem; margin-bottom: 20px; filter: grayscale(1); opacity: 0.3; }

        @media (max-width: 1000px) {
          .layout-grid { grid-template-columns: 1fr; }
          .day-marker { flex: 0 0 60px; }
        }
      `}</style>
    </div>
  );
};

export default Itinerary;
