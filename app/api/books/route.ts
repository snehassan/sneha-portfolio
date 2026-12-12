import { NextResponse } from "next/server";
import { checkPassword, commitFile } from "@/lib/github";
import type { Book } from "@/data/books";

/** Saves the bookshelf by committing data/books.json. POST { password, books } */

const STATUSES = ["reading", "read", "next"];
const str = (v: unknown, max: number) => typeof v === "string" && v.length <= max;

function isValid(list: unknown): list is Book[] {
  return (
    Array.isArray(list) &&
    list.length <= 300 &&
    list.every(
      (b) =>
        b &&
        typeof b === "object" &&
        str(b.title, 200) &&
        b.title.trim().length > 0 &&
        str(b.author, 120) &&
        STATUSES.includes(b.status) &&
        Number.isInteger(b.rating) &&
        b.rating >= 0 &&
        b.rating <= 5 &&
        str(b.take, 400) &&
        str(b.finished, 7) &&
        (b.finished === "" || /^\d{4}-\d{2}$/.test(b.finished)) &&
        str(b.post, 90),
    )
  );
}

export async function POST(req: Request) {
  let body: { password?: string; books?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const auth = checkPassword(body.password);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!isValid(body.books)) {
    return NextResponse.json({ error: "Every book needs a title. Finished dates look like 2026-11." }, { status: 400 });
  }
  try {
    await commitFile("data/books.json", JSON.stringify(body.books, null, 2) + "\n", "Update bookshelf from admin UI");
    return NextResponse.json({ ok: true, message: "Saved. Live on /bookshelf in about a minute." });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
