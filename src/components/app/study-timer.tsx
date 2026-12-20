"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, Timer, X } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface Session { id: string; started_at: string; ended_at: string | null; subject_id: string | null; }

export function StudyTimer({ subjects }: { subjects: Array<{ id: string; name: string }> }) {
  const [session, setSession] = useState<Session | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/study-sessions", { cache: "no-store" }).then((response) => response.json()).then((payload) => {
      if (cancelled) return;
      const active = (payload.data ?? []).find((item: Session) => !item.ended_at);
      if (active) { setSession(active); setSubjectId(active.subject_id ?? ""); }
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!session) { setSeconds(0); return; }
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [session]);

  const display = useMemo(() => {
    const hours = Math.floor(seconds / 3600).toString().padStart(2, "0");
    const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const remainder = (seconds % 60).toString().padStart(2, "0");
    return `${hours}:${minutes}:${remainder}`;
  }, [seconds]);

  async function start() {
    setBusy(true); setNotice(null);
    try {
      const result = await apiRequest<{ data: Session }>("/api/study-sessions", { method: "POST", body: JSON.stringify({ subject_id: subjectId || null }) });
      setSession(result.data);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to start timer."); }
    finally { setBusy(false); }
  }

  async function finish() {
    if (!session) return;
    setBusy(true); setNotice(null);
    try {
      await apiRequest(`/api/study-sessions/${session.id}/finish`, { method: "POST" });
      setSession(null); setNotice("Study session saved.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to finish session."); }
    finally { setBusy(false); }
  }

  return <div className="timer-wrap">
    <button className={`timer-trigger ${session ? "timer-trigger-active" : ""}`} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Study timer">
      <Timer size={16} />{session ? <><span className="timer-live-dot" /><span className="timer-clock">{display}</span></> : <span>Study timer</span>}
    </button>
    {open && <div className="timer-popover">
      <div className="timer-popover-head"><div><p className="eyebrow">FOCUS SESSION</p><strong>{session ? "Session in progress" : "Start a study session"}</strong></div><button className="icon-button" aria-label="Close timer" onClick={() => setOpen(false)}><X size={16} /></button></div>
      <div className="timer-big-time">{display}</div>
      {!session && <label className="field-label">Subject<select className="text-input" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">Unassigned session</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>}
      {session ? <button className="button button-primary button-full" disabled={busy} onClick={finish}><Pause size={15} />{busy ? "Saving…" : "Finish session"}</button> : <button className="button button-primary button-full" disabled={busy} onClick={start}><Play size={15} />{busy ? "Starting…" : "Start session"}</button>}
      {notice && <p className="helper-text">{notice}</p>}
      <p className="helper-text">The recorded duration is calculated from saved timestamps. Sessions are limited to 12 hours.</p>
    </div>}
  </div>;
}
