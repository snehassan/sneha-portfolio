import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { books } from "@/data/books";
import { getAllPosts } from "@/lib/blog";
import { Shelf } from "./Shelf";

export const metadata: Metadata = pageMeta({
  title: "Bookshelf | Sneha Hassan",
  description: "What Sneha Hassan is reading, has read, and wants to read next, with one-line takes and the blog posts the books turned into.",
  path: "/bookshelf",
});

export default function Bookshelf() {
  const posts = Object.fromEntries(getAllPosts().map((p) => [p.slug, p.title]));
  const read = books.filter((b) => b.status === "read").length;
  return (
    <PageShell
      wide
      eyebrow={`${read} read · ${books.length} on the shelf`}
      title="Bookshelf"
      lede="Pull a book off the shelf to see what I thought of it. Some of them turned into blog posts."
    >
      <Shelf books={books} posts={posts} />
    </PageShell>
  );
}
