import os
import json
from typing import TypedDict
from groq import Groq
from langgraph.graph import StateGraph, END
from backend.rag.retriever import retrieve, format_context
from dotenv import load_dotenv

load_dotenv()

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
LLM_MODEL = "llama-3.3-70b-versatile"

class PipelineState(TypedDict):
    query: str
    query_type: str
    visa_subclass: str
    retrieved_chunks: list
    answer: str
    sources: list
    pr_roadmap: dict
    follow_up_questions: list


def classify_query(state: PipelineState) -> PipelineState:
    prompt = f"""You are classifying a query from an international student in Australia.

Query: {state['query']}

Respond ONLY with a JSON object like this:
{{"query_type": "visa_conditions", "visa_subclass": "500"}}

query_type must be one of: visa_conditions, work_rights, pr_pathway, entitlements, general
visa_subclass must be one of: 500, 485, 189, 190, 491, unknown"""

    response = groq_client.chat.completions.create(
        model=LLM_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0,
        max_tokens=200
    )

    try:
        text = response.choices[0].message.content
        text = text.replace("```json", "").replace("```", "").strip()
        classification = json.loads(text)
    except Exception:
        classification = {"query_type": "general", "visa_subclass": "unknown"}

    return {
        **state,
        "query_type": classification.get("query_type", "general"),
        "visa_subclass": classification.get("visa_subclass", "unknown"),
    }


def retrieve_context(state: PipelineState) -> PipelineState:
    category_map = {
        "visa_conditions": "visa_conditions",
        "work_rights": "work_rights",
        "pr_pathway": "pr_pathway",
        "entitlements": "entitlements",
        "general": None
    }
    category_filter = category_map.get(state["query_type"])
    chunks = retrieve(state["query"], top_k=6, category_filter=category_filter)
    return {**state, "retrieved_chunks": chunks}


def generate_answer(state: PipelineState) -> PipelineState:
    context = format_context(state["retrieved_chunks"])

    sources = []
    seen = set()
    for c in state["retrieved_chunks"]:
        if c["source_url"] not in seen:
            seen.add(c["source_url"])
            sources.append({"url": c["source_url"], "section": c["section"]})

    system_prompt = """You are a helpful assistant for international students in Australia.
Answer questions about visa conditions, work rights, Medicare, and PR pathways.
- Answer ONLY from the provided context. Never make up information.
- Be specific and practical.
- Cite sources naturally.
- Use plain English, no legal jargon.
- Keep answers to 2-4 paragraphs."""

    user_prompt = f"""Question: {state['query']}

Context:
{context}

Provide a clear answer with citations. End with 2-3 follow-up questions the student might ask."""

    response = groq_client.chat.completions.create(
        model=LLM_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.3,
        max_tokens=800
    )

    answer_text = response.choices[0].message.content
    lines = answer_text.split("\n")
    follow_ups = [
        l.strip().lstrip("0123456789.-? ")
        for l in lines
        if l.strip().endswith("?") and len(l.strip()) > 10
    ][:3]

    return {
        **state,
        "answer": answer_text,
        "sources": sources,
        "follow_up_questions": follow_ups,
        "pr_roadmap": {}
    }


def build_pipeline():
    graph = StateGraph(PipelineState)
    graph.add_node("classify_query", classify_query)
    graph.add_node("retrieve_context", retrieve_context)
    graph.add_node("generate_answer", generate_answer)
    graph.set_entry_point("classify_query")
    graph.add_edge("classify_query", "retrieve_context")
    graph.add_edge("retrieve_context", "generate_answer")
    graph.add_edge("generate_answer", END)
    return graph.compile()


pipeline = build_pipeline()


def run_query(query: str) -> dict:
    initial_state = PipelineState(
        query=query,
        query_type="",
        visa_subclass="unknown",
        retrieved_chunks=[],
        answer="",
        sources=[],
        pr_roadmap={},
        follow_up_questions=[]
    )
    result = pipeline.invoke(initial_state)
    return {
        "answer": result["answer"],
        "sources": result["sources"],
        "query_type": result["query_type"],
        "follow_up_questions": result["follow_up_questions"],
        "pr_roadmap": result["pr_roadmap"]
    }