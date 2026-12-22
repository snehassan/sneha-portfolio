"use client";

import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { KINDS, SHADOWS, type ArchiveItem, type Project } from "@/data/projects";
import { slugify } from "@/lib/post";
import { shrink } from "@/lib/shrink-image";

const blank = (): Project => ({
  slug: "",
  title: "",
  kind: "Side project",
  org: "",
  result: "",
  body: "",
  tags: [],
  link: "",
  img: "",
  alt: "",
  shadow: "mint",
  featured: false,
  home: false,
  homeLine: "",
  keywords: [],
});

const SHADOW_HEX: Record<string, string> = { lavender: "#cdbaf0", blue: "#b8d8f5", peach: "#f5d3b0", mint: "#b2e8d4", pink: "#f5c3d8", gray: "#d9d6cc" };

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
const hint: CSSProperties = { fontFamily: "var(--font-mono), monospace", fontSize: 10, color: "var(--muted-2)", marginTop: 3, display: "block" };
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
const small: CSSProperties = { ...button, padding: "4px 10px", fontSize: 12 };

const toList = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

export function ProjectsAdmin({ initial, initialArchive }: { initial: Project[]; initialArchive: ArchiveItem[] }) {
  const [items, setItems] = useState<Project[]>(initial);
  const [archive, setArchive] = useState<ArchiveItem[]>(initialArchive);
  // comma-separated text boxes, kept as typed so commas don't vanish mid-word
  const [tagText, setTagText] = useState<string[]>(initial.map((p) => p.tags.join(", ")));
  const [kwText, setKwText] = useState<string[]>(initial.map((p) => p.keywords.join(", ")));
  const [slugTouched, setSlugTouched] = useState<boolean[]>(initial.map(() => true));
  const [open, setOpen] = useState<number | null>(null);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadFor = useRef<number>(-1);

  const set = <K extends keyof Project>(i: number, k: K, v: Project[K]) => setItems((prev) => prev.map((p, idx) => (idx === i ? { ...p, [k]: v } : p)));

  const swap = <T,>(arr: T[], i: number, j: number) => {
    const next = [...arr];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    setItems((p) => swap(p, i, j));
    setTagText((p) => swap(p, i, j));
    setKwText((p) => swap(p, i, j));
    setSlugTouched((p) => swap(p, i, j));
    setOpen((o) => (o === i ? j : o === j ? i : o));
  };
  const remove = (i: number) => {
    if (!window.confirm(`Delete "${items[i].title || "this project"}"?`)) return;
    const drop = <T,>(arr: T[]) => arr.filter((_, idx) => idx !== i);
    setItems(drop);
    setTagText(drop);
    setKwText(drop);
    setSlugTouched(drop);
    setOpen(null);
  };
  const add = () => {
    setItems((p) => [blank(), ...p]);
    setTagText((p) => ["", ...p]);
    setKwText((p) => ["", ...p]);
    setSlugTouched((p) => [false, ...p]);
    setOpen(0);
  };

  const upload = async (file: File, i: number) => {
    if (!password) {
      setStatus({ kind: "err", msg: "Type your password at the top first, then add the image again." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const { data, type, kb } = await shrink(file);
      const res = await fetch("/api/blog/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, name: file.name, type, data, slug: items[i].slug, folder: "projects" }),
      });
      const out = await res.json().catch(() => ({ error: "Upload failed." }));
      if (!res.ok) {
        setStatus({ kind: "err", msg: out.error ?? "Upload failed." });
        return;
      }
      set(i, "img", out.url);
      if (!items[i].alt) set(i, "alt", items[i].title);
      setStatus({ kind: "ok", msg: `Image uploaded (${kb} KB). Remember to save.` });
    } catch (e) {
      setStatus({ kind: "err", msg: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const out = items.map((p, i) => ({ ...p, tags: toList(tagText[i] || ""), keywords: toList(kwText[i] || "").map((k) => k.toLowerCase()) }));
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, projects: out, archive }) });
      const d = await res.json();
      setStatus(res.ok ? { kind: "ok", msg: d.message } : { kind: "err", msg: d.error ?? "Something went wrong." });
    } catch (e) {
      setStatus({ kind: "err", msg: e instanceof Error ? e.message : "Network error." });
    } finally {
      setBusy(false);
    }
  };

  const slugs = items.map((p) => p.slug);
  const problems = [
    items.some((p) => !p.title.trim()) && "every project needs a title",
    items.some((p) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) && "every project needs a slug (lowercase, dashes)",
    new Set(slugs).size !== slugs.length && "two projects share a slug",
    archive.some((a) => !a.title.trim()) && "archive items need a title",
  ].filter(Boolean) as string[];
  const blocked = busy || !password || problems.length > 0;

  return (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && uploadFor.current >= 0) upload(f, uploadFor.current);
          e.target.value = "";
        }}
      />

      <div className="card card--mint" style={{ padding: "20px 24px", marginBottom: 28, position: "sticky", top: 10, zIndex: 5 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="your ADMIN_PASSWORD" aria-label="Password" style={{ ...field, width: 260 }} />
          <button type="button" onClick={save} disabled={blocked} style={{ ...button, background: blocked ? "#efede6" : "var(--ink)", color: blocked ? "var(--muted)" : "#fff", cursor: blocked ? "not-allowed" : "pointer" }}>
            {busy ? "WORKING..." : "SAVE TO GITHUB"}
          </button>
          <button type="button" onClick={add} style={button}>
            + ADD PROJECT
          </button>
        </div>
        {problems.length > 0 && (
          <p className="mono" style={{ fontSize: 12, color: "#a8503c", margin: "10px 0 0" }}>
            {problems.join(" · ")}
          </p>
        )}
        {status && (
          <p className="mono" style={{ fontSize: 13, margin: "10px 0 0", color: status.kind === "ok" ? "#2f6b4f" : "#a8503c" }}>
            {status.msg}
          </p>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((p, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className="card" style={{ boxShadow: `5px 5px 0 ${SHADOW_HEX[p.shadow]}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px" }}>
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} style={{ flex: 1, textAlign: "left", background: "none", border: "none", cursor: "pointer", padding: 0, color: "var(--ink)" }} aria-expanded={isOpen}>
                  <span className="mono" style={{ fontSize: 11, color: "var(--muted)", marginRight: 10 }}>
                    #{i + 1}
                  </span>
                  <strong style={{ fontSize: 18 }}>{p.title || "Untitled project"}</strong>
                  <span className="mono" style={{ fontSize: 11, color: "var(--muted)", marginLeft: 10 }}>
                    {[p.featured && "FEATURED", p.home && "ON HOMEPAGE"].filter(Boolean).join(" · ")}
                  </span>
                </button>
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} style={{ ...small, opacity: i === 0 ? 0.4 : 1 }}>
                  ↑
                </button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1} style={{ ...small, opacity: i === items.length - 1 ? 0.4 : 1 }}>
                  ↓
                </button>
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} style={small}>
                  {isOpen ? "CLOSE" : "EDIT"}
                </button>
              </div>

              {isOpen && (
                <div style={{ display: "grid", gap: 12, padding: "4px 18px 20px", borderTop: "1px solid #e8e5dc" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10, marginTop: 12 }}>
                    <div>
                      <label style={label}>TITLE</label>
                      <input
                        value={p.title}
                        onChange={(e) => {
                          const t = e.target.value;
                          set(i, "title", t);
                          if (!slugTouched[i]) set(i, "slug", slugify(t));
                        }}
                        style={{ ...field, fontWeight: 600 }}
                      />
                    </div>
                    <div>
                      <label style={label}>SLUG</label>
                      <input
                        value={p.slug}
                        onChange={(e) => {
                          setSlugTouched((s) => s.map((v, idx) => (idx === i ? true : v)));
                          set(i, "slug", e.target.value.toLowerCase().replace(/\s+/g, "-"));
                        }}
                        style={{ ...field, fontFamily: "var(--font-mono), monospace", fontSize: 13 }}
                      />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                    <div>
                      <label style={label}>KIND</label>
                      <select value={p.kind} onChange={(e) => set(i, "kind", e.target.value as Project["kind"])} style={field}>
                        {KINDS.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={label}>WHERE / WHO FOR</label>
                      <input value={p.org} onChange={(e) => set(i, "org", e.target.value)} placeholder="CMU, Sheetz, personal..." style={field} />
                    </div>
                    <div>
                      <label style={label}>CARD COLOR</label>
                      <select value={p.shadow} onChange={(e) => set(i, "shadow", e.target.value as Project["shadow"])} style={{ ...field, borderLeft: `14px solid ${SHADOW_HEX[p.shadow]}` }}>
                        {SHADOWS.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={label}>HEADLINE RESULT (BOLD LINE)</label>
                    <input value={p.result} onChange={(e) => set(i, "result", e.target.value)} placeholder="94% accuracy · stockout response 60% faster" style={field} />
                  </div>
                  <div>
                    <label style={label}>DESCRIPTION</label>
                    <textarea value={p.body} onChange={(e) => set(i, "body", e.target.value)} rows={4} style={{ ...field, resize: "vertical" }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div>
                      <label style={label}>TAGS</label>
                      <input value={tagText[i] || ""} onChange={(e) => setTagText((t) => t.map((v, idx) => (idx === i ? e.target.value : v)))} placeholder="Python, React, LLMs" style={field} />
                      <span style={hint}>comma separated</span>
                    </div>
                    <div>
                      <label style={label}>REPO OR WRITE-UP LINK (OPTIONAL)</label>
                      <input value={p.link} onChange={(e) => set(i, "link", e.target.value.trim())} placeholder="https://github.com/..." style={field} />
                    </div>
                    <div>
                      <label style={label}>LIVE DEMO LINK (OPTIONAL)</label>
                      <input value={p.demo || ""} onChange={(e) => set(i, "demo", e.target.value.trim())} placeholder="https://my-app.vercel.app" style={field} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: 14, alignItems: "start" }}>
                    {p.img ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={p.img} alt="" style={{ width: 140, height: 96, objectFit: "cover", border: "2px solid var(--ink)" }} />
                    ) : (
                      <div className="card-img placeholder" style={{ width: 140, height: 96, fontSize: 10 }}>
                        no image
                      </div>
                    )}
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          style={small}
                          disabled={busy}
                          onClick={() => {
                            uploadFor.current = i;
                            fileRef.current?.click();
                          }}
                        >
                          {p.img ? "REPLACE IMAGE" : "+ UPLOAD IMAGE"}
                        </button>
                        {p.img && (
                          <button type="button" style={small} onClick={() => set(i, "img", "")}>
                            REMOVE IMAGE
                          </button>
                        )}
                      </div>
                      <input value={p.alt} onChange={(e) => set(i, "alt", e.target.value)} placeholder="describe the image (for screen readers)" style={field} />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 22, flexWrap: "wrap", fontSize: 16 }}>
                    <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                      <input type="checkbox" checked={p.featured} onChange={(e) => set(i, "featured", e.target.checked)} />
                      Featured (big card at the top)
                    </label>
                    <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                      <input type="checkbox" checked={p.home} onChange={(e) => set(i, "home", e.target.checked)} />
                      Show on homepage
                    </label>
                  </div>
                  {p.home && (
                    <div>
                      <label style={label}>HOMEPAGE LINE</label>
                      <input value={p.homeLine} onChange={(e) => set(i, "homeLine", e.target.value)} placeholder="a few words, shown after the name on the homepage" style={field} />
                    </div>
                  )}
                  <div>
                    <label style={label}>EASTER-EGG KEYWORDS (OPTIONAL)</label>
                    <input value={kwText[i] || ""} onChange={(e) => setKwText((t) => t.map((v, idx) => (idx === i ? e.target.value : v)))} placeholder="vending, retail, stock" style={field} />
                    <span style={hint}>words the overfitting lab uses to match visitor questions to this project</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button type="button" onClick={() => remove(i)} style={{ ...small, color: "#a8503c" }}>
                      DELETE PROJECT
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="section-label" style={{ marginTop: 44 }}>
        Archive (smaller builds, listed on one card)
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {archive.map((a, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: 8 }}>
            <input value={a.title} onChange={(e) => setArchive((p) => p.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))} placeholder="title" style={field} />
            <input value={a.note} onChange={(e) => setArchive((p) => p.map((x, idx) => (idx === i ? { ...x, note: e.target.value } : x)))} placeholder="one line about it" style={field} />
            <button type="button" onClick={() => setArchive((p) => p.filter((_, idx) => idx !== i))} style={{ ...small, color: "#a8503c" }}>
              DELETE
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setArchive((p) => [...p, { title: "", note: "" }])} style={{ ...small, alignSelf: "flex-start" }}>
          + ADD TO ARCHIVE
        </button>
      </div>
    </div>
  );
}
