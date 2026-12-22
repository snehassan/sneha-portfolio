import data from "./projects.json";

/**
 * Every project card on /projects, the homepage "Work" list and the
 * overfitting lab read from projects.json. Edit it at /projects/admin
 * (commits to GitHub, live after the rebuild) or by hand.
 */
export const KINDS = ["Research", "Industry", "Founder", "Side project", "Product research", "Product"] as const;
export const SHADOWS = ["lavender", "blue", "peach", "mint", "pink", "gray"] as const;

export type Project = {
  slug: string;
  title: string;
  kind: (typeof KINDS)[number];
  org: string;
  /** the one-line headline result shown in bold */
  result: string;
  body: string;
  tags: string[];
  /** repo or write-up URL; "" when there isn't one */
  link: string;
  /** live, usable version of the project (optional) */
  demo?: string;
  /** image path; "" for a patterned placeholder */
  img: string;
  alt: string;
  shadow: (typeof SHADOWS)[number];
  /** big full-width card at the top of /projects */
  featured: boolean;
  /** listed in the homepage "Work" section */
  home: boolean;
  /** short line shown next to it on the homepage */
  homeLine: string;
  /** extra words the overfitting lab uses to match visitor questions */
  keywords: string[];
};

export type ArchiveItem = { title: string; note: string };

const typed = data as { projects: Project[]; archive: ArchiveItem[] };
export const projects: Project[] = typed.projects;
/** Smaller things, listed on the archive card. */
export const archive: ArchiveItem[] = typed.archive;
