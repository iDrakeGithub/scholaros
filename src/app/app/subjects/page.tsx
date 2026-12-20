"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, Ellipsis, Plus, Search, Sigma } from "lucide-react";
import { useResource } from "@/hooks/use-resource";
import { apiRequest } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface Subject { id: string; name: string; code: string | null; color: string; icon: string; exam_board: string | null; target_grade: string | null; created_at: string; }
interface Chapter { id: string; subject_id: string; }
interface Task { id: string; subject_id: string | null; }

const subjectColors = ["#A83232", "#47765B", "#C18B42", "#6D6A60", "#8B665A", "#657B7A"];

export default function SubjectsPage() {
  const { data: subjects, loading, error, refresh } = useResource<Subject>("subjects");
  const { data: chapters } = useResource<Chapter>("chapters");
  const { data: tasks } = useResource<Task>("tasks");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [examBoard, setExamBoard] = useState("");
  const [targetGrade, setTargetGrade] = useState("");
  const [color, setColor] = useState(subjectColors[0]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => subjects.filter((subject) => subject.name.toLowerCase().includes(search.toLowerCase())), [subjects, search]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setFormError(null);
    try {
      await apiRequest("/api/data/subjects", { method: "POST", body: JSON.stringify({ name, exam_board: examBoard || null, target_grade: targetGrade || null, color }) });
      setName(""); setExamBoard(""); setTargetGrade(""); setColor(subjectColors[0]); setCreateOpen(false); await refresh(); window.dispatchEvent(new Event("scholar:data-updated"));
    } catch (cause) { setFormError(cause instanceof Error ? cause.message : "Unable to create subject."); }
    finally { setSaving(false); }
  }

  return <>
    <PageHeader eyebrow="ACADEMIC DATABASE" title="My subjects." description="The subjects you study, with their chapters, modules, resources, tasks, and assessment history." action={<button className="button button-primary" onClick={() => setCreateOpen(true)}><Plus size={14} /> Add subject</button>} />
    <div className="filter-row" style={{ marginBottom: 16 }}><div style={{ position: "relative", width: 230 }}><Search size={14} style={{ position: "absolute", top: 10, left: 10, color: "#99958b" }} /><input className="text-input" style={{ paddingLeft: 31 }} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a subject…" /></div><span className="helper-text">{subjects.length} subjects in your workspace</span></div>
    {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}
    {loading ? <div className="surface empty-state">Loading subjects…</div> : filtered.length === 0 ? <div className="surface">{subjects.length === 0 ? <EmptyState title="Your subject library starts here" description="Create a subject, then organize its syllabus into chapters and modules. Tasks, resources, and assessments can be linked as you go." icon={<BookOpen size={18} />} action={<button className="button button-primary" onClick={() => setCreateOpen(true)}><Plus size={13} /> Create your first subject</button>} /> : <EmptyState title="No matching subjects" description="Try another search term." />}</div> : <div className="subject-grid">{filtered.map((subject) => {
      const chapterCount = chapters.filter((chapter) => chapter.subject_id === subject.id).length;
      const taskCount = tasks.filter((task) => task.subject_id === subject.id).length;
      return <Link className="subject-card" href={`/app/subjects/${subject.id}`} key={subject.id}>
        <div className="subject-card-top"><span className="subject-icon" style={{ background: `${subject.color}12`, color: subject.color }}><Sigma size={17} /></span><span style={{ color: "#a39f95" }}><ArrowUpRight size={14} /></span></div>
        <h3>{subject.name}</h3><p>{subject.exam_board || "Exam board not set"}{subject.code ? ` · ${subject.code}` : ""}</p>
        <div className="subject-card-foot"><span><BookOpen size={12} /> {chapterCount} chapters</span><span><Ellipsis size={13} /> {taskCount} tasks</span>{subject.target_grade && <span style={{ marginLeft: "auto", color: "#7e5e3a" }}>Target {subject.target_grade}</span>}</div>
      </Link>;
    })}</div>}

    {createOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="subject-modal-title"><div className="modal-heading"><div><p className="eyebrow">SUBJECT DATABASE</p><h2 id="subject-modal-title">Create a subject</h2></div><button className="icon-button" onClick={() => setCreateOpen(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={submit}><label className="field-label">Subject name<input className="text-input" autoFocus required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Additional Mathematics" /></label><div className="form-grid-two"><label className="field-label">Exam board<input className="text-input" value={examBoard} onChange={(event) => setExamBoard(event.target.value)} placeholder="e.g. Cambridge" /></label><label className="field-label">Target grade<input className="text-input" value={targetGrade} onChange={(event) => setTargetGrade(event.target.value)} placeholder="e.g. A*" /></label></div><div className="field-label">Subject colour<div style={{ display: "flex", gap: 9, marginTop: 5 }}>{subjectColors.map((item) => <button type="button" key={item} aria-label={`Choose ${item}`} onClick={() => setColor(item)} style={{ width: 24, height: 24, borderRadius: "50%", border: color === item ? "3px solid white" : "2px solid transparent", background: item, boxShadow: color === item ? `0 0 0 1px ${item}` : "none" }} />)}</div></div>{formError && <p className="form-error">{formError}</p>}<div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving || !name.trim()}>{saving ? "Creating…" : "Create subject"}</button></div></form></div></div>}
  </>;
}
