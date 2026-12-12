"use client";

import { useState } from "react";
import Link from "next/link";
import { STATUS_LABEL, type Book, type BookStatus } from "@/data/books";

const COLORS = ["#cdbaf0", "#b8d8f5", "#f5d3b0", "#b2e8d4", "#f5c3d8", "#d9d6cc", "#f3e6a3", "#c9e4c5"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Each book gets a stable color, height and width from its title, so the shelf looks hand-stacked. */
function spineStyle(b: Book) {
  const h = hash(b.title + b.author);
  return {
    background: COLORS[h % COLORS.length],
    height: 200 + (h % 5) * 14,
    width: Math.min(64, 40 + Math.round(b.title.length / 4)),
  };
}

const ORDER: BookStatus[] = ["reading", "read", "next"];

export function Shelf({ books, posts }: { books: Book[]; posts: Record<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const key = (b: Book) => `${b.title}|${b.author}`;
  const picked = books.find((b) => key(b) === open);

  if (!books.length) {
    return (
      <p className="body-copy" style={{ color: "var(--muted)" }}>
        The shelf is empty for now. Books coming soon.
      </p>
    );
  }

  return (
    <div>
      {ORDER.map((status) => {
        const row = books.filter((b) => b.status === status);
        if (!row.length) return null;
        const pickedHere = picked && picked.status === status;
        return (
          <section key={status} style={{ marginBottom: 44 }}>
            <h2 className="section-label">
              {STATUS_LABEL[status]} <span style={{ color: "var(--muted)" }}>· {row.length}</span>
            </h2>
            <div className="shelf">
              {row.map((b) => {
                const s = spineStyle(b);
                const isOpen = open === key(b);
                return (
                  <button
                    key={key(b)}
                    type="button"
                    className={"spine" + (isOpen ? " spine--open" : "")}
                    style={{ background: s.background, height: s.height, width: s.width }}
                    aria-expanded={isOpen}
                    aria-label={`${b.title} by ${b.author}`}
                    onClick={() => setOpen(isOpen ? null : key(b))}
                  >
                    <span className="spine__title">{b.title}</span>
                    <span className="spine__author">{b.author.split(" ").slice(-1)[0]}</span>
                  </button>
                );
              })}
            </div>
            {pickedHere && picked && (
              <div className="card book-card" style={{ boxShadow: `6px 6px 0 ${spineStyle(picked).background}` }}>
                <div className="proj-meta">
                  <span>{STATUS_LABEL[picked.status]}</span>
                  {picked.finished && <span>finished {fmtMonth(picked.finished)}</span>}
                </div>
                <h3 className="proj-title">{picked.title}</h3>
                <p className="book-card__author">by {picked.author}</p>
                {picked.rating > 0 && (
                  <p className="book-card__stars" aria-label={`${picked.rating} out of 5`}>
                    {"★".repeat(picked.rating)}
                    <span style={{ color: "var(--muted-2)" }}>{"★".repeat(5 - picked.rating)}</span>
                  </p>
                )}
                {picked.take && <p className="proj-text" style={{ margin: "8px 0 0" }}>{picked.take}</p>}
                {picked.post && posts[picked.post] && (
                  <p style={{ margin: "14px 0 0" }}>
                    <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                      TURNED INTO →{" "}
                    </span>
                    <Link href={`/blog/${picked.post}`}>
                      <em>{posts[picked.post]}</em>
                    </Link>
                  </p>
                )}
                <button type="button" className="book-card__close mono" onClick={() => setOpen(null)}>
                  put it back
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function fmtMonth(ym: string) {
  const d = new Date(ym + "-15T12:00:00Z");
  return isNaN(d.getTime()) ? ym : d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}
