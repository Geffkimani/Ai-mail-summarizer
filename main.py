# main.py — TextLens AI API  v1.1.0
# Run:    uvicorn main:app --reload
# Deploy: render.com or railway.app

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from openai import AsyncOpenAI
from dotenv import load_dotenv
import json
import os

# Load environment variables from .env
load_dotenv()

# ── App Setup ─────────────────────────────────────────────────────────────────
app = FastAPI(
    title="TextLens AI API",
    description="Async NLP API — summarization, classification, and entity extraction via OpenRouter",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# AsyncOpenAI client pointing at OpenRouter
client = AsyncOpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY"),
)

# Fallback chain — ordered by preference/reliability
MODELS = [
    "qwen/qwen3-next-80b-a3b-instruct:free",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "qwen/qwen-2.5-7b-instruct:free",
    "google/gemma-3-27b-it:free",
]


# ── Helpers ───────────────────────────────────────────────────────────────────
def _strip_fences(raw: str) -> str:
    """Remove markdown code fences from AI JSON responses."""
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return raw.strip()


async def _chat(messages: list[dict]) -> tuple[str, str]:
    """
    Try each model in the fallback chain.
    Returns (reply_text, model_used).
    Falls through on 429 (rate limit), 400 (provider error), or 404 (not found).
    Raises immediately on auth errors or if all models fail.
    """
    last_error = None

    for model in MODELS:
        try:
            print(f"DEBUG: Attempting model {model}...")
            response = await client.chat.completions.create(
                model=model,
                max_tokens=1024,
                messages=messages,
            )
            return response.choices[0].message.content, model
        except Exception as e:
            status = getattr(e, "status_code", None) or getattr(e, "status", None)
            print(f"WARNING: Model {model} failed (status={status}). Retrying with next model...")
            last_error = e
            # Fall through on rate limit, provider errors, or model-not-found
            if status in (429, 400, 404):
                continue
            else:
                # Auth errors or other critical failures should stop immediately
                raise e

    raise last_error


# ── Schemas ───────────────────────────────────────────────────────────────────
class SummarizeRequest(BaseModel):
    text:     str = Field(..., min_length=50, max_length=50000)
    length:   str = Field("standard", description="concise | standard | detailed")
    language: str = Field("English",  description="Output language")

class SummarizeResponse(BaseModel):
    summary:             str
    category:            str | None = None
    original_word_count: int
    summary_word_count:  int
    compression_ratio:   float
    length_mode:         str
    model:               str


class TicketRequest(BaseModel):
    text:     str = Field(..., min_length=10, max_length=50000)
    language: str = Field("English",  description="Output language")

class TicketResponse(BaseModel):
    summary:             str
    category:            str
    original_word_count: int
    summary_word_count:  int
    model:               str


class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=50000)

class ClassifyResponse(BaseModel):
    category:        str
    subcategory:     str
    sentiment:       str
    sentiment_score: float
    confidence:      float
    tags:            list[str]
    language:        str
    formality:       str
    intent:          str
    model:           str


class ExtractRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=50000)
    entity_types: list[str] = Field(
        default=["names", "dates", "prices", "organizations", "locations"],
        description=(
            "Which entity types to pull out. Supported: "
            "names, dates, prices, organizations, locations, emails, phone_numbers, urls"
        ),
    )

class ExtractResponse(BaseModel):
    entities:     dict[str, list[str]]
    entity_count: int
    model:        str


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "api": "TextLens AI", "version": "1.1.0"}

@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "models": MODELS}


