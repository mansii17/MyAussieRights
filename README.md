# MyAussieRights 🇦🇺

AI-powered visa rights and PR pathway advisor for international students in Australia.

## What it does

International students ask plain English questions and get accurate, cited answers about:
- **Visa conditions** — what you can and can't do on your student visa
- **Work rights** — hours, pay, employer obligations
- **Medicare & OSHC** — health cover eligibility
- **PR pathways** — points test, 485, 189, 190, 491 visas
- **Personalised PR roadmap** — based on your degree, age, location, and experience

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Embeddings | AWS Bedrock Titan v2 (1024-dim) |
| Vector DB | pgvector on PostgreSQL (Neon) |
| LLM | Groq + Llama 3.3 70B |
| Pipeline | LangGraph (classify → retrieve → generate) |
| Backend | FastAPI (Python) |
| Frontend | React + Vite |

## Architecture
User Query
↓
Classify query type (visa/work/PR/entitlements)
↓
Cosine similarity search in pgvector
↓
Retrieved chunks injected into LLM prompt
↓
Cited answer + follow-up questions

## Running locally

```bash
# Backend
pip install -r requirements.txt
uvicorn backend.api.main:app --reload --port 8000

# Frontend
cd frontend
pnpm install
pnpm run dev
```

## Data Sources
- Study Australia (studyaustralia.gov.au)
- Fair Work Australia (fairwork.gov.au)
- Services Australia (servicesaustralia.gov.au)
- Department of Home Affairs