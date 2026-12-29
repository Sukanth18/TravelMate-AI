from logic.engine import client, get_engine

def _run_summary(system_prompt: str, user_prompt: str, temperature: float, max_completion_tokens: int) -> str:
    model_name = get_engine().model_name
    kwargs = {
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "model": model_name,
        "temperature": temperature,
        "max_completion_tokens": max_completion_tokens,
    }
    if model_name.startswith("openai/gpt-oss"):
        kwargs["reasoning_effort"] = "low"
    response = client.chat.completions.create(**kwargs)
    return response.choices[0].message.content

def abstractive_summary(text):
    """Uses Groq LLM for high-quality abstractive summarization."""
    if not client:
        return "AI client not initialized. Please set your GROQ_API_KEY."
    if not text or not text.strip():
        return "No text provided for summarization."
    try:
        return _run_summary(
            system_prompt="You are a travel editor. Summarize the following travel text into a precise, meaningful, and attractive summary for tourists. Focus on the most useful information.",
            user_prompt=f"Text to summarize: {text}",
            temperature=0.5,
            max_completion_tokens=1024,
        )
    except Exception as e:
        return f"Summarization failed: {str(e)}"

def extractive_summary(text):
    """Uses Groq LLM to extract key sentences as concise bullet points."""
    if not client:
        return "AI client not initialized. Please set your GROQ_API_KEY."
    if not text or not text.strip():
        return "No text provided for extraction."
    try:
        return _run_summary(
            system_prompt="You are a travel editor. Extract exactly 3 key bullet points from the following text without changing the wording much. Keep it professional.",
            user_prompt=f"Text to extract from: {text}",
            temperature=0.3,
            max_completion_tokens=1024,
        )
    except Exception as e:
        return f"Extraction failed: {str(e)}"
