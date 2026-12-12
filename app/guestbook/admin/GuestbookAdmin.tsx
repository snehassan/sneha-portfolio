"use client";

import { useEffect, useState } from "react";
import { Doodle } from "@/components/Doodle";

type Entry = { id: string; name: string; note: string; doodle: string; at: number };
const PW_KEY = "sh-stats-pw"; // shared with /stats so you only type it once per session

export function GuestbookAdmin() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<{ pending: Entry[]; approved: Entry[] } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const call = async (pw: string, action: string, id?: string) => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/guestbook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw, action, id }) });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error ?? "Something went wrong.");
        return;
      }
      try {
        sessionStorage.setItem(PW_KEY, pw);
      } catch {}
      setData({ pending: d.pending, approved: d.approved });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Network error.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    try {
      const pw = sessionStorage.getItem(PW_KEY);
      if (pw) {
        setPassword(pw);
        call(pw, "list");
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) {
    return (
      <form
        className="card card--mint"
        style={{ padding: "20px 24px", maxWidth: 520 }}
        onSubmit={(e) => {
          e.preventDefault();
          call(password, "list");
        }}
      >
        <label className="mono gb-label" htmlFor="pw">
          PASSWORD
        </label>
        <input id="pw" type="password" className="gb-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="your ADMIN_PASSWORD" />
        <button type="submit" className="pet-btn pet-btn--primary" style={{ marginTop: 12 }} disabled={!password || busy}>
          {busy ? "loading..." : "open the queue"}
        </button>
        {err && (
          <p className="mono" style={{ fontSize: 13, color: "#a8503c", margin: "10px 0 0" }}>
            {err}
          </p>
        )}
      </form>
    );
  }

  const Row = ({ e, pending }: { e: Entry; pending: boolean }) => (
    <div className="card gb-admin-row">
      {e.doodle ? <Doodle data={e.doodle} size={72} /> : <span />}
      <div>
        <p style={{ margin: 0, fontSize: 17, whiteSpace: "pre-wrap" }}>{e.note || <em style={{ color: "var(--muted)" }}>(doodle only)</em>}</p>
        <p className="mono" style={{ margin: "6px 0 0", fontSize: 11, color: "var(--muted)" }}>
          {e.name} · {new Date(e.at).toLocaleString()}
        </p>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
        {pending && (
          <button type="button" className="pet-btn pet-btn--primary" disabled={busy} onClick={() => call(password, "approve", e.id)}>
            approve
          </button>
        )}
        <button type="button" className="pet-btn" disabled={busy} onClick={() => call(password, pending ? "reject" : "delete", e.id)}>
          {pending ? "reject" : "remove"}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      {err && <p className="mono" style={{ color: "#a8503c" }}>{err}</p>}
      <h2 className="section-label">
        Waiting for you · {data.pending.length}{" "}
        <button type="button" className="mono" style={{ fontSize: 11, marginLeft: 8, background: "none", border: "none", textDecoration: "underline", cursor: "pointer", color: "var(--muted)" }} onClick={() => call(password, "list")}>
          refresh
        </button>
      </h2>
      {data.pending.length === 0 && <p className="body-copy" style={{ color: "var(--muted)" }}>Inbox zero. Nothing to review.</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {data.pending.map((e) => (
          <Row key={e.id} e={e} pending />
        ))}
      </div>
      <h2 className="section-label" style={{ marginTop: 40 }}>
        On the wall · {data.approved.length}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {data.approved.map((e) => (
          <Row key={e.id} e={e} pending={false} />
        ))}
      </div>
    </div>
  );
}
