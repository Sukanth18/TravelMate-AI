import os
import re
import io
from functools import lru_cache
from gtts import gTTS
import base64
from openai import OpenAI

# Initialize OpenAI Client (Environment variables only)
def get_openai_client():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None
    return OpenAI(api_key=api_key)

client = get_openai_client()

def _clean_text_for_tts(text: str) -> str:
    """Strip Markdown formatting so gTTS speaks naturally and does less work."""
    cleaned = re.sub(r'[*_`#]+', '', text)
    cleaned = re.sub(r'^\s*[-•]\s*', '', cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned

@lru_cache(maxsize=64)
def _synthesize_cached(cleaned_text: str, code: str, tld: str) -> str:
    tts = gTTS(text=cleaned_text, lang=code, tld=tld)
    buf = io.BytesIO()
    tts.write_to_fp(buf)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()

def text_to_speech(text, lang_code):
    """Converts text to speech and generates a base64 MP3 audio string."""
    try:
        mapping = {
            "English": "en",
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
        code = mapping.get(lang_code, "en")
        tld = "co.in" if code == "en" else "com" # Use Indian accent for English

        cleaned_text = _clean_text_for_tts(text or "")
        if not cleaned_text:
            return None

        return _synthesize_cached(cleaned_text, code, tld)
    except Exception as e:
        print(f"Error in TTS: {e}")
        return None

def speech_to_text_whisper(audio_bytes):
    """Transcribes audio using OpenAI Whisper model."""
    if not client:
        print("⚠️ OpenAI API Key is missing.")
        return None
    try:
        if not audio_bytes:
            return None
            
        with open("assets/input_audio.wav", "wb") as f:
            f.write(audio_bytes)
            
        audio_file = open("assets/input_audio.wav", "rb")
        transcript = client.audio.transcriptions.create(
            model="whisper-1", 
            file=audio_file
        )
        return transcript.text
    except Exception as e:
        print(f"Whisper Error: {e}")
        return None

