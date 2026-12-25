// Loads data/knowledge.json into Supabase. Run after every edit: npm run seed
import { readFile } from "node:fs/promises";
import { embedMany } from "ai";
import { EMBEDDING_MODEL, supabaseAdmin } from "../lib/config.ts";

type Entry = {
  id: string;
  category: string;
  title: string;
  source_name: string;
  url: string;
  checked: string;
  text: string;
};

const entries: Entry[] = JSON.parse(await readFile(new URL("../data/knowledge.json", import.meta.url), "utf8"));
console.log(`Embedding ${entries.length} entries with ${EMBEDDING_MODEL}...`);

const { embeddings } = await embedMany({
  model: EMBEDDING_MODEL,
  values: entries.map((e) => `${e.title}\n${e.text}`),
});

const db = supabaseAdmin();
const { error } = await db.from("documents").upsert(
  entries.map(({ text, ...entry }, i) => ({
    ...entry,
    content: text,
    embedding: JSON.stringify(embeddings[i]),
  })),
);
if (error) throw new Error(`Could not save: ${error.message}. Did you run supabase/schema.sql?`);

// Remove entries that were deleted from the file.
const ids = entries.map((e) => `"${e.id}"`).join(",");
const { error: cleanupError } = await db.from("documents").delete().not("id", "in", `(${ids})`);
if (cleanupError) throw new Error(`Could not remove old entries: ${cleanupError.message}`);

const { count } = await db.from("documents").select("id", { count: "exact", head: true });
console.log(`Done. Supabase now has ${count} entries.`);
