import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { slugify } from "@/lib/post";
import { zines } from "@/data/zines";
import { ZineGroups, type ZineGroup } from "./ZineGroups";

export const metadata: Metadata = pageMeta({
  title: "Zines | Sneha Hassan",
  description: "Hand-drawn tech zines by Sneha Hassan: how things like encryption actually work, explained with stick figures.",
  path: "/zines",
});

// Sections are ordered by their newest zine, since `zines` is newest first.
const groups: ZineGroup[] = [];
for (const z of zines) {
  const tile = { slug: z.slug, title: z.title, summary: z.summary, shadow: z.shadow, pageCount: z.pages.length, covers: z.pages.slice(0, 3).map((p) => p.src) };
  const g = groups.find((x) => x.name === z.group);
  if (g) g.zines.push(tile);
  else groups.push({ id: slugify(z.group), name: z.group, zines: [tile] });
}

export default function Zines() {
  return (
    <PageShell
      wide
      eyebrow={`${zines.length} zine${zines.length === 1 ? "" : "s"} · drawn by hand`}
      title="Zines"
      lede="Little hand-drawn explainers about how tech actually works. Stick figures, arrows, and the occasional tough math time."
    >
      <ZineGroups groups={groups} />
    </PageShell>
  );
}
