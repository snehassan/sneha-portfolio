"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { STATUS_LABEL, type Book, type BookStatus } from "@/data/books";

const blank = (): Book => ({ title: "", author: "", status: "reading", rating: 0, take: "", finished: "", post: "" });

const field: CSSProperties = {
  width: "100%",
  padding: "9px 11px",
  border: "2px solid var(--ink)",
  background: "#fff",
  fontFamily: "var(--font-newsreader), serif",
  fontSize: 16,
  color: "var(--ink)",
  borderRadius: 0,
};
const label: CSSProperties = { fontFamily: "var(--font-mono), monospace", fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 5, letterSpacing: "0.05em" };
const button: CSSProperties = {
  fontFamily: "var(--font-mono), monospace",
  fontSize: 13,
  padding: "8px 16px",
  border: "2px solid var(--ink)",
  background: "#fff",
  color: "var(--ink)",
  cursor: "pointer",
  borderRadius: 0,
};

export function BooksAdmin({ initial, posts }: { initial: Book[]; posts: { slug: string; title: string }[] }) {
  const [books, setBooks] = useState<Book[]>(initial);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof Book>(i: number, k: K, v: Book[K]) => setBooks((prev) => prev.map((b, idx) => (idx === i ? { ...b, [k]: v } : b)));
  const remove = (i: number) => setBooks((prev) => prev.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) =>
    setBooks((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/books", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, books }) });
      const data = await res.json();
      setStatus(res.ok ? { kind: "ok", msg: data.message } : { kind: "err", msg: data.error ?? "Something went wrong." });
    } catch (e) {
      setStatus({ kind: "err", msg: e instanceof Error ? e.message : "Network error." });
    } finally {
      setSaving(false);
    }
  };

  const incomplete = books.some((b) => !b.title.trim());
  const badDate = books.some((b) => b.finished && !/^\d{4}-\d{2}$/.test(b.finished));
  const blocked = saving || !password || incomplete || badDate;

  return (
    <div>
      <div className="card card--mint" style={{ padding: "20px 24px", marginBottom: 28 }}>
        <label style={label} htmlFor="pw">
          PASSWORD
        </label>
        <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="your ADMIN_PASSWORD" style={{ ...field, marginBottom: 14 }} />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" onClick={save} disabled={blocked} style={{ ...button, background: blocked ? "#efede6" : "var(--ink)", color: blocked ? "var(--muted)" : "#fff", cursor: blocked ? "not-allowed" : "pointer" }}>
            {saving ? "SAVING..." : "SAVE TO GITHUB"}
          </button>
          <button type="button" onClick={() => setBooks((p) => [blank(), ...p])} style={button}>
            + ADD BOOK
          </button>
          {(incomplete || badDate) && (
            <span className="mono" style={{ fontSize: 12, color: "#a8503c" }}>
              {incomplete ? "every book needs a title" : "finished dates look like 2026-11"}
            </span>
          )}
        </div>
        {status && (
          <p className="mono" style={{ fontSize: 13, margin: "14px 0 0", padding: "10px 12px", border: `2px solid ${status.kind === "ok" ? "#2f6b4f" : "#a8503c"}`, color: status.kind === "ok" ? "#2f6b4f" : "#a8503c", background: status.kind === "ok" ? "#e8f5ee" : "#fbeae6" }}>
            {status.msg}
          </p>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {books.map((b, i) => (
          <div key={i} className="card" style={{ padding: "18px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, alignItems: "center" }}>
              <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                #{i + 1}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} style={{ ...button, padding: "4px 10px", opacity: i === 0 ? 0.4 : 1 }}>
                  ↑
                </button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === books.length - 1} style={{ ...button, padding: "4px 10px", opacity: i === books.length - 1 ? 0.4 : 1 }}>
                  ↓
                </button>
                <button type="button" onClick={() => remove(i)} style={{ ...button, padding: "4px 10px", color: "#a8503c" }}>
                  DELETE
                </button>
              </div>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1.3fr", gap: 10 }}>
                <div>
                  <label style={label}>TITLE</label>
                  <input value={b.title} onChange={(e) => update(i, "title", e.target.value)} style={field} />
                </div>
                <div>
                  <label style={label}>AUTHOR</label>
                  <input value={b.author} onChange={(e) => update(i, "author", e.target.value)} style={field} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
                <div>
                  <label style={label}>SHELF</label>
                  <select value={b.status} onChange={(e) => update(i, "status", e.target.value as BookStatus)} style={field}>
                    {(Object.keys(STATUS_LABEL) as BookStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={label}>RATING</label>
                  <select value={b.rating} onChange={(e) => update(i, "rating", Number(e.target.value))} style={field}>
                    <option value={0}>no rating</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={label}>FINISHED (YYYY-MM)</label>
                  <input value={b.finished} onChange={(e) => update(i, "finished", e.target.value.trim())} placeholder="2026-11" style={field} />
                </div>
              </div>
              <div>
                <label style={label}>ONE-LINE TAKE</label>
                <input value={b.take} onChange={(e) => update(i, "take", e.target.value)} placeholder="what stuck with you" style={field} />
              </div>
              <div>
                <label style={label}>TURNED INTO A BLOG POST? (OPTIONAL)</label>
                <select value={b.post} onChange={(e) => update(i, "post", e.target.value)} style={field}>
                  <option value="">no post</option>
                  {posts.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