# ── POST /summarize ───────────────────────────────────────────────────────────
@app.post("/summarize", response_model=SummarizeResponse, tags=["NLP"])
async def summarize(req: SummarizeRequest):
    length_instructions = {
        "concise":  "Write 1-2 sentences only. Capture the absolute core idea.",
        "standard": "Write 3-5 sentences. Cover all key points clearly.",
        "detailed": (
            "Write a structured summary with three labelled sections:\n"
            "Overview (2-3 sentences)\n"
            "Key Points (bullet list)\n"
            "Conclusion (1-2 sentences)"
        ),
    }
    instruction = length_instructions.get(req.length, length_instructions["standard"])

    prompt = (
        f"Analyze the following text in {req.language}.\n"
        f"1. Summarize it: {instruction}\n"
        "2. Categorize it as one of: urgent, unimportant, easy fix, critical.\n\n"
        "Return a JSON object with 'summary' and 'category' keys.\n"
        f"TEXT:\n{req.text}\n\n"
        "Return ONLY the JSON. No preamble."
    )

    try:
        raw, model_used = await _chat([{"role": "user", "content": prompt}])
        data = json.loads(_strip_fences(raw))
        summary = data.get("summary", "").strip()
        category = data.get("category", "Unknown")

        original_wc = len(req.text.split())
        summary_wc  = len(summary.split())
        ratio       = round(summary_wc / original_wc, 3) if original_wc else 0.0

        return SummarizeResponse(
            summary=summary,
            category=category,
            original_word_count=original_wc,
            summary_word_count=summary_wc,
            compression_ratio=ratio,
            length_mode=req.length,
            model=model_used,
        )
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── POST /ticket ──────────────────────────────────────────────────────────────
@app.post("/ticket", response_model=TicketResponse, tags=["IT"])
async def ticket(req: TicketRequest):
    prompt = (
        f"Analyze the following IT support ticket in {req.language}.\n"
        "1. Summarize the issue clearly (3-5 sentences).\n"
        "2. Categorize it as one of: easy fix, urgent, critical, manual look over.\n\n"
        "Return a JSON object with 'summary' and 'category' keys.\n"
        f"TICKET TEXT:\n{req.text}\n\n"
        "Return ONLY the JSON. No preamble."
    )

    try:
        raw, model_used = await _chat([{"role": "user", "content": prompt}])
        data = json.loads(_strip_fences(raw))
        summary = data.get("summary", "").strip()
        category = data.get("category", "Unknown")

        return TicketResponse(
            summary=summary,
            category=category,
            original_word_count=len(req.text.split()),
            summary_word_count=len(summary.split()),
            model=model_used,
        )
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── POST /classify ────────────────────────────────────────────────────────────
@app.post("/classify", response_model=ClassifyResponse, tags=["NLP"])
async def classify(req: ClassifyRequest):
    prompt = f"""Analyze the following text and return a JSON object with these exact fields:

{{
  "category": "<Technology | Finance | Health | Politics | Sports | Entertainment | Education | Legal | Marketing | Customer Support | Other>",
  "subcategory": "<specific subcategory>",
  "sentiment": "<positive | neutral | negative | mixed>",
  "sentiment_score": <float -1.0 to 1.0>,
  "confidence": <float 0.0 to 1.0>,
  "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
  "language": "<detected language>",
  "formality": "<formal | informal | neutral>",
  "intent": "<inform | persuade | request | complain | question | instruct | narrate>"
}}

TEXT:
{req.text}

Return ONLY the JSON. No markdown, no explanation."""

    try:
        raw, model_used = await _chat([{"role": "user", "content": prompt}])
        data = json.loads(_strip_fences(raw))

        return ClassifyResponse(
            category=data.get("category", "Unknown"),
            subcategory=data.get("subcategory", "Unknown"),
            sentiment=data.get("sentiment", "neutral"),
            sentiment_score=float(data.get("sentiment_score", 0.0)),
            confidence=float(data.get("confidence", 0.0)),
            tags=data.get("tags", []),
            language=data.get("language", "English"),
            formality=data.get("formality", "neutral"),
            intent=data.get("intent", "inform"),
            model=model_used,
        )
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── POST /extract ─────────────────────────────────────────────────────────────
@app.post("/extract", response_model=ExtractResponse, tags=["NLP"])
async def extract(req: ExtractRequest):
    template_fields = "\n".join(
        f'  "{et}": ["<value>", "..."]'
        for et in req.entity_types
    )
    template = "{\n" + template_fields + "\n}"

    prompt = f"""Extract entities from the text below.
Return a JSON object with ONLY these keys: {", ".join(f'"{e}"' for e in req.entity_types)}

Rules:
- Extract exact values as they appear in the text (preserve original spelling/casing).
- If no values found for a key, return an empty list [] — never omit the key.
- Prices: include currency symbol and amount (e.g. "KES 4,500", "$99.99").
- Dates: preserve original format (e.g. "12 June 2024", "Q3 2025").
- No invented values. Only extract what is explicitly present.

Template:
{template}

TEXT:
{req.text}

Return ONLY the JSON. No markdown, no explanation."""

    try:
        raw, model_used = await _chat([{"role": "user", "content": prompt}])
        data: dict[str, list[str]] = json.loads(_strip_fences(raw))

        # Guarantee all requested keys exist even if model omitted them
        for et in req.entity_types:
            data.setdefault(et, [])

        total = sum(len(v) for v in data.values())
        return ExtractResponse(entities=data, entity_count=total, model=model_used)

    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))