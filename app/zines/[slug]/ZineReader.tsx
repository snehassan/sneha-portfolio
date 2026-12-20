"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Zine } from "@/data/zines";

/** Flip through a zine one page at a time: buttons, arrow keys, swipe, or the thumbnail strip. */
export function ZineReader({ zine }: { zine: Zine }) {
  const n = zine.pages.length;
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [showText, setShowText] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (to: number) => {
      const t = Math.max(0, Math.min(n - 1, to));
      if (t === i) return;
      setDir(t > i ? "next" : "prev");
      setI(t);
    },
    [i, n],
  );

  // open at #page-3 if linked that way, and keep the hash in sync
  useEffect(() => {
    const m = window.location.hash.match(/page-(\d+)/);
    if (m) setI(Math.max(0, Math.min(n - 1, Number(m[1]) - 1)));
  }, [n]);
  useEffect(() => {
    history.replaceState(null, "", i === 0 ? window.location.pathname : `#page-${i + 1}`);
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, i]);

  // preload the next page
  useEffect(() => {
    if (i + 1 < n) {
      const img = new Image();
      img.src = zine.pages[i + 1].src;
    }
  }, [i, n, zine.pages]);

  const page = zine.pages[i];

  return (
    <div className="zine-reader">
      <div className="zine-stage">
        <button type="button" className="zine-nav zine-nav--prev" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous page">
          ←
        </button>
        <figure
          className={`zine-page zine-page--${zine.shadow}`}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1);
            touchX.current = null;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={page.src} src={page.src} alt={page.text} className={`zine-page__img zine-page__img--${dir}`} width={1080} height={1350} />
        </figure>
        <button type="button" className="zine-nav zine-nav--next" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next page">
          →
        </button>
      </div>

      <div className="zine-controls">
        <span className="mono" aria-live="polite">
          page {i + 1} of {n}
        </span>
        <button type="button" className="mono zine-link" onClick={() => setShowText((s) => !s)} aria-expanded={showText}>
          {showText ? "hide text" : "read this page as text"}
        </button>
      </div>
      {showText && <p className="zine-text">{page.text}</p>}

      <div className="zine-thumbs" role="tablist" aria-label="Pages">
        {zine.pages.map((p, k) => (
          <button key={p.src} type="button" role="tab" aria-selected={k === i} aria-label={`Page ${k + 1}`} className={"zine-thumb" + (k === i ? " is-on" : "")} onClick={() => go(k)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>

      <p className="mono" style={{ fontSize: 11, color: "var(--muted)", marginTop: 14 }}>
        tip: use ← → keys, or swipe on your phone
      </p>
    </div>
  );
}
