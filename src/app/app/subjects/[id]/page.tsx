"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronRight, FileText, Plus, Target } from "lucide-react";
import { apiRequest, formatDate } from "@/lib/api";
import { useResource } from "@/hooks/use-resource";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, StatusPill } from "@/components/ui/empty-state";

interface Subject { id: string; name: string; color: string; exam_board: string | null; syllabus: string | null; target_grade: string | null; }
interface Chapter { id: string; subject_id: string; title: string; description: string | null; order_index: number; status: string; }
interface Module { id: string; subject_id: string; chapter_id: string; title: string; status: string; difficulty: string; confidence: number | null; summary: string | null; }
interface Task { id: string; subject_id: string | null; title: string; status: string; due_at: string | null; }
interface Resource { id: string; subject_id: string | null; title: string; url: string; resource_type: string; }

export default function SubjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [subjectLoading, setSubjectLoading] = useState(true);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const { data: chapters, refresh: refreshChapters } = useResource<Chapter>("chapters");
  const { data: modules, refresh: refreshModules } = useResource<Module>("modules");
  const { data: tasks } = useResource<Task>("tasks");
  const { data: resources, refresh: refreshResources } = useResource<Resource>("resources");
  const [chapterModal, setChapterModal] = useState(false);
  const [moduleModal, setModuleModal] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBoard, setEditBoard] = useState("");
  const [editSyllabus, setEditSyllabus] = useState("");
  const [editTarget, setEditTarget] = useState("");
  const [chapterTitle, setChapterTitle] = useState("");
  const [moduleTitle, setModuleTitle] = useState("");
  const [selectedChapter, setSelectedChapter] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/data/subjects/${id}`).then((response) => response.json()).then((payload) => {
      if (!active) return;
      if (!payload.data) setSubjectError(payload.error || "Subject not found.");
      else { setSubject(payload.data); setEditName(payload.data.name); setEditBoard(payload.data.exam_board ?? ""); setEditSyllabus(payload.data.syllabus ?? ""); setEditTarget(payload.data.target_grade ?? ""); }
    }).catch(() => { if (active) setSubjectError("Unable to load this subject."); }).finally(() => { if (active) setSubjectLoading(false); });
    return () => { active = false; };
  }, [id]);

  const subjectChapters = chapters.filter((chapter) => chapter.subject_id === id).sort((a,b) => a.order_index - b.order_index);
  const subjectModules = modules.filter((module) => module.subject_id === id);
  const subjectTasks = tasks.filter((task) => task.subject_id === id);
  const subjectResources = resources.filter((resource) => resource.subject_id === id);
  const completedModules = subjectModules.filter((module) => module.status === "completed").length;

  async function addChapter(event: FormEvent) {
    event.preventDefault(); if (!subject) return; setSaving(true); setError(null);
    try { await apiRequest("/api/data/chapters", { method: "POST", body: JSON.stringify({ subject_id: id, title: chapterTitle, order_index: subjectChapters.length }) }); setChapterTitle(""); setChapterModal(false); await refreshChapters(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to add chapter."); } finally { setSaving(false); }
  }

  async function addModule(event: FormEvent) {
    event.preventDefault(); if (!selectedChapter) return; setSaving(true); setError(null);
    try { await apiRequest("/api/data/modules", { method: "POST", body: JSON.stringify({ subject_id: id, chapter_id: selectedChapter, title: moduleTitle }) }); setModuleTitle(""); setModuleModal(false); await refreshModules(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to add module."); } finally { setSaving(false); }
  }

  async function toggleModule(module: Module) {
    try { await apiRequest(`/api/data/modules/${module.id}`, { method: "PATCH", body: JSON.stringify({ status: module.status === "completed" ? "not_started" : "completed" }) }); await refreshModules(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update module."); }
  }

  if (subjectLoading) return <div className="surface empty-state">Loading subject…</div>;
  if (subjectError || !subject) return <><Link href="/app/subjects" className="section-link"><ArrowLeft size={12} /> Back to subjects</Link><div className="surface" style={{ marginTop: 18 }}><EmptyState title="Subject unavailable" description={subjectError || "This subject may have been archived or removed."} /></div></>;

  return <>
    <Link href="/app/subjects" className="section-link" style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 13 }}><ArrowLeft size={12} /> All subjects</Link>
    <PageHeader eyebrow={`${subject.exam_board || "SUBJECT WORKSPACE"} · SUBJECT`} title={subject.name} description={subject.syllabus || "Organize this subject into chapters, modules, resources, and focused work."} action={<><button className="button button-secondary" onClick={() => setEditOpen(true)}>Edit subject</button><button className="button button-quiet button-small" onClick={() => { if (window.confirm("Archive this subject? You can restore it from the Archive page.")) void apiRequest(`/api/data/subjects/${id}`, { method: "DELETE" }).then(() => router.replace("/app/archive")).catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to archive subject.")); }}>Archive</button><button className="button button-primary" onClick={() => { setSelectedChapter(subjectChapters[0]?.id ?? ""); setModuleModal(true); }} disabled={subjectChapters.length === 0}><Plus size={14} /> Add module</button></>} />
    <div className="subject-overview-stats" style={{ marginBottom: 17 }}><div className="stat-card"><div className="stat-label">Chapters</div><strong className="stat-value">{subjectChapters.length}</strong><div className="stat-foot">In this subject</div></div><div className="stat-card"><div className="stat-label">Modules completed</div><strong className="stat-value">{completedModules}/{subjectModules.length}</strong><div className="stat-foot">Based on module status</div></div><div className="stat-card"><div className="stat-label">Open tasks</div><strong className="stat-value">{subjectTasks.filter((task) => task.status !== "completed").length}</strong><div className="stat-foot">Linked to this subject</div></div></div>
    {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}
    <div className="subject-detail-grid">
      <section>
        <div className="section-heading" style={{ marginTop: 0 }}><div><h2>Syllabus structure</h2><p>Subject → chapter → module.</p></div><button className="button button-secondary button-small" onClick={() => setChapterModal(true)}><Plus size={12} /> Add chapter</button></div>
        <div className="surface surface-pad">
          {subjectChapters.length === 0 ? <EmptyState title="No chapters yet" description="Add a chapter to begin organizing your syllabus. Modules can then sit inside each chapter." action={<button className="button button-primary" onClick={() => setChapterModal(true)}><Plus size={13} /> Add first chapter</button>} /> : subjectChapters.map((chapter) => {
            const chapterModules = subjectModules.filter((module) => module.chapter_id === chapter.id);
            const isOpen = expanded[chapter.id] !== false;
            return <div className="chapter-item" key={chapter.id}><button className="chapter-toggle" onClick={() => setExpanded((current) => ({ ...current, [chapter.id]: !isOpen }))}>{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}<strong>{chapter.title}</strong><StatusPill tone={chapter.status === "completed" ? "green" : "neutral"}>{chapterModules.length} modules</StatusPill><span>{chapter.status.replace("_", " ")}</span></button>{isOpen && <div className="module-list">{chapterModules.length === 0 ? <p className="helper-text">No modules in this chapter yet.</p> : chapterModules.map((module) => <div className="module-row" key={module.id}><button className={`task-check ${module.status === "completed" ? "checked" : ""}`} aria-label={module.status === "completed" ? "Mark module incomplete" : "Complete module"} onClick={() => toggleModule(module)}>{module.status === "completed" && <Check size={11} />}</button><strong>{module.title}</strong><span className="helper-text">{module.difficulty}</span><StatusPill tone={module.status === "completed" ? "green" : "muted"}>{module.status.replace("_", " ")}</StatusPill></div>)}</div>}</div>;
          })}
        </div>
      </section>
      <aside>
        <div className="section-heading" style={{ marginTop: 0 }}><div><h2>Resources</h2><p>Links saved for this subject.</p></div></div>
        <div className="surface surface-pad">{subjectResources.length === 0 ? <p className="helper-text">Save links to notes, videos, past papers, or other learning material here.</p> : subjectResources.map((resource) => <a className="subject-mini-item" style={{ marginBottom: 11 }} href={resource.url} target="_blank" rel="noreferrer" key={resource.id}><FileText size={14} /><div><strong>{resource.title}</strong><span>{resource.resource_type}</span></div><span>↗</span></a>)}<button className="button button-secondary button-full" style={{ marginTop: 7 }} onClick={() => { const title = window.prompt("Resource title"); const url = window.prompt("Resource URL (https://…)"); if (title && url) void apiRequest("/api/data/resources", { method: "POST", body: JSON.stringify({ subject_id: id, title, url, resource_type: "link" }) }).then(refreshResources).catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to save resource.")); }}><Plus size={13} /> Add resource link</button></div>
        <div className="section-heading"><div><h2>Linked tasks</h2><p>Work connected to this subject.</p></div><Link href="/app/work" className="section-link">All work</Link></div>
        <div className="surface surface-pad">{subjectTasks.length === 0 ? <p className="helper-text">No tasks linked to this subject.</p> : subjectTasks.slice(0,5).map((task) => <div key={task.id} className="subject-mini-item" style={{ marginBottom: 10 }}><span className="subject-color-dot" style={{ background: subject.color }} /><div><strong>{task.title}</strong><span>{task.due_at ? `Due ${formatDate(task.due_at)}` : task.status.replace("_", " ")}</span></div></div>)}</div>
        <div className="grade-callout" style={{ marginTop: 13 }}><div className="eyebrow">TARGET GRADE</div><div className="grade-callout-value">{subject.target_grade || "Not set"}</div><p>Set or update your target grade from the subject database settings when you are ready.</p></div>
      </aside>
    </div>
    {editOpen && <div className="modal-backdrop"><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="eyebrow">SUBJECT SETTINGS</p><h2>Edit subject</h2></div><button className="icon-button" onClick={() => setEditOpen(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={async (event) => { event.preventDefault(); setSaving(true); setError(null); try { const result = await apiRequest<{ data: Subject }>(`/api/data/subjects/${id}`, { method: "PATCH", body: JSON.stringify({ name: editName, exam_board: editBoard || null, syllabus: editSyllabus || null, target_grade: editTarget || null }) }); setSubject(result.data); setEditOpen(false); window.dispatchEvent(new Event("scholar:data-updated")); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update subject."); } finally { setSaving(false); } }}><label className="field-label">Subject name<input className="text-input" required value={editName} onChange={(event) => setEditName(event.target.value)} /></label><label className="field-label">Exam board<input className="text-input" value={editBoard} onChange={(event) => setEditBoard(event.target.value)} /></label><label className="field-label">Syllabus / description<textarea className="text-input" rows={3} value={editSyllabus} onChange={(event) => setEditSyllabus(event.target.value)} /></label><label className="field-label">Target grade<input className="text-input" value={editTarget} onChange={(event) => setEditTarget(event.target.value)} /></label><div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setEditOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div></form></div></div>}
    {chapterModal && <div className="modal-backdrop"><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="eyebrow">SYLLABUS</p><h2>Add a chapter</h2></div><button className="icon-button" onClick={() => setChapterModal(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={addChapter}><label className="field-label">Chapter title<input className="text-input" autoFocus required value={chapterTitle} onChange={(event) => setChapterTitle(event.target.value)} placeholder="e.g. Algebra and functions" /></label><div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setChapterModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Add chapter"}</button></div></form></div></div>}
    {moduleModal && <div className="modal-backdrop"><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="eyebrow">LEARNING STRUCTURE</p><h2>Add a module</h2></div><button className="icon-button" onClick={() => setModuleModal(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={addModule}><label className="field-label">Module title<input className="text-input" autoFocus required value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="e.g. Completing the square" /></label><label className="field-label">Chapter<select className="text-input" required value={selectedChapter} onChange={(event) => setSelectedChapter(event.target.value)}>{subjectChapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label><div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setModuleModal(false)}>Cancel</button><button className="button button-primary" disabled={saving || !selectedChapter}>{saving ? "Saving…" : "Add module"}</button></div></form></div></div>}
  </>;
}
