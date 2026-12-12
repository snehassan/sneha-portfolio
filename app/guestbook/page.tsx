import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { Wall } from "./Wall";

export const metadata: Metadata = pageMeta({
  title: "Guestbook | Sneha Hassan",
  description: "Leave Sneha Hassan a note or a tiny pixel doodle on the guestbook wall.",
  path: "/guestbook",
});

export default function Guestbook() {
  return (
    <PageShell
      wide
      eyebrow="sign the wall"
      title="Guestbook"
      lede="Like the guestbooks on old websites, but with pixel art. Leave a note, a doodle, or both. I read every one before it goes up."
    >
      <Wall />
    </PageShell>
  );
}
