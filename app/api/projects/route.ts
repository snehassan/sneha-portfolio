import { NextResponse } from "next/server";
import { checkPassword, commitFile } from "@/lib/github";
import { KINDS, SHADOWS, type ArchiveItem, type Project } from "@/data/projects";

/** Saves /projects by committing data/projects.json. POST { password, projects, archive } */

const str = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
const strList = (v: unknown, n: number, max: number) => Array.isArray(v) && v.length <= n && v.every((x) => str(x, max));

function validProject(p: Project) {
  return (
    p &&
    typeof p === "object" &&
    typeof p.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) &&
    p.slug.length <= 80 &&
    str(p.title, 120) &&
    p.title.trim().length > 0 &&
    (KINDS as readonly string[]).includes(p.kind) &&
    str(p.org, 120) &&
    str(p.result, 200) &&
    str(p.body, 2000) &&
    strList(p.tags, 12, 40) &&
    str(p.link, 300) &&
    (p.link === "" || /^https?:\/\//.test(p.link) || p.link.startsWith("/")) &&
    (p.demo === undefined || p.demo === "" || (str(p.demo, 300) && /^https?:\/\//.test(p.demo))) &&
    str(p.img, 300) &&
    (p.img === "" || p.img.startsWith("/") || /^https:\/\//.test(p.img)) &&
    str(p.alt, 200) &&
    (SHADOWS as readonly string[]).includes(p.shadow) &&
    typeof p.featured === "boolean" &&
    typeof p.home === "boolean" &&
    str(p.homeLine, 160) &&
    strList(p.keywords, 30, 40)
  );
}

export async function POST(req: Request) {
  let body: { password?: string; projects?: Project[]; archive?: ArchiveItem[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const auth = checkPassword(body.password);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { projects, archive } = body;
  if (!Array.isArray(projects) || projects.length > 60 || !projects.every(validProject)) {
    return NextResponse.json({ error: "Each project needs a title, a URL slug, a kind and a card color. Links start with https:// or /." }, { status: 400 });
  }
  if (new Set(projects.map((p) => p.slug)).size !== projects.length) {
    return NextResponse.json({ error: "Two projects have the same slug. Each needs its own." }, { status: 400 });
  }
  if (!Array.isArray(archive) || archive.length > 40 || !archive.every((a) => a && str(a.title, 120) && a.title.trim() && str(a.note, 400))) {
    return NextResponse.json({ error: "Each archive item needs a title." }, { status: 400 });
  }
  try {
    await commitFile("data/projects.json", JSON.stringify({ projects, archive }, null, 2) + "\n", "Update projects from admin UI");
    return NextResponse.json({ ok: true, message: "Saved. Live on /projects in about a minute." });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
