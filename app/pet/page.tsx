import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { PetRoom } from "./PetRoom";

export const metadata: Metadata = pageMeta({
  title: "Epoch, the pocket pet | Sneha Hassan",
  description: "Meet Epoch, a tiny pixel model that lives on Sneha Hassan's site. Everyone who visits shares it: feed it data, give it a pat, watch it grow.",
  path: "/pet",
});

export default function Pet() {
  return (
    <PageShell
      wide
      eyebrow="a tiny model that lives here"
      title="Meet Epoch"
      lede="Epoch is a very small model with very big feelings. Everyone who visits looks after the same pet, so if it's hungry, it's on all of us. So you'd better feed it and pat it. It's doing its best."
    >
      <PetRoom />
    </PageShell>
  );
}
