"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, CornerDownLeft, Send, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/empty-state";

type Mode = "general" | "tutor" | "planner" | "grades" | "progress";
type Message = { role: "user" | "assistant"; content: string };

export default function AssistantPage() {
  const [mode, setMode] = useState<Mode>("general");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: "I can help you understand a topic, plan your next study sessions, or interpret the academic records saved in your workspace. I will distinguish saved facts from suggestions." }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(event: FormEvent) {
    event.preventDefault(); const message = input.trim(); if (!message || busy) return;
    setMessages((current) => [...current, { role: "user", content: message }]); setInput(""); setBusy(true); setError(null);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, mode, pageContext: "full AI assistant page" }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "AI is unavailable.");
      setMessages((current) => [...current, { role: "assistant", content: payload.answer }]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "AI request failed."); }
    finally { setBusy(false); }
  }

  return <>
    <PageHeader eyebrow="CONTEXTUAL INTELLIGENCE" title="AI assistant." description="A single assistant with specialized modes and access only to your authorized academic context." action={<Link href="/app/settings" className="button button-secondary">AI configuration <ArrowUpRight size={13} /></Link>} />
    <div className="ai-page-card" style={{ maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11, paddingBottom: 16, borderBottom: "1px solid var(--line)" }}><div className="assistant-avatar"><Bot size={19} /></div><div style={{ flex: 1 }}><strong style={{ fontSize: 12 }}>Scholar assistant</strong><p style={{ margin: "3px 0 0" }}>Your academic workspace is the context source.</p></div><StatusDot /></div>
      <div className="filter-row" style={{ margin: "13px 0" }}><label className="field-label" style={{ flexDirection: "row", alignItems: "center" }}>Capability<select className="filter-select" value={mode} onChange={(event) => setMode(event.target.value as Mode)}><option value="general">General assistant</option><option value="tutor">AI tutor</option><option value="planner">Study planner</option><option value="grades">Grade analyst</option><option value="progress">Progress analyst</option></select></label><span className="helper-text">One shared context · Mode changes the assistant's approach.</span></div>
      <div style={{ minHeight: 340, maxHeight: 540, overflow: "auto", padding: "8px 0 15px", display: "flex", flexDirection: "column", gap: 14 }} aria-live="polite">{messages.map((message,index) => <div key={index} className={`assistant-message assistant-${message.role}`}><span>{message.role === "assistant" ? "S" : "You"}</span><p style={{ maxWidth: "min(760px,90%)", fontSize: 12 }}>{message.content}</p></div>)}{busy && <div className="assistant-message assistant-assistant"><span>S</span><p>Reviewing your academic context…</p></div>}</div>
      {error && <div className="form-error" style={{ marginBottom: 10 }}>{error}</div>}
      <form onSubmit={send} style={{ position: "relative", borderTop: "1px solid var(--line)", paddingTop: 14 }}><textarea className="text-input" rows={3} style={{ paddingRight: 54, resize: "vertical" }} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about a topic, deadline, grade, or study plan…" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><button className="button button-primary" type="submit" aria-label="Send message" disabled={busy || !input.trim()} style={{ position: "absolute", right: 8, top: 22, minWidth: 36, width: 36, padding: 0 }}><Send size={15} /></button><p className="helper-text" style={{ marginTop: 6 }}><CornerDownLeft size={10} /> Enter to send · Shift + Enter for a new line. AI replies are advisory and based on the records available to your account.</p></form>
    </div>
    <div className="feature-grid" style={{ maxWidth: 900, margin: "15px auto 0" }}><div className="feature-item"><span className="feature-icon"><BookIcon /></span><h3>AI tutor</h3><p>Step-by-step explanations and active-recall practice.</p></div><div className="feature-item"><span className="feature-icon"><Sparkles size={16} /></span><h3>Study planner</h3><p>Prioritize deadlines and weak areas; review suggestions before making changes.</p></div><div className="feature-item"><span className="feature-icon"><ArrowUpRight size={16} /></span><h3>Grade analyst</h3><p>Interpret saved scores and explain assumptions without inventing data.</p></div></div>
  </>;
}

function StatusDot() { return <span className="status-pill status-green">Workspace context</span>; }
function BookIcon() { return <Bot size={16} />; }
