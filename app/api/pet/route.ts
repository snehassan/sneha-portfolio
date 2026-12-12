import { NextResponse } from "next/server";
import { isBot, kvEnabled, kvPipeline, visitorId } from "@/lib/kv";
import { derive, FEED_COOLDOWN_S, freshPet, type PetState } from "@/lib/pet";

/**
 * The shared pet.
 *   GET            -> { enabled, state, ...derived, canFeedIn }
 *   POST {action}  -> "feed" (once per visitor per 10 min) or "pet" (rate limited)
 * Redis: hash "pet" (lastFed, lastPet, feeds, pets, born), HLL "pet:visitors".
 */

async function load(): Promise<PetState> {
  const r = await kvPipeline([["HGETALL", "pet"], ["PFCOUNT", "pet:visitors"]]);
  const flat = (r?.[0] as string[]) || [];
  const h: Record<string, number> = {};
  for (let i = 0; i + 1 < flat.length; i += 2) h[flat[i]] = Number(flat[i + 1]) || 0;
  if (!h.born) {
    const f = freshPet();
    await kvPipeline([["HSET", "pet", "lastFed", f.lastFed, "lastPet", f.lastPet, "feeds", 0, "pets", 0, "born", f.born]]);
    return { ...f, visitors: Number(r?.[1]) || 0 };
  }
  return { lastFed: h.lastFed, lastPet: h.lastPet, feeds: h.feeds, pets: h.pets, born: h.born, visitors: Number(r?.[1]) || 0 };
}

async function cooldown(id: string) {
  const ttl = Number((await kvPipeline([["TTL", `pet:fed:${id}`]]))?.[0]);
  return ttl > 0 ? ttl : 0;
}

export async function GET(req: Request) {
  if (!kvEnabled()) return NextResponse.json({ enabled: false });
  try {
    const state = await load();
    return NextResponse.json({ enabled: true, state, ...derive(state), canFeedIn: await cooldown(visitorId(req)) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ enabled: false });
  }
}

export async function POST(req: Request) {
  if (!kvEnabled()) return NextResponse.json({ enabled: false });
  if (isBot(req)) return NextResponse.json({ error: "no" }, { status: 403 });
  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const id = visitorId(req);
  const now = Date.now();
  try {
    await load(); // makes sure the pet exists
    if (body.action === "feed") {
      const r = await kvPipeline([["SET", `pet:fed:${id}`, 1, "NX", "EX", FEED_COOLDOWN_S]]);
      if (r?.[0] !== "OK") {
        const state = await load();
        return NextResponse.json({ enabled: true, state, ...derive(state), canFeedIn: await cooldown(id), note: "Epoch is still digesting your last batch." });
      }
      await kvPipeline([["HSET", "pet", "lastFed", now], ["HINCRBY", "pet", "feeds", 1], ["PFADD", "pet:visitors", id]]);
    } else if (body.action === "pet") {
      const r = await kvPipeline([["INCR", `pet:pat:${id}`], ["EXPIRE", `pet:pat:${id}`, 60]]);
      if (Number(r?.[0]) <= 30) await kvPipeline([["HSET", "pet", "lastPet", now], ["HINCRBY", "pet", "pets", 1], ["PFADD", "pet:visitors", id]]);
    } else {
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
    }
    const state = await load();
    return NextResponse.json({ enabled: true, state, ...derive(state), canFeedIn: await cooldown(id) });
  } catch {
    return NextResponse.json({ error: "store unavailable" }, { status: 502 });
  }
}
