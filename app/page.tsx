import Link from "next/link";
import { NameHeading } from "@/components/NameHeading";
import { SiteNav } from "@/components/SiteNav";
import type { Metadata } from "next";
import { pageMeta, jsonLd, personJsonLd, DEFAULT_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { SiteFooter } from "@/components/SiteFooter";
import { TrainWord } from "@/components/TrainWord";
import { CurrentProjects } from "@/components/CurrentProjects";
import { current } from "@/data/current";
import { MEDIUM_URL } from "@/lib/medium";
import { getAllPosts } from "@/lib/blog";
import { primaryResume } from "@/data/resumes";

const work = [
  {
    name: "BioSemantic Bridge",
    blurb: "benchmarking bio-domain LLMs with a multi-agent ensemble decoder",
    img: "/images/biosemantic.svg",
  },
  {
    name: "Socratic LLM Tutor",
    blurb: "pedagogical AI that guides with tiered hints",
    img: "/images/socratic.svg",
  },
  {
    name: "Pothole Detection",
    blurb: "accelerometer ML deployed across Ather's rider base",
    img: "/images/pothole.svg",
  },
  {
    name: "RecoVR",
    blurb: "VR assistive therapy, incubated at CMU",
    img: "/images/recovr.jpg",
  },
];

export const metadata: Metadata = pageMeta({
  title: "Sneha Hassan | Software & AI/ML Engineer",
  description: DEFAULT_DESCRIPTION,
  path: "/",
  type: "profile",
});

export default function Home() {
  // The three newest blog posts (everything from Medium now lives on the blog).
  const writing = getAllPosts()
    .slice(0, 3)
    .map((p) => ({ title: p.title, href: `/blog/${p.slug}` }));

  return (
    <main
      style={{
        maxWidth: 660,
        margin: "0 auto",
        padding: "28px 24px 48px",
        fontFamily: "var(--font-newsreader), serif",
        color: "var(--ink)",
        fontSize: 19,
        lineHeight: 1.65,
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@graph": [
              personJsonLd,
              { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "Sneha Hassan", publisher: { "@id": `${SITE_URL}/#person` } },
              { "@type": "ProfilePage", url: SITE_URL, mainEntity: { "@id": `${SITE_URL}/#person` } },
            ],
          }),
        }}
      />
      <SiteNav className="site-nav--home" />

      <NameHeading />

      <p style={{ margin: "0 0 20px", textWrap: "pretty" }}>
        I&apos;m a software and AI/ML engineer. I build systems that <TrainWord />: most
        recently benchmarking large language models on biological reasoning at
        Carnegie Mellon&apos;s xulab, and before that shipping production ML on
        electric scooters at Ather Energy, where a pothole-detection model I
        built reached 92% accuracy on real roads.
      </p>
      <p style={{ margin: "0 0 20px", textWrap: "pretty" }}>
        I like problems with weird shapes:{" "}
        <Link href="/projects">an AI tutor that refuses to give answers</Link>, a
        VR rehab platform, the world&apos;s smallest bipedal robot. Equal parts
        tech nerd and people person; I turn chaotic ideas into shipped products,
        preferably before lunch.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, margin: "40px 0 14px" }}>
        Work
      </h2>
      <p style={{ margin: "0 0 18px" }}>
        Selected projects, from LLM research to production ML.{" "}
        <Link href="/projects">See all projects</Link> or{" "}
        <Link href="/experience">my experience</Link>.
      </p>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 14,
          margin: "0 0 20px",
        }}
      >
        {work.map((w) => (
          <Link key={w.name} href="/projects" className="work-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="thumb" src={w.img} alt="" aria-hidden="true" />
            <span>
              <em className="chip-em">{w.name}</em>: {w.blurb}
            </span>
          </Link>
        ))}
      </div>

      <h2 style={{ fontSize: 20, fontWeight: 700, margin: "40px 0 14px" }}>
        Writing
      </h2>
      <ul
        style={{
          margin: "0 0 20px",
          paddingLeft: 24,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {writing.map((a) => (
          <li key={a.title}>
            <Link href={a.href}>
              <em>{a.title}</em>
            </Link>
          </li>
        ))}
      </ul>
      <p style={{ margin: "0 0 20px" }}>
        More on the <Link href="/blog">blog</Link>, what I&apos;m reading on the{" "}
        <Link href="/bookshelf">bookshelf</Link>, and a little{" "}
        <Link href="/pet">pet</Link> that needs feeding. Say hi on the{" "}
        <Link href="/guestbook">guestbook</Link>.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, margin: "40px 0 14px" }}>
        Contact
      </h2>
      <p style={{ margin: "0 0 20px", textWrap: "pretty" }}>
        The fastest way to reach me is{" "}
        <a href="mailto:snehahassan7920@gmail.com">snehahassan7920@gmail.com</a>.
        Here&apos;s my{" "}
        <a href={primaryResume.file} target="_blank" rel="noreferrer">
          resume
        </a>{" "}
        (<Link href="/resume">other versions</Link>); I&apos;m also on{" "}
        <a href="https://github.com/snehassan" target="_blank" rel="noreferrer">
          GitHub
        </a>
        ,{" "}
        <a
          href="https://www.linkedin.com/in/sneha-hassan"
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn
        </a>
        , and{" "}
        <a href={MEDIUM_URL} target="_blank" rel="noreferrer">
          Medium
        </a>
        . More about <Link href="/about">the human behind the resume</Link>.
      </p>

      <CurrentProjects items={current} />

      <p
        style={{
          margin: "32px 0 0",
          fontStyle: "italic",
          fontSize: 16,
          color: "var(--muted)",
        }}
      >
        P.S. Six easter eggs are hidden on this site. One of them is a word on this page that keeps learning if you let it.
      </p>

      <SiteFooter links={false} />
    </main>
  );
}
