import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PageShell } from "@/components/PageShell";
import { projects, archive, type Project } from "@/data/projects";

export const metadata: Metadata = pageMeta({
  title: "Projects | Sneha Hassan",
  description:
    "Projects by Sneha Hassan: LLM ensembles for biology at CMU, production ML pothole detection at Ather Energy, an AI tutor that won't give answers, RecoVR VR physiotherapy and more.",
  path: "/projects",
});

function Card({ p, big }: { p: Project; big?: boolean }) {
  return (
    <article className={`card card--${p.shadow}${big ? " proj-card--featured" : ""}`} style={big ? { gridColumn: "1/-1" } : undefined}>
      <div className={`proj-media proj-media--${p.shadow}`}>
        {p.img ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img className="proj-img" src={p.img} alt={p.alt} loading="lazy" />
        ) : (
          <div className="proj-img placeholder" aria-hidden="true">
            {p.title}
          </div>
        )}
      </div>
      <div className="proj-body">
        <div className="proj-meta">
          <span>{p.kind}</span>
          <span>{p.org}</span>
        </div>
        <h2 className="proj-title" style={big ? { fontSize: 28 } : undefined}>
          {p.title}
        </h2>
        <p className="proj-result">{p.result}</p>
        <p className="proj-text">{p.body}</p>
        <div className="proj-foot">
          {p.tags.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
          {p.demo && (
            <a href={p.demo} target="_blank" rel="noreferrer" aria-label={`Try ${p.title}`}>
              try it →
            </a>
          )}
          {p.link && (
            <a href={p.link} target="_blank" rel="noreferrer">
              {/github\.com/.test(p.link) ? "repo →" : "see it →"}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const featured = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);
  return (
    <PageShell
      wide
      eyebrow={`${projects.length} projects · research, production ML, things that beep`}
      title="Projects"
      lede="Research, production ML, and a few things that beep. Favorites first, then the archive."
    >
      <div className="proj-grid">
        {featured.map((p) => (
          <Card key={p.slug} p={p} big />
        ))}
        {rest.map((p) => (
          <Card key={p.slug} p={p} />
        ))}
        <article className="card card--gray" style={{ padding: "22px 26px 24px" }}>
          <div className="proj-meta">
            <span>Archive</span>
            <span>{archive.length} more</span>
          </div>
          <h2 className="proj-title">Smaller builds</h2>
          <ul style={{ fontSize: 17, lineHeight: 1.9, color: "#3a3a35", margin: "12px 0 0", paddingLeft: 20 }}>
            {archive.map((a) => (
              <li key={a.title}>
                <strong>{a.title}</strong>: {a.note}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </PageShell>
  );
}
