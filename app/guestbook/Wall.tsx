"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Doodle, DoodlePad, EMPTY_DOODLE } from "@/components/Doodle";

type Entry = { id: string; name: string; note: string; doodle: string; at: number };

const NOTE_COLORS = ["#fdf3c4", "#e5f4ec", "#eaf2fb", "#fbe9f1", "#f1ecfb", "#fdf0e3"];
const tilt = (id: string) => {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return { color: NOTE_COLORS[Math.abs(h) % NOTE_COLORS.length], deg: ((Math.abs(h) % 7) - 3) * 0.7 };
};
const when = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function Wall() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [doodle, setDoodle] = useState(EMPTY_DOODLE);
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/guestbook")
      .then((r) => r.json())
      .then((d) => {
        setEnabled(d.enabled);
        setEntries(d.entries || []);
      })
      .catch(() => setEntries([]));
  }, []);

  const hasDoodle = /[1-5]/.test(doodle);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, note, doodle: hasDoodle ? doodle : "", hp }),
      });
      const d = await res.json();
      if (!res.ok) setMsg({ kind: "err", text: d.error ?? "Something went wrong." });
      else {
        setMsg({ kind: "ok", text: d.message ?? "Thank you!" });
        setNote("");
        setDoodle(EMPTY_DOODLE);
      }
    } catch {
      setMsg({ kind: "err", text: "Couldn't send that. Try again in a minute." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form className="card card--peach gb-form" onSubmit={submit}>
        <div className="gb-form__fields">
          <label className="mono gb-label" htmlFor="gb-name">
            YOUR NAME (OPTIONAL)
          </label>
          <input id="gb-name" className="gb-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="a visitor" />
          <label className="mono gb-label" htmlFor="gb-note">
            SAY HI
          </label>
          <textarea id="gb-note" className="gb-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={240} rows={4} placeholder="Found you from..., loved the post on..., hi from wherever you are!" />
          <span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>
            {note.length}/240
          </span>
          {/* honeypot for bots: hidden from people */}
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}>
            <button type="submit" className="pet-btn pet-btn--primary" disabled={busy || !enabled || (!note.trim() && !hasDoodle)}>
              {busy ? "pinning..." : "pin it to the wall"}
            </button>
            {msg && (
              <span className="mono" style={{ fontSize: 12, color: msg.kind === "ok" ? "#2f6b4f" : "#a8503c" }} role="status">
                {msg.text}
              </span>
            )}
          </div>
        </div>
        <div>
          <span className="mono gb-label">OR DRAW SOMETHING (OPTIONAL)</span>
          <DoodlePad value={doodle} onChange={setDoodle} />
        </div>
      </form>

      {!enabled && (
        <p className="body-copy" style={{ color: "var(--muted)" }}>
          The guestbook opens very soon.
        </p>
      )}

      {entries && entries.length === 0 && enabled && (
        <p className="body-copy" style={{ color: "var(--muted)", marginTop: 32 }}>
          No notes yet. Be the first one on the wall.
        </p>
      )}

      <div className="gb-wall">
        {(entries || []).map((e) => {
          const t = tilt(e.id);
          return (
            <article key={e.id} className="gb-note" style={{ background: t.color, transform: `rotate(${t.deg}deg)` }}>
              {e.doodle && <Doodle data={e.doodle} size={96} label={`doodle by ${e.name}`} />}
              {e.note && <p className="gb-note__text">{e.note}</p>}
              <footer className="mono gb-note__by">
                {e.name} · {when(e.at)}
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
