import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { GuestbookAdmin } from "./GuestbookAdmin";

export const metadata: Metadata = {
  title: "Guestbook queue | Sneha Hassan",
  robots: { index: false, follow: false },
};

export default function GuestbookAdminPage() {
  return (
    <PageShell
      wide
      eyebrow="admin · not linked anywhere"
      title="Guestbook queue"
      lede="New notes wait here until you approve them. Approved notes show on /guestbook right away (no rebuild needed)."
    >
      <GuestbookAdmin />
    </PageShell>
  );
}
