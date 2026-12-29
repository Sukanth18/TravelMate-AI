import streamlit as st
from streamlit_mic_recorder import mic_recorder
from logic.engine import get_engine
from logic.voice import text_to_speech, autoplay_audio, speech_to_text_whisper
from logic.summarizer import abstractive_summary, extractive_summary
import time
import base64

# --- Page Config ---
st.set_page_config(page_title="TravelMate.ai | Premium Travel Assistant", page_icon="🌿", layout="wide")

# Session State Initialization
if "chats" not in st.session_state: 
    st.session_state.chats = {"1": {"name": "Travel Query 🌿", "history": []}}
if "active_chat" not in st.session_state: 
    st.session_state.active_chat = "1"
if "next_chat_id" not in st.session_state:
    st.session_state.next_chat_id = 2
if "page" not in st.session_state: 
    st.session_state.page = "AI Chat"
if "language" not in st.session_state: 
    st.session_state.language = "English"
if "s2s_mode" not in st.session_state: 
    st.session_state.s2s_mode = False
if "tts_speed" not in st.session_state:
    st.session_state.tts_speed = 1.0

# --- Translation Logic ---
LANG_UI = {
    "English": {
        "nav_ai": "AI Chat", "nav_blog": "Blog", "nav_explore": "Explore", "nav_itinerary": "Itinerary",
        "chats": "Your Chats", "new": "+ New Chat", "rename": "Rename Active Chat",
        "greet": "How can I help you today?", "sub": "Conversations are pinned on the left bar.",
        "ask": "Ask about your next adventure...", "speed": "TTS Speed", "lang": "Lang",
        "summarizer": "📝 Smart Article Summarizer", "gen": "Generate AI Points",
        "explore_h": "Top Places in India", "select_state": "Select a State", "top_dest": "Top 10 Destinations in",
        "iti_h": "AI Dream Itinerary Planner", "details": "🛠️ Plan Details", "dest": "Destination",
        "dur": "Duration (Days)", "trav": "Travelers", "intr": "Interests", "gen_iti": "✨ Generate AI Itinerary"
    },
    "French": {
        "nav_ai": "Chat IA", "nav_blog": "Blog", "nav_explore": "Explorer", "nav_itinerary": "Itinéraire",
        "chats": "Vos Discussions", "new": "+ Nouveau Chat", "rename": "Renommer le Chat",
        "greet": "Comment puis-je vous aider ?", "sub": "Les discussions sont épinglées à gauche.",
        "ask": "Posez des questions sur votre voyage...", "speed": "Vitesse TTS", "lang": "Langue",
        "summarizer": "📝 Résumé d'Article", "gen": "Générer les Points",
        "explore_h": "Meilleurs endroits en Inde", "select_state": "Sélectionnez un État", "top_dest": "Top 10 des destinations à",
        "iti_h": "Planificateur d'itinéraire IA", "details": "🛠️ Détails du plan", "dest": "Destination",
        "dur": "Durée (jours)", "trav": "Voyageurs", "intr": "Intérêts", "gen_iti": "✨ Générer l'itinéraire IA"
    },
    "Tamil": {
        "nav_ai": "AI அரட்டை", "nav_blog": "வலைப்பதிவு", "nav_explore": "ஆராயுங்கள்", "nav_itinerary": "பயண திட்டம்",
        "chats": "உங்கள் அரட்டைகள்", "new": "+ புதிய அரட்டை", "rename": "பெயர் மாற்றவும்",
        "greet": "இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?", "sub": "அரட்டைகள் இடது பக்கத்தில் உள்ளன.",
        "ask": "உங்கள் அடுத்த பயணத்தைப் பற்றி கேளுங்கள்...", "speed": "பேச்சு வேகம்", "lang": "மொழி",
        "summarizer": "📝 கட்டுரை சுருக்கம்", "gen": "AI குறிப்புகளை உருவாக்கு",
        "explore_h": "இந்தியாவின் சிறந்த இடங்கள்", "select_state": "மாநிலத்தைத் தேர்ந்தெடுக்கவும்", "top_dest": "சிறந்த 10 இடங்கள்",
        "iti_h": "AI பயணத் திட்டமிடுபவர்", "details": "🛠️ திட்ட விவரங்கள்", "dest": "இடம்",
        "dur": "காலம் (நாட்கள்)", "trav": "பயணிகள்", "intr": "ஆர்வங்கள்", "gen_iti": "✨ பயணத் திட்டத்தை உருவாக்கு"
    }
}

