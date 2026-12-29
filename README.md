# 🌿 TravelMate AI — Multilingual Incredible India Tourism Platform

TravelMate AI is a full-stack, AI-powered tourism platform for discovering **Incredible India** — covering all **28 Indian states and 8 Union Territories (173 curated destinations, 173 unique images)**. It combines a visual landing page, a multilingual AI chatbot with instant voice playback, AI text summarization with color-highlighted keywords, a MongoDB-backed travel journal, a fast filterable destination explorer, and an intelligent itinerary planner with an INR budget estimator and live weather forecasts.

---

## ✨ Key Highlights

- **Complete India Coverage:** All **28 States + 8 Union Territories = 36 regions** and **173 curated destinations** with attractions, best visit times, entry fees, packing lists, and unique images.
- **Multilingual (13 Languages):** Chat, text-to-speech, and itinerary generation in English, French, Tamil, Hindi, Spanish, German, Italian, Portuguese, Dutch, Japanese, Korean, Russian, and Chinese.
- **Instant Voice Playback:** Uses the browser's **Web Speech API** for near-zero-latency playback (`0.5x`, `1x`, `1.5x`, `2x`), with an automatic in-memory cached **gTTS** MP3 fallback.
- **Smart Itinerary Planner:** Grounded low-temperature (`0.2`) generation to minimize hallucinations, sky-blue activity headings, **Budget Estimator (₹)** (with `₹0` stay for 1-day trips), and an independent **Open-Meteo Live Weather & 4-day forecast** check.
- **Local HD Assets Included:** All 11 custom local HD images inside `frontend/public/images/` are committed directly to Git so the hero banner and key destinations always load reliably.

---

## 🏗️ Architecture

```text
React 18 + Vite Frontend (http://localhost:5173)
   ├── Direct Browser APIs
   │     ├── Web Speech API (instant TTS)
   │     └── Open-Meteo API (free live weather & 4-day forecast, no key needed)
   └── REST API calls (http://localhost:8000)
         ▼
FastAPI Backend (backend/server.py)
   ├── Groq LLM (openai/gpt-oss-120b) ── Chat, Summarizer, Itinerary
   ├── OpenAI Whisper (whisper-1)     ── Speech-to-Text (/transcribe)
   ├── gTTS (in-memory LRU cache)     ── Fallback TTS (/tts)
   ├── mtranslate                     ── Multilingual chat translation
   ├── Local Knowledge Base           ── backend/data/places.py (173 places)
   └── MongoDB (PyMongo)              ── Travel Journal (/journal)
```

---

## 🧰 Tech Stack

### Backend
| Module | Purpose |
|---|---|
| **FastAPI** | REST API framework serving all backend endpoints |
| **Uvicorn** | ASGI server to run the FastAPI app |
| **Groq SDK** | LLM inference (`openai/gpt-oss-120b`) for chat, summarization, and itineraries |
| **PyMongo** | MongoDB driver for Travel Journal persistence |
| **gTTS** | Server-side fallback text-to-speech (in-memory MP3 + `lru_cache`) |
| **OpenAI SDK** | Whisper speech-to-text transcription (`/transcribe`) |
| **mtranslate** | Translation layer for multilingual chat queries/responses |
| **python-dotenv** | Loads API keys securely from `.env` |
| **python-multipart** | Parses `multipart/form-data` form and audio uploads |

### Frontend
| Module | Purpose |
|---|---|
| **React 18** | Component-based UI framework |
| **Vite 5** | Dev server with HMR and production bundler |
| **Vanilla CSS** | Custom "Emerald Forest" design system with CSS variables |
| **Web Speech API** | Instant client-side speech synthesis with adjustable playback rate |
| **Open-Meteo API** | Free geocoding & live weather forecast API (zero API key required) |
| **Google Fonts (Outfit)** | Modern typography |

---

## 🧠 AI Models Used

| Model | Provider | Used For | Notes |
|---|---|---|---|
| `openai/gpt-oss-120b` | Groq | AI Chat, Summarization, Itinerary generation | Uses `max_completion_tokens` (`4096` chat/itinerary, `1024` summary) and `reasoning_effort="low"` |
| `whisper-1` | OpenAI | Speech-to-text (`/transcribe`) | Requires `OPENAI_API_KEY` |
| Web Speech API / `gTTS` | Browser / Google | Text-to-speech (13 languages) | Prefers local browser voice; falls back to cached `gTTS` MP3 |

---

## 📁 Project Structure

