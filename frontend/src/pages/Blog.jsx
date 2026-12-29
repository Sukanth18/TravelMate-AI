import React, { useState, useEffect } from 'react';
import * as api from '../api';

const HASHTAG_CATEGORIES = {
  "Travel": ["#travel", "#travelgram", "#wanderlust", "#explore", "#exploremore", "#travelvibes", "#journey", "#journeylife", "#roamtheworld", "#traveladdict"],
  "Nature": ["#nature", "#naturelove", "#naturelovers", "#scenicviews", "#earthfocus", "#outdoorlife", "#greenery", "#landscape", "#naturalbeauty", "#wildandfree"],
  "Peace": ["#peaceful", "#calmvibes", "#serenity", "#innerpeace", "#tranquility", "#mindfulness", "#relaxingvibes", "#soulful", "#quietplaces", "#slowtravel"],
  "Spiritual": ["#spiritual", "#spiritualjourney", "#soulsearching", "#divinevibes", "#meditationtime", "#sacredplaces", "#holyplaces", "#blessings", "#soultravel"],
  "Adventure": ["#adventure", "#adventuretime", "#getoutside", "#exploring", "#traveldiaries", "#travelstories", "#discoverearth", "#bucketlist", "#vacationvibes"],
  "Scenery": ["#sunrise", "#sunset", "#skyvibes", "#cloudscape", "#beachvibes", "#river", "#waterfalls", "#forestvibes", "#mountainview", "#desertvibes"]
};

const ENTRY_TYPES = [
  { label: "Impression", color: "#6366F1", icon: "💭" },
  { label: "New Place", color: "#10B981", icon: "📍" },
  { label: "Tip", color: "#F59E0B", icon: "💡" },
  { label: "Memory", color: "#EC4899", icon: "🌸" },
  { label: "Adventure", color: "#EF4444", icon: "🏔️" }
];

