import data from "./zines.json";

/**
 * Hand-drawn zines at /zines. Each zine is a folder of page images in
 * public/zines/<slug>/ plus an entry here. `text` is a transcript of the
 * page, used as alt text, for screen readers and for search engines.
 */
export type ZinePage = { src: string; text: string; w: number; h: number };
export type Zine = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  tags: string[];
  shadow: "lavender" | "blue" | "peach" | "mint" | "pink" | "gray";
  pages: ZinePage[];
};

export const zines: Zine[] = (data as Zine[]).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
export const getZine = (slug: string) => zines.find((z) => z.slug === slug);
