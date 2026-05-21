import json
from pathlib import Path

for f in sorted(Path('data/scraped').glob('*.json')):
    d = json.loads(f.read_text(encoding='utf-8'))
    print(f"{f.stem}: {len(d['content'])} chars")