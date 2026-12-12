import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PageShell } from "@/components/PageShell";
import { primaryResume as r } from "@/data/resumes";

export const metadata: Metadata = pageMeta({
  title: "Resume | Sneha Hassan",
  description: "Sneha Hassan's resume: software and AI/ML engineering across production ML at Ather Energy, Telvue, and GenAI research at Carnegie Mellon.",
  path: "/resume",
});

export default function ResumePage() {
  return (
    <PageShell eyebrow={`pdf · updated ${r.updated.toLowerCase()}`} title="Resume" lede={r.blurb}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "0 0 28px" }}>
        <a href={r.file} target="_blank" rel="noreferrer" className="pet-btn pet-btn--primary" style={{ textDecoration: "none" }}>
          open the pdf ↗
        </a>
        <a href={r.file} download="Sneha-Hassan-Resume.pdf" className="pet-btn" style={{ textDecoration: "none" }}>
          download
        </a>
      </div>
      <div className="resume-frame card card--blue">
        <object data={`${r.file}#view=FitH`} type="application/pdf" aria-label="Sneha Hassan's resume">
          <p className="body-copy" style={{ padding: 24 }}>
            Your browser can&apos;t show the PDF here. <a href={r.file}>Open it instead</a>.
          </p>
        </object>
      </div>
    </PageShell>
  );
}
