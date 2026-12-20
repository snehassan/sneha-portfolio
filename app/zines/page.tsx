import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { fmtPostDate } from "@/lib/post";
import { zines } from "@/data/zines";

export const metadata: Metadata = pageMeta({
  title: "Zines | Sneha Hassan",
  description: "Hand-drawn tech zines by Sneha Hassan: how things like encryption actually work, explained with stick figures.",
  path: "/zines",
});

export default function Zines() {
  return (
    <PageShell
      wide
      eyebrow={`${zines.length} zine${zines.length === 1 ? "" : "s"} · drawn by hand`}
      title="Zines"
      lede="Little hand-drawn explainers about how tech actually works. Stick figures, arrows, and the occasional tough math time."
    >
      <div className="zine-grid">
        {zines.map((z) => (
          <Link key={z.slug} href={`/zines/${z.slug}`} className="zine-tile">
            <div className={`zine-stack zine-stack--${z.shadow}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={z.pages[2]?.src ?? z.pages[0].src} alt="" aria-hidden="true" className="zine-stack__back zine-stack__back--2" loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={z.pages[1]?.src ?? z.pages[0].src} alt="" aria-hidden="true" className="zine-stack__back zine-stack__back--1" loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={z.pages[0].src} alt={`Cover of the zine ${z.title}`} className="zine-stack__front" />
            </div>
            <div className="zine-tile__meta mono">
              {fmtPostDate(z.date)} · {z.pages.length} PAGES
            </div>
            <h2 className="proj-title" style={{ margin: "4px 0 6px" }}>
              {z.title}
            </h2>
            <p className="proj-text" style={{ margin: 0 }}>
              {z.summary}
            </p>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