def t(key):
    return LANG_UI.get(st.session_state.language, LANG_UI["English"]).get(key, key)

# --- UI Customization ---
if "sidebar_open" not in st.session_state:
    st.session_state.sidebar_open = False

bg_color = "#10B981" # Green
text_color = "#111827" # Dark Grey
secondary_text = "#6B7280"

# --- Global CSS ---
st.markdown(f"""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');
    
    :root {{
        --primary: #10B981;
        --primary-dark: #064E3B; /* Deep Forest Green instead of Black */
        --primary-hover: #D1FAE5; /* Soft Mint for hover */
        --sidebar-bg: #F0FDF4; /* Very light Green tint */
        --bg-main: #FFFFFF;
        --text-color: #1E293B; /* Slate Grey instead of Black */
        --text-secondary: #475569;
        --border-color: #E2E8F0;
    }}

    /* Global Visibility */
    html, body, [class*="css"], .stMarkdown, p, h1, h2, h3, h4, span, label {{ 
        color: var(--text-color) !important;
    }}
    
    .stApp {{ background-color: var(--bg-main) !important; }}

    /* Navigation - No Black */
    div[data-testid="stHorizontalBlock"] {{
        background: #FFFFFF !important;
        border-bottom: 2px solid #F0FDF4 !important;
        padding: 5px 5% !important;
        box-shadow: 0 1px 3px rgba(16, 185, 129, 0.05);
    }}
    
    /* Button Hover System */
    .stButton > button {{
        background: #FFFFFF !important;
        border: 1px solid var(--border-color) !important;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        border-radius: 12px !important;
    }}
    .stButton > button:hover {{
        background: var(--primary-hover) !important;
        border-color: var(--primary) !important;
        color: var(--primary-dark) !important;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(16, 185, 129, 0.1);
    }}

    /* Exceptions for text on Green backgrounds */
    .stButton > button[kind="primary"], .tag, .sidebar-toggle, .user-msg, .card-name, .card-state {{
        color: white !important;
    }}

    /* Sidebar Toggle Visibility */
    [data-testid="stHeader"] {{
        background: transparent !important;
    }}
    button[data-testid="stSidebarCollapseButton"] {{
        background-color: var(--primary) !important;
        color: white !important;
        border-radius: 8px !important;
        margin-left: 15px !important;
        margin-top: 8px !important;
        box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
    }}

    [data-testid="stAppViewBlockContainer"] {{
        padding-top: 0 !important;
    }}

    
    .stApp {{
        background-color: var(--bg-main) !important;
    }}

    /* Navigation - Green & White Premium */
    div[data-testid="stHorizontalBlock"] {{
        background: #FFFFFF !important;
        border-bottom: 2px solid var(--primary-soft) !important;
        padding: 10px 5% !important;
        margin-bottom: 0 !important;
        border-radius: 0 !important;
        position: sticky;
        top: 0;
        z-index: 999;
    }}
    
    /* Sidebar Overrides */
    [data-testid="stSidebar"] {{
        background-color: var(--sidebar-bg) !important;
        border-right: 1px solid var(--border-color);
    }}
    
    /* Input UI */
    .stChatInputContainer {{
        background: #FFFFFF !important;
        border: 2px solid var(--primary-soft) !important;
        border-radius: 16px !important;
    }}
    .stChatInputContainer:focus-within {{
        border-color: var(--primary) !important;
    }}

    /* Card Panels */
    .glass-panel {{
        background: #FFFFFF;
        border: 1px solid var(--border-color);
        border-radius: 24px;
        padding: 30px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
    }}
    .glass-panel:hover {{
        border-color: var(--primary);
        box-shadow: 0 10px 15px -3px rgba(16, 185, 129, 0.1);
    }}

</style>
""", unsafe_allow_html=True)

