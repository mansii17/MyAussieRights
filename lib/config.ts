import { createClient } from "@supabase/supabase-js";

/** Any model on Vercel AI Gateway works: https://vercel.com/ai-gateway/models */
export const CHAT_MODEL = process.env.CHAT_MODEL || "google/gemini-2.5-flash";

/** Changing this means changing vector(1536) in supabase/schema.sql and re-running the seed. */
export const EMBEDDING_MODEL = "cohere/embed-v4.0";

export const DAILY_REQUEST_LIMIT = Number(process.env.DAILY_REQUEST_LIMIT) || 500;

/** The Vercel–Supabase integration uses the longer names, so accept both. */
export function supabaseSecretKey() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return key;
}

/** Server-only: this client bypasses row level security. */
export function supabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("SUPABASE_URL is not set");
  return createClient(url, supabaseSecretKey(), { auth: { persistSession: false } });
}
