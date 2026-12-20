"use client";

import { FormEvent, useState } from "react";
import { Bot, ChevronDown, CornerDownLeft, Send, Sparkles, X } from "lucide-react";

type Mode = "general" | "tutor" | "planner" | "grades" | "progress";
type Message = { role: "user" | "assistant"; content: string };

export function AssistantPanel({ pageContext }: { pageContext: string }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("general");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: "Hello. I can help you plan revision, understand a topic, or make sense of your saved academic records. What are you working on?" }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: message }];
    setMessages(nextMessages); setInput(""); setBusy(true); setError(null);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, mode, pageContext }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "AI is unavailable.");
      setMessages((current) => [...current, { role: "assistant", content: payload.answer }]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "AI request failed."); }
    finally { setBusy(false); }
  }

  return <>
    <button className={`assistant-fab ${open ? "assistant-fab-open" : ""}`} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close AI assistant" : "Open AI assistant"}>
      {open ? <X size={19} /> : <><Sparkles size={18} /><span>Ask Scholar</span></>}
    </button>
    {open && <section className="assistant-panel" aria-label="Scholar OS AI assistant">
      <div className="assistant-header"><div className="assistant-avatar"><Bot size={18} /></div><div className="assistant-heading"><strong>Scholar assistant</strong><span>Connected to your workspace</span></div><button className="icon-button" aria-label="Close assistant" onClick={() => setOpen(false)}><X size={16} /></button></div>
      <div className="assistant-mode-row"><label htmlFor="assistant-mode">Mode</label><select id="assistant-mode" value={mode} onChange={(event) => setMode(event.target.value as Mode)}><option value="general">General assistant</option><option value="tutor">Tutor</option><option value="planner">Study planner</option><option value="grades">Grade analyst</option><option value="progress">Progress analyst</option></select><ChevronDown size={13} /></div>
      <div className="assistant-messages" aria-live="polite">
        {messages.map((message, index) => <div key={index} className={`assistant-message assistant-${message.role}`}><span>{message.role === "assistant" ? "S" : "You"}</span><p>{message.content}</p></div>)}
        {busy && <div className="assistant-message assistant-assistant"><span>S</span><p className="thinking-dots"><i /><i /><i /></p></div>}
      </div>
      {error && <div className="assistant-error">{error}</div>}
      <form className="assistant-input-area" onSubmit={send}><textarea rows={2} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about a topic, plan, or your progress…" aria-label="Message Scholar assistant" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><button type="submit" disabled={busy || !input.trim()} aria-label="Send message"><Send size={16} /></button><small><CornerDownLeft size={10} /> Enter to send · Shift + Enter for a new line</small></form>
    </section>}
  </>;
}
