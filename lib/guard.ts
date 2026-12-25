import "server-only";
import { createHmac } from "node:crypto";
import { DAILY_REQUEST_LIMIT, supabaseAdmin, supabaseSecretKey } from "./config.ts";

const PER_VISITOR = 15;
const PER_VISITOR_SECONDS = 10 * 60;

/** Returns an error response if this request is over a limit, otherwise null. */
export async function rateLimit(request: Request): Promise<Response | null> {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  // Store a keyed hash so raw IP addresses are never saved.
  const visitor = createHmac("sha256", supabaseSecretKey()).update(ip.trim()).digest("hex").slice(0, 32);

  const db = supabaseAdmin();
  const hit = async (key: string, max: number, seconds: number) => {
    const { data, error } = await db.rpc("hit_rate_limit", {
      limit_key: key,
      max_hits: max,
      window_seconds: seconds,
    });
    if (error) throw new Error(`Rate limit check failed: ${error.message}`);
    return data as boolean;
  };

  // Check the visitor first, so one blocked visitor can't use up everyone's daily allowance.
  if (!(await hit(`visitor:${visitor}`, PER_VISITOR, PER_VISITOR_SECONDS))) {
    return Response.json(
      { error: "You've asked a lot of questions in a short time. Please try again in 10 minutes." },
      { status: 429 },
    );
  }
  if (!(await hit("everyone", DAILY_REQUEST_LIMIT, 24 * 60 * 60))) {
    return Response.json(
      { error: "The site has reached its limit for today. Please come back tomorrow." },
      { status: 429 },
    );
  }
  return null;
}

/** Logs the real error for the owner and shows visitors a safe message. */
export function failure(where: string, error: unknown) {
  console.error(`[${where}]`, error);
  // AI Gateway allows only a few requests per minute on the free tier.
  if ((error as { statusCode?: number } | null)?.statusCode === 429) {
    return Response.json(
      { error: "The site is busy right now. Please try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }
  return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}
