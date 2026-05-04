# TextLens AI API 🔍
> Async NLP REST API — summarization, classification, and entity extraction powered by Claude AI + FastAPI.

## Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | Health check |
| GET | `/health` | Status + model info |
| POST | `/summarize` | Compress any text (concise / standard / detailed) |
| POST | `/classify` | Sentiment · category · intent · tags |
| POST | `/extract` | Pull names, dates, prices, orgs from messy text |

## Quick Start

```bash
# 1. Install
pip install -r requirements.txt

# 2. Set your API key
export ANTHROPIC_API_KEY=sk-ant-...

# 3. Run
uvicorn main:app --reload
```

Open `http://localhost:8000/docs` for the interactive Swagger UI.

---

## Example Requests

### POST /summarize
```json
{ "text": "Long article...", "length": "standard", "language": "English" }
```
```json
{
  "summary": "Concise summary...",
  "original_word_count": 842,
  "summary_word_count": 67,
  "compression_ratio": 0.079,
  "length_mode": "standard",
  "model": "claude-sonnet-4-20250514"
}
```

### POST /classify
```json
{ "text": "Your text here..." }
```
```json
{
  "category": "Technology",
  "subcategory": "Artificial Intelligence",
  "sentiment": "positive",
  "sentiment_score": 0.78,
  "confidence": 0.94,
  "tags": ["AI", "machine learning", "automation", "innovation", "software"],
  "language": "English",
  "formality": "formal",
  "intent": "inform",
  "model": "claude-sonnet-4-20250514"
}
```

### POST /extract
```json
{
  "text": "Please send the invoice of KES 45,000 to John Kamau at john@example.com by 30 June 2025.",
  "entity_types": ["names", "dates", "prices", "emails"]
}
```
```json
{
  "entities": {
    "names":  ["John Kamau"],
    "dates":  ["30 June 2025"],
    "prices": ["KES 45,000"],
    "emails": ["john@example.com"]
  },
  "entity_count": 4,
  "model": "claude-sonnet-4-20250514"
}
```

---

## Why async?

Every endpoint uses `async def` + `await client.messages.create(...)`.
This means the server never blocks — while Claude is thinking, uvicorn can
serve other incoming requests concurrently. This is how production AI APIs
should be built.

---

## Deploy to Render (free)

1. Push this folder to a GitHub repo
2. Go to [render.com](https://render.com) → **New Web Service** → connect repo
3. Add env variable: `ANTHROPIC_API_KEY = sk-ant-...`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Your Swagger UI lives at `https://your-app.onrender.com/docs`

## Tech Stack
- **FastAPI** — API framework with auto Swagger docs
- **AsyncAnthropic** — non-blocking Claude AI client
- **Pydantic v2** — request/response validation
- **Uvicorn** — ASGI server

---
Built by Kimani · TextLens AI v1.1.0