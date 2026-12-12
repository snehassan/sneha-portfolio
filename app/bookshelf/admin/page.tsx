import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { books } from "@/data/books";
import { getAllPosts } from "@/lib/blog";
import { BooksAdmin } from "./BooksAdmin";

export const metadata: Metadata = {
  title: "Edit bookshelf | Sneha Hassan",
  robots: { index: false, follow: false },
};

export default function BooksAdminPage() {
  const posts = getAllPosts({ includeDrafts: true }).map((p) => ({ slug: p.slug, title: p.title }));
  return (
    <PageShell
      eyebrow="admin · not linked anywhere"
      title="Edit bookshelf"
      lede="Add books, move them between shelves, rate them and link the posts they inspired. Saving commits to GitHub; live in about a minute."
    >
      <BooksAdmin initial={books} posts={posts} />
    </PageShell>
  );
}
