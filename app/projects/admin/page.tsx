import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { projects, archive } from "@/data/projects";
import { ProjectsAdmin } from "./ProjectsAdmin";

export const metadata: Metadata = {
  title: "Edit projects | Sneha Hassan",
  robots: { index: false, follow: false },
};

export default function ProjectsAdminPage() {
  return (
    <PageShell
      wide
      eyebrow="admin · not linked anywhere"
      title="Edit projects"
      lede="Add, edit and reorder projects. The order here is the order on /projects. Saving commits to GitHub; live in about a minute."
    >
      <ProjectsAdmin initial={projects} initialArchive={archive} />
    </PageShell>
  );
}