```text
Travel/
├── backend/
│   ├── server.py              # FastAPI app & all REST endpoints
│   ├── .env.example           # Template for backend/.env
│   ├── requirements.txt       # Python dependencies (incl. pymongo)
│   ├── logic/
│   │   ├── engine.py          # TravelMateEngine (Groq chat, place/alias grounding, translation)
│   │   ├── summarizer.py      # Abstractive & extractive summarization via Groq
│   │   ├── voice.py           # In-memory cached gTTS fallback & Whisper STT
│   │   └── journal.py         # MongoDB CRUD helpers & default seed entries
│   ├── data/
│   │   └── places.py          # 28 states + 8 UTs (173 unique curated destinations)
│   └── model.py               # Legacy/standalone helper module
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── icons.svg
│   │   └── images/            # Local HD images committed to Git (~9.5 MB)
│   │       ├── hero-india.jpg
│   │       ├── dest-kerala.jpg
│   │       ├── dest-kochi.jpg
│   │       ├── dest-lucknow.jpg
│   │       ├── dest-mathura.jpg
│   │       ├── dest-rajasthan.jpg
│   │       ├── dest-tamilnadu.jpg
│   │       ├── dest-udaipur.jpg
│   │       ├── dest-varkala.jpg
│   │       ├── dest-vrindavan.jpg
│   │       └── dest-wayanad.jpg
│   ├── eslint.config.js       # ESLint configuration
│   ├── index.html             # HTML entry point
│   ├── package.json           # Node dependencies & npm scripts
│   ├── package-lock.json
│   ├── vite.config.js         # Vite config
│   └── src/
│       ├── main.jsx           # React root mount
│       ├── App.jsx            # App shell, navbar, language state & routing
│       ├── App.css            # App-level styles
│       ├── api.js             # Fetch wrapper for http://localhost:8000
│       ├── index.css          # Global Emerald Forest design system
│       ├── assets/            # Vite starter static assets (hero.png, react.svg, vite.svg)
│       └── pages/
│           ├── Home.jsx       # Landing page (hero, stats, featured places, state cards)
│           ├── AIChat.jsx     # Multi-session AI chat, quick prompts & instant TTS
│           ├── Insight.jsx    # Summarizer with color-highlighted keyword badges
│           ├── Explore.jsx    # Grouped 36-region dropdown, search, filters & lazy cache
│           ├── Blog.jsx       # Travel Journal (MongoDB) with hashtags & search
│           └── Itinerary.jsx  # Multilingual planner, budget estimator (₹) & live weather
│
├── assets/
│   └── map_bg.png             # Static background asset (temp audio files are gitignored)
├── dataset/
│   └── descriptions.csv       # Supplemental descriptions dataset
├── images/                    # Application screenshots displayed in README.md
├── api.py                     # Standalone Groq API test script (reads GROQ_API_KEY from .env)
├── app.py                     # Legacy Streamlit prototype (optional, not required for main app)
├── .gitignore                 # Excludes .env, .streamlit/secrets.toml, node_modules, dist, __pycache__, temp audio
└── README.md
```

---

## 🚀 Pages & Features

### 1. Home
- Full-bleed hero banner using `/images/hero-india.jpg` with quick CTAs (*Start AI Chat*, *Plan a Trip*)
- Stats strip: `170+ Curated Places` · `36 States & UTs` · `13 Languages` · `24/7 AI Travel Guide`
- **Featured Destinations** loaded from `GET /places` with local high-res image overrides and fallbacks
- **Explore by State** cards linking directly into **Explore** pre-selected to that state
- **AI Travel Toolkit** overview cards linking to every page

### 2. AI Chat
- Multi-session chat sidebar (**My Journeys**) with `+ New Trip` and header toggle button
- 4 clickable starter prompt cards in the empty state
- Grounded place/alias matching (handles base names, parenthetical aliases, `&` pairs, `National Park`, and `Island` suffixes across all 173 places)
- Safe React Markdown rendering for headings, bold text, and bullet points
- Instant **Web Speech API** TTS (`0.5x`, `1x`, `1.5x`, `2x`) with automatic cached `gTTS` fallback

### 3. Insight (AI Summarizer)
- **Abstractive** (concise rephrased summary) and **Extractive** (3 key bullet points) modes
- Strips raw Markdown (`**`, `*`, `###`, `-`) and highlights key phrases in rotating pastel pill badges (emerald, indigo, amber, teal, rose)

### 4. Explore
- Grouped dropdown covering **all 28 Indian states & 8 Union Territories**:
  - *South India:* Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana
  - *North India:* Haryana, Himachal Pradesh, Punjab, Rajasthan, Uttarakhand, Uttar Pradesh
  - *West India:* Goa, Gujarat, Maharashtra
  - *Central India:* Chhattisgarh, Madhya Pradesh
  - *East India:* Bihar, Jharkhand, Odisha, West Bengal
  - *Northeast India:* Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura
  - *Union Territories:* Andaman and Nicobar Islands, Chandigarh, Dadra and Nagar Haveli and Daman and Diu, Delhi, Jammu and Kashmir, Ladakh, Lakshadweep, Puducherry