# --- Shared Components ---
def draw_navbar():
    # Adding the Sidebar Toggle Button on top-left if closed
    # Note: Streamlit's native sidebar toggle is usually enough, but here is a custom one
    
    cols = st.columns([1, 2, 1])
    with cols[0]:
        st.markdown(f'<h2 style="color: #10B981; margin:0; font-weight:900; letter-spacing:-1px;">🌿 TravelMate</h2>', unsafe_allow_html=True)
    
    with cols[1]:
        pages = ["AI Chat", "Blog", "Explore", "Itinerary"]
        sub_cols = st.columns(len(pages))
        for i, p in enumerate(pages):
            with sub_cols[i]:
                is_active = st.session_state.page == p
                if st.button(p, key=f"nav_{p}", use_container_width=True):
                    st.session_state.page = p
                    st.rerun()
                if is_active:
                    st.markdown(f'<div style="height:3px; background:#10B981; margin-top:-10px; border-radius:10px;"></div>', unsafe_allow_html=True)

    with cols[2]:
        lang_options = {"English": "en", "French": "fr", "Tamil": "ta", "Hindi": "hi"}
        selected_lang = st.selectbox("Language", list(lang_options.keys()), label_visibility="collapsed")
        
        if selected_lang != st.session_state.language:
            st.session_state.language = selected_lang
            lang_code = lang_options[selected_lang]
            st.components.v1.html(f"""
            <script>
                window.parent.document.querySelector(".goog-te-combo").value = "{lang_code}";
                window.parent.document.querySelector(".goog-te-combo").dispatchEvent(new Event("change"));
            </script>
            """, height=0)
            st.rerun()


# --- Page: AI Chat ---
def page_ai_chat():
    engine = get_engine()
    
    # Sidebar Logic
    with st.sidebar:
        st.markdown(f"### {t('chats')}")

        
        # New Chat Button
        if st.button(t("new"), use_container_width=True, type="primary"):
            new_id = str(st.session_state.next_chat_id)
            st.session_state.chats[new_id] = {"name": f"New Trip {new_id} 🌿", "history": []}
            st.session_state.active_chat = new_id
            st.session_state.next_chat_id += 1
            st.rerun()

        # Chat List
        for chat_id, chat_data in list(st.session_state.chats.items()):
            is_active = st.session_state.active_chat == chat_id
            col_chat, col_del = st.columns([0.8, 0.2])
            with col_chat:
                if st.button(chat_data['name'], key=f"select_{chat_id}", use_container_width=True):
                    st.session_state.active_chat = chat_id
                    st.rerun()
            with col_del:
                if st.button("🗑️", key=f"del_{chat_id}"):
                    if len(st.session_state.chats) > 1:
                        del st.session_state.chats[chat_id]
                        if st.session_state.active_chat == chat_id:
                            st.session_state.active_chat = list(st.session_state.chats.keys())[0]
                        st.rerun()

        st.session_state.tts_speed = st.slider(t("speed"), 0.5, 2.0, 1.0, 0.1)

    active_history = st.session_state.chats[st.session_state.active_chat]["history"]

    # Main Chat Area
    if not active_history:
        st.markdown(f"""
<div style="text-align: center; margin-top: 15vh;">
    <h1 style="font-size: 4rem; font-weight: 900; color: var(--primary-dark) !important; letter-spacing: -2px; margin-bottom: 5px;">{t('greet')}</h1>
    <p style="color: var(--text-secondary); font-size: 1.2rem; font-weight: 500;">Your premium travel journey begins now.</p>
</div>
""", unsafe_allow_html=True)
    else:
        chat_container = st.container()
        with chat_container:
            for i, m in enumerate(active_history):
                if m["role"] == "user":
                    st.markdown(f'''
                    <div style="text-align: right; margin: 25px 0;">
                        <span style="background: var(--primary); padding: 12px 25px; border-radius: 20px 20px 5px 20px; color: white !important; font-weight: 600; font-size: 1rem; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);">
                            {m["content"]}
                        </span>
                    </div>
                    ''', unsafe_allow_html=True)
                else:
                    cols = st.columns([0.06, 0.84, 0.1])
                    with cols[0]: st.markdown('<div style="font-size: 1.5rem; margin-top: 10px; color: var(--primary);">🌿</div>', unsafe_allow_html=True)
                    with cols[1]: 
                        st.markdown(f'''
                        <div class="glass-panel" style="padding: 18px 25px; margin: 10px 0; border-left: 4px solid var(--primary);">
                            <div style="color: var(--text-color); line-height: 1.6; font-size: 1.05rem;">{m["content"]}</div>
                        </div>
                        ''', unsafe_allow_html=True)
                    with cols[2]:
                        if st.button("🔊", key=f"speak_{i}"):
                            b64 = text_to_speech(m["content"], st.session_state.language)
                            autoplay_audio(b64, speed=st.session_state.tts_speed)

    # Input Section
    st.markdown('<div style="position: fixed; bottom: 85px; width: 60%; left: 24%; z-index: 100;">', unsafe_allow_html=True)
    
    u_in = st.chat_input(t("ask"))
    
    mic_cols = st.columns([0.92, 0.08])
    with mic_cols[1]:
        audio = mic_recorder(start_prompt="🎤", stop_prompt="⏹️", key="mic_chat")
    st.markdown('</div>', unsafe_allow_html=True)


    # Logic Handling
    if audio:
        with st.spinner("Transcribing..."):
            txt = speech_to_text_whisper(audio['bytes'])
            if txt:
                active_history.append({"role": "user", "content": txt})
                with st.spinner("Travel_Mate thinking..."):
                    resp = engine.generate_response(txt, st.session_state.language)
                    active_history.append({"role": "bot", "content": resp})
                    if st.session_state.s2s_mode:
                        autoplay_audio(text_to_speech(resp, st.session_state.language))
                st.rerun()

    if u_in:
        active_history.append({"role": "user", "content": u_in})
        with st.spinner("Thinking..."):
            resp = engine.generate_response(u_in, st.session_state.language)
            active_history.append({"role": "bot", "content": resp})
            if st.session_state.s2s_mode:
                autoplay_audio(text_to_speech(resp, st.session_state.language))
        st.rerun()

