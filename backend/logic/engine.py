import os
from groq import Groq
from mtranslate import translate
from data.places import TOURISM_DATA, CATEGORIES
import re

# Simple local state replacement for last_place (Production apps should use Redis or Database)
_state = {"last_place": None}

from dotenv import load_dotenv

load_dotenv()

# Initialize Groq Client
def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        print("❌ ERROR: GROQ_API_KEY not found in environment.")
        return None
    return Groq(api_key=api_key)

client = get_groq_client()



class TravelMateEngine:
    def __init__(self, model_name="openai/gpt-oss-120b"):
        self.model_name = model_name
        
    def preprocess_input(self, text):
        return re.sub(r'[^\w\s\?]', '', text).strip()

    def detect_and_translate(self, text, target_lang="en"):
        return translate(text, target_lang)

    def get_tourism_info(self, query_en):
        """Domain-specific logic to extract data from tourism_db."""
        query_en = query_en.lower()
        found_place = None
        found_state = None
        
        for state, places in TOURISM_DATA.items():
            if state.lower() in query_en:
                found_state = state
            for place, details in places.items():
                # Match full key, base name before '(', alias inside '(...)', '&' parts, and without 'national park'
                candidates = [place.lower()]
                if "(" in place:
                    base, rest = place.split("(", 1)
                    candidates.append(base.strip().lower())
                    alias = rest.rstrip(")").strip().lower()
                    if alias:
                        candidates.append(alias)
                for item in list(candidates):
                    if " & " in item:
                        candidates.extend(part.strip() for part in item.split(" & "))
                    if item.endswith(" national park"):
                        candidates.append(item.replace(" national park", "").strip())
                    if item.endswith(" island"):
                        candidates.append(item.replace(" island", "").strip())
                if any(len(c) >= 3 and c in query_en for c in candidates):
                    found_place = place
                    found_state = state
                    break
            if found_place:
                break
        
        if found_place:
            details = TOURISM_DATA[found_state][found_place]
            _state["last_place"] = found_place
            
            context = f"Destination: {found_place}, State: {found_state}, Category: {details['category']}. "
            context += f"Description: {details['description']}. Attractions: {', '.join(details['attractions'])}. "
            context += f"Best Time: {details['best_time']}. Fee: {details['entry_fee']}."
            return context, True
        
        return None, False

    def generate_response(self, user_input, language="English", temperature=0.7):
        """Main response generation flow using Groq (Llama 3)."""
        
        input_en = user_input
        if language != "English":
            input_en = self.detect_and_translate(user_input, "en")
        
        db_context, is_specific = self.get_tourism_info(input_en)
        
        if not db_context and ("packing" in input_en.lower() or "list" in input_en.lower()):
            last_place = _state.get("last_place")
            if last_place:
                for state, places in TOURISM_DATA.items():
                    if last_place in places:
                        p_list = places[last_place]['packing_list']
                        db_context = f"The user is asking for a packing list for {last_place}. The items are: {', '.join(p_list)}."
                        break

        system_prompt = (
            "You are TravelMate, a helpful and friendly multilingual tourism assistant. "
            "Explore India with insights on culture, weather, and heritage. "
            "Respond naturally to greetings. If the user greets you, respond warmly. "
            "If the user says 'HI' or similar simple greetings, respond ONLY with: 'Hello! I'm travelmate, your travel guide. Where shall the wind take you today?' and nothing else. "
            "Only provide a trip plan or specific dates/itineraries when the user explicitly asks for them. "
            "When providing plans or suggestions, ALWAYS use a structured, vertical timeline format with bullet points. "
            "Each bullet should be on a separate line. Keep 'Day 1', 'Day 2', etc., near the left margin. "
            "Example format:\n- 09:00 AM: Activity description\n- 12:00 PM: Next activity\n"
            "Use context when provided. End specific suggestions by asking: 'Do you want the packing list?'"
        )
        
        user_prompt = f"Context: {db_context if db_context else 'None'}\nUser Query: {input_en}"
        
        try:
            if not client:
                return "Error: AI client not initialized. Please set your GROQ_API_KEY."
            completion_kwargs = {
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "model": self.model_name,
                "temperature": temperature,
                "max_completion_tokens": 4096,
            }
            if self.model_name.startswith("openai/gpt-oss"):
                completion_kwargs["reasoning_effort"] = "low"
            chat_completion = client.chat.completions.create(**completion_kwargs)
            response_en = chat_completion.choices[0].message.content
        except Exception as e:
            response_en = f"I'm sorry, I'm having trouble connecting to Groq. Error: {str(e)}"

        if language == "English":
            return response_en
            
        mapping = {
            "French": "fr",
            "Tamil": "ta",
            "Spanish": "es",
            "German": "de",
            "Italian": "it",
            "Portuguese": "pt",
            "Dutch": "nl",
            "Hindi": "hi",
            "Japanese": "ja",
            "Korean": "ko",
            "Russian": "ru",
            "Chinese": "zh-CN"
        }
        target_code = mapping.get(language, "en")
        return translate(response_en, target_code)

_engine_instance = None
def get_engine():
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = TravelMateEngine()
    return _engine_instance

