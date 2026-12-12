import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { isBot, kvEnabled, kvPipeline, visitorId } from "@/lib/kv";
import { checkPassword } from "@/lib/github";

/**
 * Guestbook with approval.
 *   GET                               -> approved entries, newest first
 *   POST { name, note, doodle, hp }   -> new entry, held for approval (1 per visitor per 10 min)
 *   POST { password, action: "list" | "approve" | "reject" | "delete", id? } -> admin
 * Redis: hash gb:entries (id -> JSON), sorted sets gb:pending and gb:approved (score = time).
 */

type Entry = { id: string; name: string; note: string; doodle: string; at: number };

const DOODLE_RE = /^[0-5]{256}$/; // 16x16, 0 = empty, 1-5 = palette colors
const clean = (s: unknown, max: number) =>
  typeof s === "string"
    ? s
        .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

async function entries(key: string, limit = 300): Promise<Entry[]> {
  const ids = ((await kvPipeline([["ZREVRANGE", key, 0, limit - 1]]))?.[0] as string[]) || [];
  if (!ids.length) return [];
  const raw = ((await kvPipeline([["HMGET", "gb:entries", ...ids]]))?.[0] as (string | null)[]) || [];
  return raw.flatMap((r) => {
    try {
      return r ? [JSON.parse(r) as Entry] : [];
    } catch {
      return [];
    }
  });
}

export async function GET() {
  if (!kvEnabled()) return NextResponse.json({ enabled: false, entries: [] });
  try {
    return NextResponse.json({ enabled: true, entries: await entries("gb:approved") }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ enabled: false, entries: [] });
  }
}

export async function POST(req: Request) {
  if (!kvEnabled()) return NextResponse.json({ error: "The guestbook isn't open yet." }, { status: 503 });
  let body: { name?: unknown; note?: unknown; doodle?: unknown; hp?: unknown; password?: unknown; action?: string; id?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  // ---- admin ----
  if (body.action) {
    const auth = checkPassword(body.password);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const id = typeof body.id === "string" && /^[a-f0-9-]{36}$/.test(body.id) ? body.id : "";
    try {
      if (body.action === "approve" && id) {
        const score = Date.now();
        await kvPipeline([["ZREM", "gb:pending", id], ["ZADD", "gb:approved", score, id]]);
      } else if ((body.action === "reject" || body.action === "delete") && id) {
        await kvPipeline([["ZREM", "gb:pending", id], ["ZREM", "gb:approved", id], ["HDEL", "gb:entries", id]]);
      } else if (body.action !== "list") {
        return NextResponse.json({ error: "unknown action" }, { status: 400 });
      }
      return NextResponse.json({ ok: true, pending: await entries("gb:pending"), approved: await entries("gb:approved") });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
    }
  }

  // ---- visitor ----
  if (isBot(req) || body.hp) return NextResponse.json({ ok: true }); // honeypot: pretend it worked
  const note = clean(body.note, 240);
  const name = clean(body.name, 40) || "a visitor";
  const doodle = typeof body.doodle === "string" && DOODLE_RE.test(body.doodle) && /[1-5]/.test(body.doodle) ? body.doodle : "";
  if (!note && !doodle) return NextResponse.json({ error: "Write a note or draw something first." }, { status: 400 });

  const vid = visitorId(req);
  try {
    const gate = await kvPipeline([["SET", `gb:wait:${vid}`, 1, "NX", "EX", 600]]);
    if (gate?.[0] !== "OK") return NextResponse.json({ error: "You just signed! Give it ten minutes before signing again." }, { status: 429 });
    const entry: Entry = { id: randomUUID(), name, note, doodle, at: Date.now() };
    await kvPipeline([
      ["HSET", "gb:entries", entry.id, JSON.stringify(entry)],
      ["ZADD", "gb:pending", entry.at, entry.id],
    ]);
    return NextResponse.json({ ok: true, message: "Thank you! Your note will show up once Sneha has read it." });
  } catch {
    return NextResponse.json({ error: "Couldn't save that. Try again in a minute." }, { status: 502 });
  }
}
