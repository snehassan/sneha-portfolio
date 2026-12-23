"use client";

import { useCallback, useEffect, useState } from "react";
import type { Zine } from "@/data/zines";

/**
 * Decide each panel's width so rows are always full: a wide page takes the
 * whole row only when it starts one, and a page left alone gets the row.
 */
function layout(pages: Zine["pages"]): ("half" | "wide" | "solo")[] {
  const out: ("half" | "wide" | "solo")[] = [];
  let left = true; // is the next panel at the start of a row?
  pages.forEach((p, i) => {
    if (left && p.w / p.h > 1.2) out.push("wide");
    else if (left && i === pages.length - 1) out.push("solo");
    else {
      out.push("half");
      left = !left;
    }
  });
  return out;
}

/**
 * A zine laid out like a comic strip: every page is a panel, read top to
 * bottom, left to right. Wide pages span the whole row. Click a panel to
 * open it large; arrow keys move through pages there, Esc closes.
 */
export function ZineReader({ zine }: { zine: Zine }) {
  const n = zine.pages.length;
  const kinds = layout(zine.pages);
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((o) => (o == null ? o : Math.max(0, Math.min(n - 1, o + d)))), [n]);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, step]);

  return (
    <>
      <div className={`zine-strip zine-strip--${zine.shadow}`}>
        {zine.pages.map((p, i) => {
          return (
            <figure key={p.src} id={`page-${i + 1}`} className={`zine-panel zine-panel--${kinds[i]}`}>
              <button type="button" className="zine-panel__btn" onClick={() => setOpen(i)} aria-label={`Open page ${i + 1} larger`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={p.text} width={p.w} height={p.h} loading={i < 2 ? "eager" : "lazy"} />
              </button>
              <span className="zine-panel__num mono" aria-hidden="true">
                {i + 1}
              </span>
            </figure>
          );
        })}
      </div>
      <p className="mono" style={{ fontSize: 11, color: "var(--muted)", textAlign: "center", marginTop: 18 }}>
        the end · click any panel to see it up close
      </p>

      {open != null && (
        <div className="zine-zoom" role="dialog" aria-modal="true" aria-label={`Page ${open + 1} of ${n}`} onClick={close}>
          <button type="button" className="zine-zoom__close mono" onClick={close} aria-label="Close">
            close ✕
          </button>
          <button
            type="button"
            className="zine-nav zine-zoom__prev"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            disabled={open === 0}
            aria-label="Previous page"
          >
            ←
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={open} src={zine.pages[open].src} alt={zine.pages[open].text} className="zine-zoom__img" onClick={(e) => e.stopPropagation()} />
          <button
            type="button"
            className="zine-nav zine-zoom__next"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            disabled={open === n - 1}
            aria-label="Next page"
          >
            →
          </button>
          <span className="zine-zoom__count mono">
            {open + 1} / {n}
          </span>
        </div>
      )}
    </>
  );
}
