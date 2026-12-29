from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
import uvicorn
import base64
import os
from dotenv import load_dotenv

load_dotenv() # Load variables from .env if it exists

from logic.engine import get_engine
from logic.voice import text_to_speech, speech_to_text_whisper
from logic.summarizer import abstractive_summary, extractive_summary
from logic.journal import get_all_entries, create_entry, delete_entry, seed_default_entries
from data.places import TOURISM_DATA

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic: Seed default entries
    try:
        seed_default_entries()
    except Exception as e:
        print(f"Error seeding entries: {e}")
    yield
    # Shutdown logic (if any) can go here

app = FastAPI(lifespan=lifespan)

# Allow React to talk to FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = get_engine()

@app.get("/")
def read_root():
    return {"status": "TravelMate AI Backend Running"}

@app.post("/chat")
async def chat(message: str = Form(...), language: str = Form("English")):
    response = engine.generate_response(message, language)
    return {"role": "bot", "content": response}

@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    audio_bytes = await file.read()
    text = speech_to_text_whisper(audio_bytes)
    return {"text": text}

@app.post("/summarize")
async def summarize(text: str = Form(...), mode: str = Form("Abstractive")):
    if mode == "Abstractive":
        res = abstractive_summary(text)
    else:
        res = extractive_summary(text)
    return {"summary": res}

@app.post("/tts")
async def tts(text: str = Form(...), language: str = Form("English")):
    b64_audio = text_to_speech(text, language)
    return {"audio": b64_audio}

@app.get("/places")
async def get_places():
    # Curated 10 places for the slider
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
    curated = []
    for state, name in top_candidates:
        if state in TOURISM_DATA and name in TOURISM_DATA[state]:
            item = TOURISM_DATA[state][name].copy()
            item["name"] = name
            item["state"] = state
            curated.append(item)
    return curated

@app.get("/regions")
async def get_regions():
    return list(TOURISM_DATA.keys())

@app.get("/region_places/{state}")
async def get_region_places(state: str):
    if state in TOURISM_DATA:
        return TOURISM_DATA[state]
    return {}

@app.post("/itinerary")
async def itinerary(
    dest: str = Form(...),
    days: int = Form(...),
    travelers: str = Form(...),
    interests: str = Form("General sightseeing"),
    language: str = Form("English"),
):
    interests_text = interests.strip() if interests and interests.strip() else "General sightseeing, local culture, and food"
    lang = language.strip() if language and language.strip() else "English"
    lang_instruction = (
        f"- Write ALL activity titles, descriptions, food suggestions, and tips naturally in {lang}. "
        "Keep ONLY the structural headings ('### Day 1', '### Day 2', etc.) and timestamps ('08:00 AM', '02:30 PM') in English/digits.\n"
        if lang != "English"
        else ""
    )
    prompt = (
        f"Generate a realistic, fact-checked day-wise itinerary for a {days}-day trip to {dest} for a {travelers} traveler(s). "
        f"Interests: {interests_text}. "
        "Strict accuracy rules:\n"
        "- Only include real, well-known attractions that actually exist in or near the destination. NEVER invent museums, forts, cruises, heritage centers, or landmarks, and never pull places from other cities or districts.\n"
        "- NEVER invent generic spots like '<City> Riverbank', '<City> Lake', '<City> Beach', or '<City> Museum'. Do NOT mention a river, lake, beach, waterfall, or mountain unless the destination genuinely has one.\n"
        "- Double-check exact names and deities for temples and historical sites; if you are not sure a place exists or is accurate, omit it.\n"
        "- If the destination is a small town with only 1-3 well-known real attractions, DO NOT pad the schedule with fabricated stops—keep the plan shorter and suggest real nearby cities/attractions explicitly labeled as '(Nearby ~X km from <city>)'.\n"
        "- If a stop is outside the city (e.g., a day trip), explicitly label it as '(Day trip ~X km from city)' and allow realistic travel time.\n"
        "- For meals, suggest authentic local dishes/cuisines and general areas instead of inventing specific restaurant brand names.\n"
        "- Use realistic opening hours for parks, sanctuaries, and museums.\n"
        f"{lang_instruction}"
        "Output the itinerary strictly in this format:\n"
        "### Day 1\n"
        "- HH:MM AM - Activity Name: Short description and practical tip.\n"
        "- HH:MM PM - Next Activity: Details.\n"
        "Repeat for each day. Do not use tables."
    )
    # Keep engine language as English so mtranslate doesn't alter '### Day N' / timestamp markers
    # Use low temperature (0.2) to minimize hallucinated places for smaller towns
    itinerary_table = engine.generate_response(prompt, "English", temperature=0.2)
    return {"itinerary": itinerary_table}

# ─── Journal (MongoDB) ───────────────────────────────────────────────

@app.get("/journal")
async def list_journal():
    return get_all_entries()

@app.post("/journal")
async def add_journal_entry(
    type_label: str = Form(...),
    type_color: str = Form(...),
    type_icon: str = Form(...),
    location: str = Form(...),
    date: str = Form(...),
    description: str = Form(...),
    tags: str = Form("")
):
    import json
    tag_list = json.loads(tags) if tags else []
    entry_data = {
        "type_label": type_label,
        "type_color": type_color,
        "type_icon": type_icon,
        "location": location,
        "date": date,
        "description": description,
        "tags": tag_list
    }
    new_entry = create_entry(entry_data)
    return new_entry

@app.delete("/journal/{entry_id}")
async def remove_journal_entry(entry_id: str):
    success = delete_entry(entry_id)
    if success:
        return {"status": "deleted"}
    return {"status": "not_found"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

