import json
import re
from pathlib import Path


def semantic_chunk(text: str, source_id: str, source_url: str,
                   category: str, max_chunk_tokens: int = 400) -> list[dict]:
    chunks = []
    chunk_id = 0
    sections = re.split(r'\n(?=[A-Z][^\n]{0,60}\n)', text)
    current_section_title = "Overview"

    for section in sections:
        lines = section.strip().splitlines()
        if not lines:
            continue
        if len(lines[0]) < 80 and (lines[0].istitle() or lines[0].isupper()):
            current_section_title = lines[0]
            lines = lines[1:]

        paragraphs = re.split(r'\n{2,}', "\n".join(lines))
        current_chunk = []
        current_tokens = 0

        for para in paragraphs:
            para = para.strip()
            if not para:
                continue
            para_tokens = len(para) // 4
            if current_tokens + para_tokens > max_chunk_tokens and current_chunk:
                chunks.append({
                    "chunk_id": f"{source_id}_{chunk_id}",
                    "source_id": source_id,
                    "source_url": source_url,
                    "category": category,
                    "section": current_section_title,
                    "text": "\n\n".join(current_chunk),
                    "token_estimate": current_tokens
                })
                chunk_id += 1
                current_chunk = []
                current_tokens = 0
            current_chunk.append(para)
            current_tokens += para_tokens

        if current_chunk:
            chunks.append({
                "chunk_id": f"{source_id}_{chunk_id}",
                "source_id": source_id,
                "source_url": source_url,
                "category": category,
                "section": current_section_title,
                "text": "\n\n".join(current_chunk),
                "token_estimate": current_tokens
            })
            chunk_id += 1

    return chunks


def run():
    scraped_dir = Path("data/scraped")
    chunks_dir = Path("data/chunks")
    chunks_dir.mkdir(exist_ok=True)

    all_chunks = []
    scraped_files = list(scraped_dir.glob("*.json"))

    if not scraped_files:
        print("No scraped files found. Run scraper.py first.")
        return

    print(f"Chunking {len(scraped_files)} documents...\n")

    for file in scraped_files:
        with open(file) as f:
            doc = json.load(f)
        chunks = semantic_chunk(
            text=doc["content"],
            source_id=doc["id"],
            source_url=doc["url"],
            category=doc["category"]
        )
        all_chunks.extend(chunks)
        print(f"  ✓ {doc['id']}: {len(chunks)} chunks")

    with open(chunks_dir / "all_chunks.json", "w") as f:
        json.dump(all_chunks, f, indent=2)

    print(f"\nTotal chunks: {len(all_chunks)}")
    print(f"Next step: run embedder.py")

if __name__ == "__main__":
    run()