# --- Page: Explore (Premium Redesign) ---
def page_explore():
    from data.places import TOURISM_DATA
    
    # Extract 10 top places for the slider
    slider_places = []
    top_candidates = [
        ("Kerala", "Munnar"),
        ("Rajasthan", "Jaipur (Hawa Mahal)"),
        ("Kerala", "Alleppey (Backwaters)"),
        ("Uttar Pradesh", "Agra (Taj Mahal)"),
        ("Rajasthan", "Udaipur (Lake Palace)"),
        ("Tamil Nadu", "Ooty"),
        ("Tamil Nadu", "Mahabalipuram"),
        ("Uttar Pradesh", "Varanasi (Kashi)"),
        ("Kerala", "Wayanad"),
        ("Rajasthan", "Jaisalmer (The Golden Fort)")
    ]
    
    for state, name in top_candidates:
        if state in TOURISM_DATA and name in TOURISM_DATA[state]:
            item = TOURISM_DATA[state][name].copy()
            item["name"] = name
            item["state"] = state
            slider_places.append(item)

    # --- CSS for Advanced Slider & Scroll Down Content ---
    st.markdown("""
    <style>
        /* 
           Slider Animation inspired by:
           https://cdn.dribbble.com/userupload/26227593/file/large-e63781485e3e9532e8bd1c2f9f7b24eb.mp4
        */
        .explore-wrapper {
            margin-top: -30px;
        }
        
        .slider-container {
            display: flex;
            gap: 25px;
            overflow-x: auto;
            scroll-snap-type: x mandatory;
            padding: 40px 5%;
            scroll-behavior: smooth;
        }
        .slider-container::-webkit-scrollbar { display: none; }

        .slide-card {
            flex: 0 0 320px;
            height: 480px;
            scroll-snap-align: center;
            border-radius: 40px;
            overflow: hidden;
            position: relative;
            cursor: pointer;
            transition: all 0.6s cubic-bezier(0.25, 1, 0.5, 1);
            transform: scale(0.92);
            filter: brightness(0.7);
            border: 1px solid rgba(255,255,255,0.05);
        }
        
        .slide-card:hover {
            transform: scale(1.02) translateY(-10px);
            filter: brightness(1.1);
            border-color: var(--primary);
            box-shadow: 0 30px 60px rgba(0,255,140,0.15);
        }
        
        .card-img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: 0.8s;
        }
        .slide-card:hover .card-img { transform: scale(1.1); }

        .card-info {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            padding: 40px 30px;
            background: linear-gradient(transparent, rgba(6, 78, 59, 0.95)); /* Deep Forest Green Gradient */
            color: white;
        }
        .card-state { font-size: 0.8rem; color: var(--primary); font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 5px; }
        .card-name { font-size: 1.8rem; font-weight: 800; line-height: 1.1; margin: 0; color: white !important; }


        /* Scroll Down Content Section */
        .featured-header {
            margin: 100px 5% 40px 5%;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
        }

        .details-box {
            display: flex;
            gap: 60px;
            padding: 80px 8%;
            background: #F8FAFC;
            border-radius: 40px;
            margin: 0 5% 100px 5%;
            border: 1px solid #E2E8F0;
            animation: reveal 1.2s ease;
        }
        
        .big-title { font-size: 4.5rem; font-weight: 900; line-height: 0.9; margin: 0 0 15px 0; letter-spacing: -2px; color: var(--primary-dark); }
        .loc-label { font-size: 1.2rem; color: var(--text-secondary); margin-bottom: 30px; display: flex; align-items: center; gap: 10px; }
        .main-desc { font-size: 1.1rem; color: #475569; line-height: 1.7; margin-bottom: 40px; }
        
        .fact-box {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
        }
        .fact-card {
            background: #FFFFFF;
            padding: 20px;
            border-radius: 18px;
            border: 1px solid #F1F5F9;
        }
        .fact-key { font-size: 0.7rem; color: #94A3B8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; font-weight: 700; }
        .fact-val { font-size: 1rem; font-weight: 700; color: var(--text-color); }
    </style>
    """, unsafe_allow_html=True)


    st.markdown('<div class="explore-wrapper">', unsafe_allow_html=True)
    
    # Hero Text
    st.markdown('<h1 style="text-align:center; font-size:5rem; font-weight:900; margin-bottom:0; letter-spacing:-3px; color:#111827; margin-top: 50px;">EXPERIENCE <span style="color:#10B981;">INDIA</span></h1>', unsafe_allow_html=True)
    st.markdown('<p style="text-align:center; color:#6B7280; font-size:1.2rem; margin-bottom:40px; font-weight:500;">Clean, modern, and curated for your soul.</p>', unsafe_allow_html=True)

    # Slider
    slider_content = '<div class="slider-container">'
    for p in slider_places:
        slider_content += f"""
        <div class="slide-card">
            <img src="{p['image']}" class="card-img">
            <div class="card-info">
                <div class="card-state">{p['state']}</div>
                <div class="card-name">{p['name']}</div>
            </div>
        </div>
        """
    slider_content += '</div>'
    st.markdown(slider_content, unsafe_allow_html=True)

    # Featured Destinations (Scroll Down section)
    st.markdown('<div class="featured-header"><div><h2 style="font-size:3rem; font-weight:900; margin:0; color:#111827;">Featured Spotlight</h2><p style="color:#6B7280; margin:0; font-size:1.1rem;">A deep dive into this month\'s top pick.</p></div><div style="color:#10B981; font-weight:800; font-size:1.1rem; cursor:pointer;">VIEW ALL DESTINATIONS →</div></div>', unsafe_allow_html=True)

    featured = slider_places[0] # Kerala, Munnar
    
    st.markdown(f"""
    <div class="details-box">
        <div class="details-visual">
            <img src="{featured['image']}" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div class="details-info">
            <div class="tag-list">
                <div class="tag">☀️ 22°C Clear</div>
                <div class="tag">🕒 {featured['best_time']}</div>
                <div class="tag">🎟️ {featured['entry_fee']}</div>
            </div>
            <h2 class="big-title">{featured['name'].split('(')[0].strip()}</h2>
            <div class="loc-label">📍 {featured['state']}, India</div>
            <p class="main-desc">
                {featured['description']}
            </p>
            <div class="fact-box">
                <div class="fact-card">
                    <div class="fact-key">Top Attractions</div>
                    <div class="fact-val">{', '.join(featured['attractions'][:2])}</div>
                </div>
                <div class="fact-card">
                    <div class="fact-key">Travel Category</div>
                    <div class="fact-val">{featured['category']}</div>
                </div>
            </div>
            <div style="margin-top:50px;">
                <button style="background:#10B981; color:white; border:none; padding:18px 45px; border-radius:18px; font-weight:900; font-size:1.2rem; cursor:pointer; box-shadow:0 15px 30px rgba(16,185,129,0.2); transition:0.3s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">Plan My Journey</button>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)

    st.markdown('</div>', unsafe_allow_html=True)

    # State Explorer Grid (Bottom section)
    st.markdown('<div style="margin: 0 5% 50px 5%;"><h2 style="font-size: 2.5rem; font-weight: 800;">Region Explorer</h2></div>', unsafe_allow_html=True)
    
    states = list(TOURISM_DATA.keys())
    col1, col2 = st.columns([1, 3])
    with col1:
        selected_state = st.radio("Select Region", states, label_visibility="collapsed")
    
    with col2:
        state_places = list(TOURISM_DATA[selected_state].items())
        p_cols = st.columns(2)
        for i, (name, info) in enumerate(state_places[:4]): # Show top 4
            with p_cols[i % 2]:
                st.markdown(f"""
                <div class="glass-panel" style="margin-bottom:25px;">
                    <div style="height:200px; border-radius:20px; overflow:hidden; margin-bottom:20px;">
                        <img src="{info['image']}" style="width:100%; height:100%; object-fit:cover;">
                    </div>
                    <h3 style="margin:0 0 5px 0; font-weight:800;">{name}</h3>
                    <div style="color:var(--primary); font-size:0.85rem; font-weight:700; margin-bottom:15px;">{info['category']}</div>
                    <p style="color:#777; font-size:0.95rem; line-height:1.5;">{info['description'][:120]}...</p>
                </div>
                """, unsafe_allow_html=True)


# --- Page: Blog & Itinerary ---
def page_blog():
    st.markdown('<h1 style="text-align:center; color:#0F172A; font-weight:900;">Travel Insights & AI Summaries</h1>', unsafe_allow_html=True)
    c1, c2 = st.columns([2, 1])
    with c1:
        st.markdown('<div class="glass-panel">', unsafe_allow_html=True)
        st.write(f"### {t('summarizer')}")
        blog_input = st.text_area("...", height=200, label_visibility="collapsed")
        mode = st.radio("...", ["Abstractive", "Extractive"], horizontal=True, label_visibility="collapsed")
        if st.button(t("gen"), use_container_width=True):
            if blog_input:
                res = abstractive_summary(blog_input) if mode == "Abstractive" else extractive_summary(blog_input)
                st.success(res)
        st.markdown('</div>', unsafe_allow_html=True)

def page_itinerary():
    st.markdown(f'<div style="text-align: center; margin: 40px 0;"><h1 style="color: #0F172A; font-size: 48px; font-weight: 900; letter-spacing: -2px;">{t("iti_h")}</h1><p style="color: #475569;">Let AI handle the logistics, you enjoy the trip.</p></div>', unsafe_allow_html=True)
    
    col_input, col_result = st.columns([1, 1.5])
    
    with col_input:
        st.markdown('<div class="glass-panel">', unsafe_allow_html=True)
        st.write(f"### {t('details')}")
        dest = st.text_input(t("dest"), placeholder="e.g. Jaipur, Rajasthan")
        days = st.number_input(t("dur"), min_value=1, max_value=15, value=3)
        travelers = st.selectbox(t("trav"), ["Solo", "Couple", "Family", "Friends Group"])
        interest = st.multiselect(t("intr"), ["History", "Nature", "Food", "Adventure", "Shopping", "Spirituality"])
        
        if st.button(t("gen_iti"), use_container_width=True):
            if dest:
                with st.spinner("Crafting your personal journey..."):
                    engine = get_engine()
                    prompt = f"Generate a detailed day-wise itinerary for a {days}-day trip to {dest} for a {travelers} traveler(s). Interests: {', '.join(interest)}. Output the itinerary strictly as a Markdown table with columns: Day, Time Slot, Activity, and Tips."
                    itinerary_table = engine.generate_response(prompt)
                    st.session_state["current_itinerary"] = itinerary_table
            else:
                st.warning("Please enter a destination!")
        st.markdown('</div>', unsafe_allow_html=True)

    with col_result:
        if "current_itinerary" in st.session_state:
            st.markdown('<div class="glass-panel">', unsafe_allow_html=True)
            st.write(f"### 📅 Your Plan for {dest}")
            st.markdown(st.session_state["current_itinerary"])
            st.markdown('</div>', unsafe_allow_html=True)
            if st.button("📥 Download PDF Plan"):
                st.toast("Feature coming soon!")
        else:
            st.markdown(f'''
            <div style="height: 450px; display: flex; align-items: center; justify-content: center; border: 2px dashed #CBD5E1; border-radius: 30px; color: #64748B; font-weight: 600;">
                Your curated journey will unfold here...
            </div>
            ''', unsafe_allow_html=True)


# --- Execution ---
draw_navbar()
st.markdown('<div class="content-area">', unsafe_allow_html=True)
if st.session_state.page == "AI Chat": page_ai_chat()
elif st.session_state.page == "Blog": page_blog()
elif st.session_state.page == "Explore": page_explore()
elif st.session_state.page == "Itinerary": page_itinerary()
st.markdown('</div>', unsafe_allow_html=True)

# --- Google Translate Integration ---
st.markdown("""
<div id="google_translate_element" style="display:none;"></div>
<script type="text/javascript">
function googleTranslateElementInit() {
  new google.translate.TranslateElement({pageLanguage: 'en'}, 'google_translate_element');
}
</script>
<script type="text/javascript" src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"></script>
""", unsafe_allow_html=True)
