# MyAussieRights

Plain-English answers about Australian student visas, work rights, health cover and PR pathways, with links to the official sources. Includes a PR roadmap that estimates points under both the current points test and the new test starting 1 July 2027.

General information only, not legal or migration advice.

## How it works

| Part | Technology |
|---|---|
| Website and API | Next.js on Vercel |
| Database and search | Supabase (Postgres + pgvector) |
| AI models | Vercel AI Gateway (Gemini 2.5 Flash, Cohere embeddings) |

1. The question is turned into an embedding and matched against the knowledge base in Supabase.
2. The best matches go to the AI model, which answers only from them and cites each fact.
3. Citations that don't match a real source are removed before the answer is shown.

PR points are calculated in `lib/points.ts`, not by the AI model.

## Set up

You need Node.js 24 or later.

1. **Supabase:** create a project, open SQL Editor, paste in `supabase/schema.sql` and press Run.
2. **Keys:** copy `.env.example` to `.env.local` and fill in the three values.
3. **Run:**

```bash
npm install
npm run seed   # loads data/knowledge.json into Supabase
npm run dev    # http://localhost:3000
```

## Deploy

Import the GitHub repository in Vercel, keep the default settings, and add the same three environment variables. Every push to `main` then deploys automatically.

The AI Gateway free tier allows about 5 requests per minute per model across the whole site. Visitors over that see a "busy" message. Paid credit raises the limit and unlocks other models through `CHAT_MODEL`.

## Keep the answers current

Visa rules change often. Edit `data/knowledge.json`, update the entry's `checked` date, and run `npm run seed`. If the points table changes, edit `lib/points.ts` and its tests too.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The original FastAPI and React version is in `backend/` and `frontend/` for reference. The website doesn't use it.
