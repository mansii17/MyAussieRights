import json
import os
import sys
import boto3
import psycopg2
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")
AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")
EMBEDDING_MODEL = "amazon.titan-embed-text-v2:0"
EMBEDDING_DIM = 1024


def get_db_conn():
    return psycopg2.connect(DB_URL)


def get_bedrock_client():
    return boto3.client("bedrock-runtime", region_name=AWS_REGION)


def embed_text(bedrock_client, text: str) -> list[float]:
    response = bedrock_client.invoke_model(
        modelId=EMBEDDING_MODEL,
        body=json.dumps({"inputText": text, "dimensions": EMBEDDING_DIM})
    )
    body = json.loads(response["body"].read())
    return body["embedding"]


def setup_db():
    conn = get_db_conn()
    cur = conn.cursor()
    cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    cur.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id SERIAL PRIMARY KEY,
            chunk_id TEXT UNIQUE NOT NULL,
            source_id TEXT NOT NULL,
            source_url TEXT NOT NULL,
            category TEXT NOT NULL,
            section TEXT,
            text TEXT NOT NULL,
            embedding vector(1024),
            created_at TIMESTAMP DEFAULT NOW()
        );
    """)
    cur.execute("""
        CREATE INDEX IF NOT EXISTS documents_embedding_idx
        ON documents USING ivfflat (embedding vector_cosine_ops)
        WITH (lists = 50);
    """)
    conn.commit()
    cur.close()
    conn.close()
    print("✓ Database setup complete")


def run():
    chunks_file = Path("data/chunks/all_chunks.json")
    if not chunks_file.exists():
        print("No chunks found. Run chunker.py first.")
        return

    with open(chunks_file) as f:
        chunks = json.load(f)

    bedrock = get_bedrock_client()
    conn = get_db_conn()
    cur = conn.cursor()

    print(f"Embedding {len(chunks)} chunks...\n")
    success = 0

    for i, chunk in enumerate(chunks):
        try:
            cur.execute("SELECT id FROM documents WHERE chunk_id = %s", (chunk["chunk_id"],))
            if cur.fetchone():
                continue

            embedding = embed_text(bedrock, chunk["text"])

            cur.execute("""
                INSERT INTO documents (chunk_id, source_id, source_url, category, section, text, embedding)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (chunk_id) DO UPDATE SET
                    embedding = EXCLUDED.embedding;
            """, (
                chunk["chunk_id"],
                chunk["source_id"],
                chunk["source_url"],
                chunk["category"],
                chunk.get("section", ""),
                chunk["text"],
                str(embedding)
            ))

            conn.commit()
            success += 1

            if (i + 1) % 10 == 0:
                print(f"  {i + 1}/{len(chunks)} embedded...")

        except Exception as e:
            print(f"  ✗ Failed chunk {chunk['chunk_id']}: {e}")
            conn.rollback()

    cur.close()
    conn.close()
    print(f"\n✓ Done. {success} chunks embedded and stored.")


if __name__ == "__main__":
    if "--setup-db" in sys.argv:
        setup_db()
    else:
        run()