"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/projects", label: "projects" },
  { href: "/experience", label: "experience" },
  { href: "/blog", label: "blog" },
  { href: "/zines", label: "zines" },
  { href: "/bookshelf", label: "bookshelf" },
  { href: "/pet", label: "pet" },
  { href: "/guestbook", label: "guestbook" },
  { href: "/about", label: "about" },
  { href: "/resume", label: "resume" },
];

/** Top-right nav on inner pages. Highlights the current page. */
export function SiteNav({ className = "" }: { className?: string }) {
  const path = usePathname();
  return (
    <nav aria-label="Site" className={("site-nav " + className).trim()}>
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} aria-current={path === n.href || path.startsWith(n.href + "/") ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
