from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from backend.rag.pipeline import run_query
from backend.rag.pr_roadmap import generate_pr_roadmap

app = FastAPI(title="Am I Covered? API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    question: str


class QueryResponse(BaseModel):
    answer: str
    sources: list
    query_type: str
    follow_up_questions: list
    pr_roadmap: dict | None


class RoadmapRequest(BaseModel):
    visa_subclass: str = "500"
    degree_level: str = "master"
    field_of_study: str
    location: str = "melbourne"
    years_experience: int = 0
    age: int = 25
    english_level: str = "proficient"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/ask", response_model=QueryResponse)
def ask(request: QueryRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    try:
        result = run_query(request.question)
        return QueryResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/pr-roadmap")
def pr_roadmap(request: RoadmapRequest):
    try:
        roadmap = generate_pr_roadmap(
            visa_subclass=request.visa_subclass,
            degree_level=request.degree_level,
            field_of_study=request.field_of_study,
            location=request.location,
            years_experience=request.years_experience,
            age=request.age,
            english_level=request.english_level
        )
        return roadmap
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/suggested-questions")
def suggested_questions():
    return {
        "questions": [
            "Can I work more than 48 hours a fortnight during semester break?",
            "Do I qualify for Medicare as an international student from India?",
            "I'm finishing a Masters in IT in Melbourne — what are my PR options?",
            "What happens to my visa if I fail a unit?",
            "What is the 485 graduate visa and do I qualify?",
            "How many points do I need to get a PR invitation?",
        ]
    }