- Starts unselected (`-- Choose a state or UT --`) with one-click popular destination chips
- Lazy-loads only the selected state with an in-memory cache
- Search bar, dynamic category filter chips, place count badge, and graceful fallback image handling

### 5. Blog (Travel Journal)
- Backed by **MongoDB** (`mongodb://localhost:27017/`, database `travelmate`, collection `journal_entries`)
- Seeds 3 sample entries on backend startup if the collection is empty
- Entry types (*Impression, New Place, Tip, Memory, Adventure*), 6 hashtag categories, and keyword/location search

### 6. Itinerary Planner
- Generates structured day-by-day timelines in the **currently selected navbar language** (keeping `### Day N` and `HH:MM AM/PM` markers intact so cards parse cleanly in any language)
- Low-temperature (`0.2`) anti-hallucination prompt forbidding invented landmarks, wrong deities, or generic `<City> Riverbank` / `<City> Lake` padding on small towns
- Sky-blue activity subheadings and flexible timeline parsing (`-`, `–`, `—`, `:`)
- **Budget Estimator (₹):** Live breakdown (*Stay, Food & Cafés, Local Transport, Sightseeing*) across `Budget`, `Mid-Range`, and `Luxury` tiers and `Solo / Couple / Family / Group`. Automatically treats 1-day trips as **`Day trip (no overnight stay)`** with **`₹0`** for stay.
- **Check Live Weather (Independent Button):** Uses **Open-Meteo** directly from the browser to display current temperature, condition, humidity, wind, a 4-day high/low & rain-chance strip, and a dynamic packing tip. *(Does not auto-run when clicking Generate Timeline.)*

---

## 📸 Application Screenshots

### 1. Home Page
![Home Page](images/1.%20Home%20Page.png)
![Home Page - Destinations & Features](images/2.%20Home%20Page-2.png)

### 2. AI Chat Page
![AI Chat Page](images/3.%20AI%20Chat%20Page-1.png)
![AI Chat Page - Response & Voice Playback](images/4.%20AI%20Chat%20Page-2.png)

### 3. Insights Page (Summarizer)
![Insights Page](images/5.%20Insights%20Page-1.png)
![Insights Page - Summary Result](images/6.%20Insights%20Page-2.png)

### 4. Explore Page
![Explore Page](images/7.%20Explore%20Page.png)

### 5. Blog Page (Travel Journal)
![Blog Page](images/8.%20Blog%20Page.png)

### 6. Itinerary Planner Page
![Itinerary Planner Page](images/9.%20Itinerary%20Page.png)

---

## ⚙️ Complete Setup & How to Run

