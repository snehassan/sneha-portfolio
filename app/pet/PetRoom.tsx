"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { derive, freshPet, MOOD_LINE, FEED_COOLDOWN_S, type Mood, type PetState } from "@/lib/pet";

/* ---------- the sprite: 16x16 pixels, drawn as SVG rects ---------- */
const BODY = [
  "................",
  "......oooo......",
  "....oobbbboo....",
  "...obbbbbbbbo...",
  "..obbbbbbbbbbo..",
  "..obbbbbbbbbbo..",
  ".obbbbbbbbbbbbo.",
  ".obbbbbbbbbbbbo.",
  ".obbbbbbbbbbbbo.",
  ".obbbbbbbbbbbbo.",
  ".obbbbbbbbbbbbo.",
  "..obbbbbbbbbbo..",
  "..obbbbbbbbbbo..",
  "...oobbbbbboo...",
  "....oo....oo....",
  "................",
];
type Px = [number, number, string]; // row, col, color
const INK = "#1c1c1a";
const TEAR = "#6fa8dc";

const EYES: Record<string, Px[]> = {
  open: [[6, 5, INK], [7, 5, INK], [6, 10, INK], [7, 10, INK]],
  happy: [[7, 4, INK], [6, 5, INK], [7, 6, INK], [7, 9, INK], [6, 10, INK], [7, 11, INK]],
  closed: [[7, 4, INK], [7, 5, INK], [7, 6, INK], [7, 9, INK], [7, 10, INK], [7, 11, INK]],
  wide: [[6, 4, INK], [6, 5, INK], [7, 4, INK], [7, 5, INK], [6, 10, INK], [6, 11, INK], [7, 10, INK], [7, 11, INK]],
};
const MOUTH: Record<string, Px[]> = {
  smile: [[9, 6, INK], [10, 7, INK], [10, 8, INK], [9, 9, INK]],
  flat: [[10, 7, INK], [10, 8, INK]],
  open: [[9, 7, INK], [9, 8, INK], [10, 7, INK], [10, 8, INK]],
  sad: [[10, 6, INK], [9, 7, INK], [9, 8, INK], [10, 9, INK]],
};
const FACE: Record<Mood, { eyes: string; mouth: string; extra?: Px[] }> = {
  asleep: { eyes: "closed", mouth: "flat" },
  starving: { eyes: "wide", mouth: "open", extra: [[11, 8, TEAR]] },
  hungry: { eyes: "open", mouth: "open" },
  lonely: { eyes: "open", mouth: "sad", extra: [[8, 11, TEAR], [9, 11, TEAR]] },
  happy: { eyes: "open", mouth: "smile" },
  ecstatic: { eyes: "happy", mouth: "smile" },
};
const STAGE_TOP: Record<string, Px[]> = {
  baby: [],
  kid: [[0, 8, "#5aa469"], [0, 9, "#5aa469"]],
  grown: [[0, 7, "#f5c3d8"], [0, 8, "#5aa469"], [0, 9, "#f5c3d8"]],
};

