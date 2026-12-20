"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { PrimaryButton } from "@/components/ui/empty-state";

export function QuickAdd({ open, subjects, onClose, onCreated }: { open: boolean; subjects: Array<{ id: string; name: string }>; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(null);
    try {
      await apiRequest("/api/data/tasks", { method: "POST", body: JSON.stringify({ title, due_at: due ? new Date(`${due}T23:59:00`).toISOString() : null, subject_id: subjectId || null, priority }) });
      setTitle(""); setDue(""); setSubjectId(""); setPriority("medium"); onCreated(); onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to create task."); }
    finally { setSaving(false); }
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="quick-add-title">
      <div className="modal-heading"><div><p className="eyebrow">QUICK CAPTURE</p><h2 id="quick-add-title">Add a task</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      <form onSubmit={submit} className="form-stack">
        <label className="field-label">Task name<input className="text-input" autoFocus required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs to get done?" /></label>
        <div className="form-grid-two"><label className="field-label">Due date<input className="text-input" type="date" value={due} onChange={(event) => setDue(event.target.value)} /></label><label className="field-label">Priority<select className="text-input" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label></div>
        <label className="field-label">Subject<select className="text-input" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">No subject</option>{subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.name}</option>)}</select></label>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><PrimaryButton type="submit" disabled={saving || !title.trim()}>{saving ? "Saving…" : "Create task"}</PrimaryButton></div>
      </form>
    </div>
  </div>;
}
