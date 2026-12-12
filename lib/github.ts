import { timingSafeEqual } from "crypto";

/** Shared helpers for the admin editors: password check + committing a file to GitHub. */

export function checkPassword(given: unknown): { ok: true } | { ok: false; status: number; error: string } {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !process.env.GITHUB_TOKEN) {
    return { ok: false, status: 500, error: "Server not configured. Set ADMIN_PASSWORD and GITHUB_TOKEN in your Vercel environment variables." };
  }
  if (typeof given !== "string" || !given) return { ok: false, status: 401, error: "Wrong password." };
  const a = Buffer.from(given);
  const b = Buffer.from(password);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, status: 401, error: "Wrong password." };
  return { ok: true };
}

/** Create or replace one file in the repo. Vercel redeploys on the push. */
export async function commitFile(path: string, contents: string, message: string) {
  const token = process.env.GITHUB_TOKEN as string;
  const repo = process.env.GITHUB_REPO || "snehassan/sneha-portfolio";
  const gh = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
  const url = `https://api.github.com/repos/${repo}/contents/${path}`;

  const cur = await fetch(url, { headers: gh, cache: "no-store" });
  if (!cur.ok && cur.status !== 404) throw new Error(`Could not read ${path} from GitHub (${cur.status}).`);
  const sha = cur.ok ? ((await cur.json()) as { sha: string }).sha : undefined;

  const put = await fetch(url, {
    method: "PUT",
    headers: gh,
    body: JSON.stringify({ message, content: Buffer.from(contents, "utf8").toString("base64"), ...(sha ? { sha } : {}) }),
  });
  if (!put.ok) throw new Error(`GitHub rejected the commit (${put.status}). ${(await put.text()).slice(0, 200)}`);
}