function Sprite({ mood, stage, squish }: { mood: Mood; stage: string; squish: boolean }) {
  const f = FACE[mood];
  const px: Px[] = [];
  BODY.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === "o") px.push([r, c, INK]);
      if (ch === "b") px.push([r, c, mood === "starving" ? "#cfe8df" : "#b2e8d4"]);
    }),
  );
  if (mood !== "asleep" && mood !== "lonely") px.push([8, 3, "#f5c3d8"], [8, 12, "#f5c3d8"]);
  px.push(...EYES[f.eyes], ...MOUTH[f.mouth], ...(f.extra || []), ...STAGE_TOP[stage]);
  const scale = stage === "baby" ? 0.82 : stage === "kid" ? 0.92 : 1;
  return (
    <svg
      viewBox="0 0 16 16"
      className={"pet-sprite pet-sprite--" + mood + (squish ? " pet-sprite--squish" : "")}
      style={{ width: 220 * scale, height: 220 * scale }}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Epoch, looking ${mood}`}
    >
      {px.map(([r, c, color], i) => (
        <rect key={i} x={c} y={r} width={1} height={1} fill={color} />
      ))}
    </svg>
  );
}

/* ---------- the room ---------- */
type Server = { enabled: boolean; state?: PetState; canFeedIn?: number; note?: string };
const LOCAL_KEY = "sh-pet-local";

export function PetRoom() {
  const [state, setState] = useState<PetState | null>(null);
  const [shared, setShared] = useState(true);
  const [feedIn, setFeedIn] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; text: string; x: number }[]>([]);
  const [squish, setSquish] = useState(false);
  const [, tick] = useState(0);
  const burstId = useRef(0);

  const apply = (d: Server) => {
    if (!d.enabled || !d.state) return false;
    setState(d.state);
    setFeedIn(d.canFeedIn || 0);
    setNote(d.note || "");
    return true;
  };

  // load: the shared pet if the database is connected, otherwise a pet that lives in this browser
  useEffect(() => {
    fetch("/api/pet")
      .then((r) => r.json())
      .then((d: Server) => {
        if (apply(d)) return;
        setShared(false);
        let s: PetState | null = null;
        try {
          s = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
        } catch {}
        setState(s || freshPet());
      })
      .catch(() => {
        setShared(false);
        setState(freshPet());
      });
  }, []);

  // keep the bars and the cooldown moving
  useEffect(() => {
    const t = setInterval(() => {
      tick((n) => n + 1);
      setFeedIn((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const burst = (text: string) => {
    const id = ++burstId.current;
    setBursts((b) => [...b, { id, text, x: 30 + Math.random() * 40 }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1200);
    setSquish(true);
    setTimeout(() => setSquish(false), 220);
  };

  const act = useCallback(
    async (action: "feed" | "pet") => {
      if (!state) return;
      burst(action === "feed" ? ["📊", "☕", "🍪", "🧮"][Math.floor(Math.random() * 4)] : "♥");
      if (!shared) {
        const now = Date.now();
        const next = action === "feed" ? { ...state, lastFed: now, feeds: state.feeds + 1 } : { ...state, lastPet: now, pets: state.pets + 1 };
        setState(next);
        if (action === "feed") setFeedIn(FEED_COOLDOWN_S);
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
        } catch {}
        return;
      }
      setBusy(true);
      try {
        const d: Server = await fetch("/api/pet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }).then((r) => r.json());
        apply(d);
      } catch {
        setNote("Couldn't reach Epoch. Try again in a sec.");
      } finally {
        setBusy(false);
      }
    },
    [state, shared],
  );

  if (!state) return <p className="mono" style={{ color: "var(--muted)" }}>waking Epoch up...</p>;

  const d = derive(state);
  const mm = Math.floor(feedIn / 60);
  const ss = String(feedIn % 60).padStart(2, "0");

  return (
    <div className="pet-room">
      <div className="pet-stage card card--mint">
        <div className="pet-stage__sky" aria-hidden="true">
          {d.mood === "asleep" && <span className="pet-zzz">z z z</span>}
        </div>
        <div className="pet-stage__pet" onClick={() => act("pet")} title="pat Epoch">
          <Sprite mood={d.mood} stage={d.stage} squish={squish} />
          {bursts.map((b) => (
            <span key={b.id} className="pet-burst" style={{ left: `${b.x}%` }} aria-hidden="true">
              {b.text}
            </span>
          ))}
        </div>
        <div className="pet-stage__floor" aria-hidden="true" />
      </div>

      <div className="pet-panel">
        <p className="pet-mood" aria-live="polite">
          {MOOD_LINE[d.mood]}
        </p>
        <Bar label="FULLNESS" value={100 - d.hunger} color="#f5d3b0" />
        <Bar label="HAPPINESS" value={d.happiness} color="#f5c3d8" />

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "18px 0 6px" }}>
          <button type="button" className="pet-btn pet-btn--primary" onClick={() => act("feed")} disabled={busy || feedIn > 0}>
            {feedIn > 0 ? `digesting · ${mm}:${ss}` : "feed it data"}
          </button>
          <button type="button" className="pet-btn" onClick={() => act("pet")} disabled={busy}>
            pat
          </button>
        </div>
        {note && <p className="mono" style={{ fontSize: 12, color: "var(--muted)", margin: "6px 0 0" }}>{note}</p>}

        <dl className="pet-stats">
          <div>
            <dt>stage</dt>
            <dd>{d.stage}</dd>
          </div>
          <div>
            <dt>age</dt>
            <dd>
              {d.ageDays} day{d.ageDays === 1 ? "" : "s"}
            </dd>
          </div>
          <div>
            <dt>batches eaten</dt>
            <dd>{state.feeds.toLocaleString()}</dd>
          </div>
          <div>
            <dt>pats</dt>
            <dd>{state.pets.toLocaleString()}</dd>
          </div>
          {shared && (
            <div>
              <dt>caretakers</dt>
              <dd>{state.visitors.toLocaleString()}</dd>
            </div>
          )}
        </dl>
        <p className="mono" style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.6, marginTop: 14 }}>
          {shared
            ? "Epoch is shared: everyone who visits feeds the same pet. It grows a sprout after 25 batches and a flower after 150."
            : "Epoch lives in your browser for now. It grows a sprout after 25 batches and a flower after 150."}
        </p>
      </div>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="pet-bar">
      <span className="mono">{label}</span>
      <div className="pet-bar__track" role="progressbar" aria-label={label.toLowerCase()} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="pet-bar__fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="mono pet-bar__num">{value}</span>
    </div>
  );
}
