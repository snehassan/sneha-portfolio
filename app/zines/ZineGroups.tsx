"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export type ZineTile = { slug: string; title: string; summary: string; shadow: string; pageCount: number; covers: string[] };
export type ZineGroup = { id: string; name: string; zines: ZineTile[] };

/** Zines in labelled sections. The tag buttons show one section; /zines#<id> links straight to it. */
export function ZineGroups({ groups }: { groups: ZineGroup[] }) {
  const [active, setActive] = useState("all");

  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      setActive(groups.some((g) => g.id === id) ? id : "all");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [groups]);

  const pick = (id: string) => {
    setActive(id);
    history.replaceState(null, "", id === "all" ? window.location.pathname : `#${id}`);
  };

  const total = groups.reduce((n, g) => n + g.zines.length, 0);
  const tabs = [{ id: "all", name: "All", count: total }, ...groups.map((g) => ({ id: g.id, name: g.name, count: g.zines.length }))];

  return (
    <>
      <div className="zine-tags" role="group" aria-label="Filter zines by topic">
        {tabs.map((t) => (
          <button key={t.id} type="button" className={"zine-tag mono" + (active === t.id ? " is-on" : "")} aria-pressed={active === t.id} onClick={() => pick(t.id)}>
            {t.name} <span>{t.count}</span>
          </button>
        ))}
      </div>
      {groups
        .filter((g) => active === "all" || g.id === active)
        .map((g) => (
          <section key={g.id} className="zine-group" aria-labelledby={`group-${g.id}`}>
            <h2 className="section-label" id={`group-${g.id}`}>
              {g.name}
            </h2>
            <div className="zine-grid">
              {g.zines.map((z) => (
                <Link key={z.slug} href={`/zines/${z.slug}`} className="zine-tile">
                  <div className={`zine-stack zine-stack--${z.shadow}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={z.covers[2] ?? z.covers[0]} alt="" aria-hidden="true" className="zine-stack__back zine-stack__back--2" loading="lazy" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={z.covers[1] ?? z.covers[0]} alt="" aria-hidden="true" className="zine-stack__back zine-stack__back--1" loading="lazy" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={z.covers[0]} alt={`Cover of the zine ${z.title}`} className="zine-stack__front" />
                  </div>
                  <div className="zine-tile__meta mono">{z.pageCount} PAGES</div>
                  <h3 className="proj-title" style={{ margin: "4px 0 6px" }}>
                    {z.title}
                  </h3>
                  <p className="proj-text" style={{ margin: 0 }}>
                    {z.summary}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ))}
    </>
  );
}
