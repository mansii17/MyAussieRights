import json
from pathlib import Path

d = json.loads(Path('data/scraped/student_visa_500.json').read_text(encoding='utf-8'))
print(d['content'])
