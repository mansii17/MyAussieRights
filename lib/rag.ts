import "server-only";
import { embed } from "ai";
import { EMBEDDING_MODEL, supabaseAdmin } from "./config.ts";
import type { Category, Source } from "./types.ts";

type Row = {
  id: string;
  category: Category;
  title: string;
  source_name: string;
  url: string;
  checked: string;
  content: string;
};

export async function retrieve(query: string, count = 6): Promise<Row[]> {
  const { embedding } = await embed({ model: EMBEDDING_MODEL, value: query, maxRetries: 0, abortSignal: AbortSignal.timeout(15_000) });
  const { data, error } = await supabaseAdmin().rpc("match_documents", {
    query_embedding: JSON.stringify(embedding),
    match_count: count,
  });
  if (error) throw new Error(`Supabase search failed: ${error.message}`);
  if (!data?.length) throw new Error("The documents table is empty. Run: npm run seed");
  return data as Row[];
}

/** Every entry in one category. Needs no AI call. */
export async function byCategory(category: Category): Promise<Row[]> {
  const { data, error } = await supabaseAdmin()
    .from("documents")
    .select("id, category, title, source_name, url, checked, content")
    .eq("category", category)
    .order("id");
  if (error) throw new Error(`Supabase read failed: ${error.message}`);
  if (!data.length) throw new Error("The documents table is empty. Run: npm run seed");
  return data as Row[];
}

export function toContext(rows: Row[]) {
  return rows
    .map((r, i) => `[${i + 1}] ${r.title}\nSource: ${r.source_name}, checked ${r.checked}\n${r.content}`)
    .join("\n\n");
}

export function toSource(row: Row, index: number): Source {
  return { n: index + 1, title: row.title, name: row.source_name, url: row.url, checked: row.checked };
}

export function today() {
  return new Date().toLocaleDateString("en-AU", { dateStyle: "long", timeZone: "Australia/Sydney" });
}