### Prerequisites
- **Python 3.10+**
- **Node.js 18+ / npm**
- **Git** (for cloning)
- **Groq API key** (free tier available at https://console.groq.com/keys)
- **OpenAI API key** *(optional — only needed for `/transcribe` Whisper speech-to-text)*
- **MongoDB Community Server** running locally on `mongodb://localhost:27017/` *(required only for the **Blog / Travel Journal** page; all other pages work without MongoDB)*

---

### Step 1 — Clone the Repository
```powershell
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

### Step 2 — Configure Environment Variables
1. Copy the template file to `backend/.env`:
   ```powershell
   copy backend\.env.example backend\.env
   ```
2. Open `backend/.env` and fill in your real API keys:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   ```
3. *(Optional)* If you want to run the standalone test script `api.py` from the project root, create a root `.env` with `GROQ_API_KEY=your_groq_api_key_here` as well.

> ⚠️ **Security:** Never commit `.env` or `backend/.env` to Git. Both are already excluded in `.gitignore`.

### Step 3 — Start MongoDB (for the Travel Journal / Blog page)
Make sure your local MongoDB service is running on `mongodb://localhost:27017/`:
- On Windows (PowerShell as Administrator, if installed as a service):
  ```powershell
  Start-Service MongoDB
  ```
- On startup, the backend automatically connects to the `travelmate` database and seeds 3 default journal entries into `journal_entries` if empty.

### Step 4 — Install & Start the Backend (Terminal 1)
```powershell
cd backend

# (Optional, recommended) Create and activate a virtual environment
python -m venv .venv
.venv\Scripts\activate      # Windows PowerShell
# source .venv/bin/activate # macOS / Linux

# Install all Python dependencies (includes pymongo)
pip install -r requirements.txt

# Start the FastAPI server
python server.py
```
- Backend URL: **http://localhost:8000**
- Health check: open `http://localhost:8000/` → returns `{"status": "TravelMate AI Backend Running"}`
- Interactive Swagger API docs: **http://localhost:8000/docs**

### Step 5 — Install & Start the Frontend (Terminal 2)
Open a **second terminal** from the project root:
```powershell
cd frontend
npm install
npm run dev
```
- Frontend URL: **http://localhost:5173**
- Frontend connects to `http://localhost:8000` (configured in `frontend/src/api.js`).

### Step 6 — Production Build (Optional)
```powershell
cd frontend
npm run build
npm run preview
```

### Testing `api.py` Standalone (Optional)
```powershell
python api.py
```
Prints prompt, completion, and total token counts using `openai/gpt-oss-120b` and `GROQ_API_KEY` from the root `.env`.

### Legacy Streamlit App (Optional)
`app.py` and `.streamlit/` in the project root belong to an earlier Streamlit prototype. For the main full-stack application, use the **FastAPI (`backend/`) + React (`frontend/`)** instructions above.

---

## 📡 API Reference

| Method | Endpoint | Form / Path Parameters | Response |
|---|---|---|---|
| `GET` | `/` | — | `{"status": "TravelMate AI Backend Running"}` |
| `POST` | `/chat` | `message`, `language` (default `"English"`) | `{"role": "bot", "content": "..."}` |
| `POST` | `/summarize` | `text`, `mode` (`"Abstractive"` or `"Extractive"`) | `{"summary": "..."}` |
| `POST` | `/tts` | `text`, `language` (default `"English"`) | `{"audio": "<base64-mp3>"}` |
| `POST` | `/transcribe` | `file` (audio upload) | `{"text": "..."}` |
| `POST` | `/itinerary` | `dest`, `days`, `travelers`, `interests` *(optional)*, `language` *(default `"English"`)* | `{"itinerary": "..."}` |
| `GET` | `/places` | — | List of curated featured destinations |
| `GET` | `/regions` | — | List of all 36 states & Union Territories |
| `GET` | `/region_places/{state}` | `state` (path param) | Dict of all destinations in that state/UT |
| `GET` | `/journal` | — | List of journal entries (newest first) |
| `POST` | `/journal` | `type_label`, `type_color`, `type_icon`, `location`, `date`, `description`, `tags` (JSON array string) | Created entry document |
| `DELETE` | `/journal/{entry_id}` | `entry_id` (MongoDB ObjectId) | `{"status": "deleted"}` or `{"status": "not_found"}` |

---

## 🖼️ Images Included in Git

- **Local HD images (`frontend/public/images/` — 11 `.jpg` files, ~9.5 MB total)** are tracked in Git and served directly by Vite at `/images/<filename>.jpg`.
- **External images:** Remaining destination entries in `backend/data/places.py` reference unique, curated Wikimedia Commons, Incredible India, or Unsplash URLs (173 total unique URLs, 0 duplicates). If any external image ever fails to load offline, the UI automatically falls back to `/images/hero-india.jpg`.
- **Excluded temp media:** `assets/temp_audio.mp3`, `assets/input_audio.wav`, and `backend/assets/` are ignored via `.gitignore`.

---

## 🛠️ Troubleshooting

| Issue | Fix |
|---|---|
| `AI client not initialized. Please set your GROQ_API_KEY.` | Ensure `backend/.env` exists with a valid `GROQ_API_KEY` and restart `python server.py`. |
| `404 model_not_found` (`llama-3.3-70b-versatile`) | This repo uses `openai/gpt-oss-120b` in `backend/logic/engine.py`, `backend/logic/summarizer.py`, and `api.py`. Make sure you restarted `python server.py` after pulling changes. |
| Itinerary doesn't appear or shows `422` | Restart `python server.py` so the updated `/itinerary` endpoint (where `interests` is optional) is running. |
| Weather works, but Itinerary fails | Weather calls Open-Meteo directly from the browser; Itinerary requires `python server.py` running on `http://localhost:8000`. |
| Blog / Journal fails to load | Start MongoDB on `mongodb://localhost:27017/` and restart the backend. |
| Play button voice sounds different per browser | Instant playback uses your OS/browser's **Web Speech API** voices. If no voice exists for a language, it falls back to `/tts` (`gTTS`). |
| Port `8000` or `5173` already in use | Stop the previous terminal process running `server.py` or `npm run dev` before starting again. |
| Changes in `backend/data/places.py` don't show up | Restart `python server.py` (uvicorn runs without `--reload` by default) and refresh the browser. |