const Blog = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    type: ENTRY_TYPES[0],
    location: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    tags: []
  });
  const [activeTagCategory, setActiveTagCategory] = useState("Travel");
  const [searchFilter, setSearchFilter] = useState("");

  // Fetch entries from MongoDB on mount
  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const data = await api.getJournalEntries();
      setEntries(data);
    } catch (e) {
      console.error("Failed to fetch journal entries:", e);
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const handleSubmit = async () => {
    if (!formData.location.trim() || !formData.description.trim()) return;
    setSaving(true);
    try {
      const newEntry = await api.createJournalEntry(formData);
      setEntries(prev => [newEntry, ...prev]);
      setFormData({
        type: ENTRY_TYPES[0],
        location: "",
        date: new Date().toISOString().split("T")[0],
        description: "",
        tags: []
      });
      setShowForm(false);
    } catch (e) {
      console.error("Failed to save entry:", e);
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id) => {
    try {
      await api.deleteJournalEntry(id);
      setEntries(prev => prev.filter(e => e._id !== id));
    } catch (e) {
      console.error("Failed to delete entry:", e);
    }
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const filteredEntries = entries.filter(e => {
    if (!searchFilter) return true;
    const q = searchFilter.toLowerCase();
    return (e.location || "").toLowerCase().includes(q) ||
      (e.description || "").toLowerCase().includes(q) ||
      (e.type_label || "").toLowerCase().includes(q);
  });

  return (
    <div className="blog-page animate-fade">
      {/* Header */}
      <div className="blog-header text-center">
        <h1 className="huge-title">Travel <span className="highlight">Journal</span></h1>
        <p className="subtitle">Document your journeys, one memory at a time.</p>
      </div>

      {/* Search + Add */}
      <div className="blog-toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search entries by location or keyword..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
        </div>
        <button className="add-entry-btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? "✕ Close" : "+ Add Entry"}
        </button>
      </div>

      {/* Add Entry Form */}
      {showForm && (
        <div className="entry-form glass-panel animate-fade">
          <h3>✍️ New Journal Entry</h3>

          {/* Entry Type */}
          <div className="form-section">
            <label>Entry Type</label>
            <div className="type-picker">
              {ENTRY_TYPES.map(t => (
                <div
                  key={t.label}
                  className={`type-chip ${formData.type.label === t.label ? 'active' : ''}`}
                  style={{
                    background: formData.type.label === t.label ? t.color : 'transparent',
                    borderColor: t.color,
                    color: formData.type.label === t.label ? 'white' : t.color
                  }}
                  onClick={() => setFormData(prev => ({ ...prev, type: t }))}
                >
                  {t.icon} {t.label}
                </div>
              ))}
            </div>
          </div>

          {/* Location + Date */}
          <div className="form-row">
            <div className="form-group">
              <label>📍 Location</label>
              <input
                type="text"
                placeholder="e.g. Ooty, Tamil Nadu"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>📅 Date of Visit</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
          </div>

          {/* Description */}
          <div className="form-section">
            <label>✏️ Your Story</label>
            <textarea
              rows="5"
              placeholder="Write about your experience, the sights, the feelings..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          {/* Hashtags */}
          <div className="form-section">
            <label>🏷️ Hashtags <span className="tag-hint">({formData.tags.length} selected)</span></label>
            <div className="tag-category-tabs">
              {Object.keys(HASHTAG_CATEGORIES).map(cat => (
                <button
                  key={cat}
                  className={`tag-cat-btn ${activeTagCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveTagCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="hashtag-grid">
              {HASHTAG_CATEGORIES[activeTagCategory].map(tag => (
                <div
                  key={tag}
                  className={`hashtag-chip ${formData.tags.includes(tag) ? 'selected' : ''}`}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </div>
              ))}
            </div>
            {formData.tags.length > 0 && (
              <div className="selected-tags">
                {formData.tags.map(tag => (
                  <span key={tag} className="selected-tag" onClick={() => toggleTag(tag)}>
                    {tag} ✕
                  </span>
                ))}
              </div>
            )}
          </div>

          <button className="publish-btn" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : "🚀 Publish Entry"}
          </button>
        </div>
      )}

      {/* Entries Feed */}
      <div className="entries-feed">
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading your journal...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📔</div>
            <h3>No entries yet</h3>
            <p>Start documenting your travels by adding your first entry.</p>
          </div>
        ) : (
          filteredEntries.map((entry, idx) => (
            <div
              key={entry._id}
              className="journal-card glass-panel animate-slide-up"
              style={{ animationDelay: `${idx * 0.08}s` }}
            >
              <div className="card-top">
                <span
                  className="entry-type-badge"
                  style={{
                    background: `${entry.type_color}15`,
                    color: entry.type_color,
                    borderColor: `${entry.type_color}40`
                  }}
                >
                  {entry.type_icon} #{entry.type_label}
                </span>
                <span className="entry-date">{formatDate(entry.date)}</span>
              </div>

              <div className="card-location">
                <span className="loc-pin">📍</span>
                <span className="loc-name">{entry.location}</span>
              </div>

              <p className="card-description">{entry.description}</p>

              <div className="card-actions">
                <button className="delete-btn" onClick={() => deleteEntry(entry._id)}>
                  🗑️ Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .blog-page { padding-bottom: 100px; }
        .blog-header { margin-bottom: 50px; }
        .huge-title { font-size: 4.5rem; margin: 0; line-height: 1.1; }
        .subtitle { font-size: 1.2rem; color: var(--text-secondary); margin-top: 10px; }

        .blog-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 40px;
        }
        .search-box {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 12px;
          background: #F8FAFC;
          border: 2px solid var(--border-color);
          border-radius: 100px;
          padding: 14px 25px;
          transition: 0.3s;
        }
        .search-box:focus-within { border-color: var(--primary); }
        .search-icon { font-size: 1.1rem; }
        .search-box input {
          flex: 1;
          border: none;
          background: transparent;
          font-family: inherit;
          font-size: 1rem;
          font-weight: 600;
          outline: none;
          color: var(--text-color);
        }
        .add-entry-btn {
          padding: 14px 35px;
          border-radius: 100px;
          background: var(--primary-dark);
          color: white;
          border: none;
          font-weight: 800;
          font-size: 1rem;
          white-space: nowrap;
          box-shadow: 0 8px 25px rgba(6, 78, 59, 0.25);
        }
        .add-entry-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(6, 78, 59, 0.35); }

        /* Form */
        .entry-form {
          padding: 40px;
          margin-bottom: 50px;
          border-radius: 32px;
        }
        .entry-form h3 { font-size: 1.6rem; margin-bottom: 30px; letter-spacing: -1px; }

        .form-section { margin-bottom: 25px; }
        .form-section label, .form-group label {
          display: block;
          font-weight: 800;
          font-size: 0.85rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 10px;
        }
        .tag-hint { text-transform: none; letter-spacing: 0; font-weight: 600; color: var(--primary); }

        .type-picker { display: flex; flex-wrap: wrap; gap: 10px; }
        .type-chip {
          padding: 8px 20px;
          border-radius: 100px;
          border: 2px solid;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: 0.3s;
        }
        .type-chip:hover { transform: scale(1.05); }

        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; }
        .form-group input, .form-section textarea {
          width: 100%;
          padding: 14px 20px;
          border: 2px solid var(--border-color);
          border-radius: 16px;
          font-family: inherit;
          font-size: 1rem;
          font-weight: 500;
          outline: none;
          background: #FAFBFC;
          transition: 0.3s;
        }
        .form-group input:focus, .form-section textarea:focus { border-color: var(--primary); background: white; }
        .form-section textarea { resize: vertical; min-height: 120px; line-height: 1.7; }

        /* Hashtag Picker */
        .tag-category-tabs { display: flex; gap: 8px; margin-bottom: 15px; flex-wrap: wrap; }
        .tag-cat-btn {
          padding: 6px 18px;
          border-radius: 100px;
          border: 1px solid var(--border-color);
          background: transparent;
          font-weight: 700;
          font-size: 0.8rem;
          color: var(--text-secondary);
          cursor: pointer;
          transition: 0.3s;
        }
        .tag-cat-btn.active { background: var(--primary); color: white; border-color: var(--primary); }

        .hashtag-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 15px; }
        .hashtag-chip {
          padding: 6px 16px;
          border-radius: 100px;
          border: 1px solid #E2E8F0;
          font-size: 0.82rem;
          font-weight: 600;
          color: #64748B;
          cursor: pointer;
          transition: all 0.25s;
          background: #F8FAFC;
        }
        .hashtag-chip:hover { border-color: var(--primary); color: var(--primary); }
        .hashtag-chip.selected { background: var(--primary-soft); color: var(--primary); border-color: var(--primary); font-weight: 700; }

        .selected-tags { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 10px; border-top: 1px dashed #E2E8F0; }
        .selected-tag {
          padding: 4px 14px;
          background: var(--primary);
          color: white;
          border-radius: 100px;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
        }
        .selected-tag:hover { background: #059669; }

        .publish-btn {
          width: 100%;
          padding: 18px;
          border-radius: 20px;
          background: linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%);
          color: white;
          border: none;
          font-weight: 800;
          font-size: 1.1rem;
          box-shadow: 0 10px 30px rgba(16, 185, 129, 0.3);
        }
        .publish-btn:hover { transform: translateY(-3px); box-shadow: 0 15px 40px rgba(16, 185, 129, 0.4); }
        .publish-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        /* Loading */
        .loading-state {
          text-align: center;
          padding: 60px;
          color: var(--primary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid var(--border-color);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 15px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Journal Cards */
        .entries-feed { display: flex; flex-direction: column; gap: 25px; }

        .journal-card {
          padding: 35px 40px;
          border-radius: 28px;
          position: relative;
          overflow: hidden;
        }
        .journal-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 4px;
          height: 100%;
          background: var(--primary);
          border-radius: 10px;
        }

        .card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }
        .entry-type-badge {
          padding: 5px 16px;
          border-radius: 100px;
          font-weight: 800;
          font-size: 0.78rem;
          border: 1px solid;
          letter-spacing: 0.5px;
        }
        .entry-date {
          font-weight: 700;
          font-size: 0.9rem;
          color: var(--text-secondary);
        }

        .card-location {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 12px;
        }
        .loc-pin { font-size: 1rem; }
        .loc-name { font-weight: 800; font-size: 1.15rem; color: var(--text-color); }

        .card-description {
          font-size: 1.05rem;
          line-height: 1.8;
          color: var(--text-secondary);
          font-weight: 500;
          max-height: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 4;
          -webkit-box-orient: vertical;
        }

        .card-actions {
          margin-top: 18px;
          display: flex;
          gap: 10px;
        }
        .delete-btn {
          padding: 6px 16px;
          border-radius: 100px;
          border: 1px solid #FEE2E2;
          background: #FFF5F5;
          color: #EF4444;
          font-weight: 700;
          font-size: 0.8rem;
          transition: 0.3s;
        }
        .delete-btn:hover { background: #FEE2E2; }

        .empty-state {
          text-align: center;
          padding: 80px 40px;
          border: 2px dashed var(--border-color);
          border-radius: 32px;
          color: var(--text-secondary);
        }
        .empty-icon { font-size: 4rem; margin-bottom: 15px; }
        .empty-state h3 { color: var(--text-color); margin-bottom: 8px; }

        @media (max-width: 768px) {
          .huge-title { font-size: 2.8rem; }
          .blog-toolbar { flex-direction: column; }
          .form-row { grid-template-columns: 1fr; }
          .journal-card { padding: 25px 30px; }
        }
      `}</style>
    </div>
  );
};

export default Blog;
