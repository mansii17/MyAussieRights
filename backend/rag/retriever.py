import json
import os
import boto3
import psycopg2
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")
AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")
EMBEDDING_MODEL = "amazon.titan-embed-text-v2:0"


def embed_query(query: str) -> list[float]:
    bedrock = boto3.client("bedrock-runtime", region_name=AWS_REGION)
    response = bedrock.invoke_model(
        modelId=EMBEDDING_MODEL,
        body=json.dumps({"inputText": query, "dimensions": 1024})
    )
    return json.loads(response["body"].read())["embedding"]


def retrieve(query: str, top_k: int = 8, category_filter: str = None) -> list[dict]:
    query_embedding = embed_query(query)
    conn = psycopg2.connect(DB_URL)
    cur = conn.cursor()

    if category_filter:
        cur.execute("""
            SELECT chunk_id, source_id, source_url, category, section, text,
                   1 - (embedding <=> %s::vector) AS similarity
            FROM documents
            WHERE category = %s
            ORDER BY similarity DESC
            LIMIT %s;
        """, (str(query_embedding), category_filter, top_k))
    else:
        cur.execute("""
            SELECT chunk_id, source_id, source_url, category, section, text,
                   1 - (embedding <=> %s::vector) AS similarity
            FROM documents
            ORDER BY similarity DESC
            LIMIT %s;
        """, (str(query_embedding), top_k))

    rows = cur.fetchall()
    cur.close()
    conn.close()

    return [{
        "chunk_id": row[0],
        "source_id": row[1],
        "source_url": row[2],
        "category": row[3],
        "section": row[4],
        "text": row[5],
        "similarity": float(row[6])
    } for row in rows]


def format_context(chunks: list[dict]) -> str:
    context_parts = []
    for i, chunk in enumerate(chunks):
        context_parts.append(
            f"[Source {i+1}: {chunk['source_url']}]\n"
            f"Section: {chunk['section']}\n"
            f"{chunk['text']}"
        )
    return "\n\n---\n\n".join(context_parts)