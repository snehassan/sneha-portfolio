import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { pageMeta, jsonLd, SITE_URL } from "@/lib/seo";
import { fmtPostDate } from "@/lib/post";
import { zines, getZine } from "@/data/zines";
import { ZineReader } from "./ZineReader";

export const dynamicParams = false;
export function generateStaticParams() {
  return zines.map((z) => ({ slug: z.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const z = getZine((await params).slug);
  if (!z) return { title: "Zines | Sneha Hassan" };
  return pageMeta({
    title: `${z.title} (zine) | Sneha Hassan`,
    description: z.summary,
    path: `/zines/${z.slug}`,
    image: `/zines/${z.slug}/cover.jpg`,
    type: "article",
    publishedTime: z.date,
    tags: z.tags,
  });
}

export default async function ZinePage({ params }: Params) {
  const z = getZine((await params).slug);
  if (!z) notFound();
  return (
    <PageShell wide eyebrow={`zine · ${fmtPostDate(z.date).toLowerCase()} · ${z.pages.length} pages`} title={z.title} lede={z.summary}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@type": "CreativeWork",
            name: z.title,
            description: z.summary,
            datePublished: z.date,
            url: `${SITE_URL}/zines/${z.slug}`,
            image: z.pages.map((p) => `${SITE_URL}${p.src}`),
            keywords: z.tags.join(", "),
            author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Sneha Hassan" },
          }),
        }}
      />
      <ZineReader zine={z} />
      <details className="zine-transcript">
        <summary className="mono">read the whole zine as text</summary>
        <ol>
          {z.pages.map((p) => (
            <li key={p.src}>{p.text}</li>
          ))}
        </ol>
      </details>
    </PageShell>
  );
}
