import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()  # <-- add this line

# Initialize client with your API key
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Make a request
response = client.chat.completions.create(
    model="openai/gpt-oss-120b",  # <-- updated model
    messages=[
        {"role": "user", "content": "Explain machine learning in simple terms"}
    ]
)

# Extract and print token usage
usage = response.usage

print("Prompt Tokens:", usage.prompt_tokens)
print("Completion Tokens:", usage.completion_tokens)
print("Total Tokens:", usage.total_tokens)