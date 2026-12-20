"use client";

import { FormEvent, useMemo, useState } from "react";
import { BarChart3, BookOpen, CalendarCheck, Clock3, Plus, Target, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useResource } from "@/hooks/use-resource";
import { apiRequest, formatDate, formatDuration } from "@/lib/api";
import { calculateGradeSummary, calculateScenarioGrade, estimateHistoricalTrend, formatPercent, type AssessmentRecord } from "@/lib/domain/grades";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, StatusPill } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";

interface Subject { id: string; name: string; target_grade: string | null; color: string; }
interface Assessment extends AssessmentRecord { assessment_type: string; }
interface Task { id: string; status: string; due_at: string | null; }
interface Session { id: string; started_at: string; ended_at: string | null; duration_minutes: number | null; subject_id: string | null; }
interface Module { id: string; status: string; subject_id: string; }
interface Goal { id: string; title: string; description: string | null; target_date: string | null; target_value: number | null; current_value: number; unit: string | null; status: string; }

export default function ProgressPage() {
  const subjects = useResource<Subject>("subjects");
  const assessments = useResource<Assessment>("assessments");
  const tasks = useResource<Task>("tasks");
  const sessions = useResource<Session>("study_sessions");
  const modules = useResource<Module>("modules");
  const goals = useResource<Goal>("goals");
  const [addAssessment, setAddAssessment] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [projectionScore, setProjectionScore] = useState(80);
  const [projectionMax, setProjectionMax] = useState(100);
  const [projectionWeight, setProjectionWeight] = useState("");
  const [goalOpen, setGoalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const completedAssessments = assessments.data.filter((item) => item.completed);
  const overallGrade = calculateGradeSummary(completedAssessments);
  const lastSevenDays = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const studyMinutes = sessions.data.filter((item) => item.ended_at && new Date(item.started_at).getTime() >= lastSevenDays).reduce((sum, item) => sum + (item.duration_minutes ?? 0), 0);
  const completedTaskCount = tasks.data.filter((task) => task.status === "completed").length;
  const openTaskCount = tasks.data.filter((task) => task.status !== "completed" && task.status !== "archived").length;
  const moduleCompletion = modules.data.length ? Math.round(modules.data.filter((item) => item.status === "completed").length / modules.data.length * 100) : null;

  const trendData = useMemo(() => [...completedAssessments].filter((item) => item.score !== null && item.max_score !== null && item.max_score > 0).sort((a,b) => new Date(a.assessment_date ?? "1970-01-01").getTime() - new Date(b.assessment_date ?? "1970-01-01").getTime()).map((item) => ({ name: item.assessment_date ? formatDate(item.assessment_date, { month: "short", day: "numeric" }) : item.title.slice(0, 10), percentage: Math.round((item.score! / item.max_score!) * 1000) / 10, title: item.title })), [completedAssessments]);

  const scenarioAssessments = assessments.data.filter((item) => item.subject_id === selectedSubject && item.completed);
  const scenario = calculateScenarioGrade(scenarioAssessments, [{ max_score: projectionMax, projected_score: projectionScore, weight: projectionWeight.trim() ? Number(projectionWeight) : null }]);
  const historical = estimateHistoricalTrend(scenarioAssessments);

  async function addGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(null);
    const form = new FormData(event.currentTarget);
    const scoreText = String(form.get("score") || "");
    const maxText = String(form.get("max_score") || "");
    const score = scoreText ? Number(scoreText) : null;
    const max = maxText ? Number(maxText) : null;
    const complete = form.get("completed") === "on";
    if (complete && (score === null || max === null)) { setError("Enter both score and maximum score before marking an assessment completed."); setSaving(false); return; }
    if ((score !== null && max === null) || (score === null && max !== null)) { setError("Enter both score and maximum score, or leave both blank for an upcoming assessment."); setSaving(false); return; }
    if (score !== null && max !== null && score > max) { setError("Score cannot be greater than the maximum score."); setSaving(false); return; }
    try {
      await apiRequest("/api/data/assessments", { method: "POST", body: JSON.stringify({ subject_id: String(form.get("subject_id")), title: String(form.get("title")), assessment_type: String(form.get("assessment_type")), assessment_date: form.get("assessment_date") ? String(form.get("assessment_date")) : null, score, max_score: max, weight: form.get("weight") ? Number(form.get("weight")) : null, completed: complete, notes: String(form.get("notes") || "") || null }) });
      setAddAssessment(false); await assessments.refresh(); window.dispatchEvent(new Event("scholar:data-updated"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save assessment."); }
    finally { setSaving(false); }
  }

  async function addGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(null);
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/api/data/goals", { method: "POST", body: JSON.stringify({ title: String(form.get("title")), description: String(form.get("description") || "") || null, target_date: form.get("target_date") ? String(form.get("target_date")) : null, target_value: form.get("target_value") ? Number(form.get("target_value")) : null, current_value: 0, unit: String(form.get("unit") || "") || null }) });
      setGoalOpen(false); await goals.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save goal."); }
    finally { setSaving(false); }
  }

  return <>
    <PageHeader eyebrow="ACADEMIC ANALYTICS" title="My progress." description="Separate productivity, learning completion, and assessment performance. Every figure is calculated from saved records." action={<button className="button button-primary" onClick={() => setAddAssessment(true)}><Plus size={14} /> Record assessment</button>} />
    {error && <div className="form-error" style={{ marginBottom: 13 }}>{error}</div>}
    <div className="stats-grid"><StatCard label="Current achieved grade" value={formatPercent(overallGrade.percentage)} foot={overallGrade.method === "weighted" ? "Weighted average" : overallGrade.method === "simple" ? "Simple average · no weights" : overallGrade.method === "simple_incomplete_weights" ? "Simple average · weights incomplete" : "No completed assessments"} icon={<TrendingUp size={14} />} /><StatCard label="Study time · 7 days" value={formatDuration(studyMinutes)} foot="Finished sessions only" icon={<Clock3 size={14} />} /><StatCard label="Task completion" value={tasks.data.length ? `${Math.round(completedTaskCount / tasks.data.length * 100)}%` : "—"} foot={`${completedTaskCount} completed · ${openTaskCount} open`} icon={<CalendarCheck size={14} />} /><StatCard label="Module completion" value={moduleCompletion === null ? "—" : `${moduleCompletion}%`} foot={`${modules.data.filter((item) => item.status === "completed").length} of ${modules.data.length} completed`} icon={<BookOpen size={14} />} /></div>

    <div className="dashboard-grid" style={{ marginTop: 24 }}><section>
      <div className="section-heading" style={{ marginTop: 0 }}><div><h2>Assessment history</h2><p>Completed assessment percentages over time.</p></div><span className="helper-text">{trendData.length} records</span></div>
      <div className="chart-card" style={{ height: 265 }}>{trendData.length < 2 ? <EmptyState title="Not enough assessment history" description="Record at least two completed assessments to see a performance trend." icon={<BarChart3 size={18} />} /> : <><div style={{ height: 205 }}><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}><CartesianGrid strokeDasharray="3 4" stroke="#eeeae2" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 9, fill: "#8f8a80" }} axisLine={false} tickLine={false} /><YAxis domain={[0,100]} tick={{ fontSize: 9, fill: "#8f8a80" }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ border: "1px solid #e7e3da", borderRadius: 7, fontSize: 10 }} formatter={(value) => [`${value}%`, "Score"]} labelFormatter={(label, payload) => payload?.[0]?.payload?.title || label} /><Line type="monotone" dataKey="percentage" stroke="#a83232" strokeWidth={2} dot={{ r: 3, fill: "#a83232", strokeWidth: 0 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div><div className="helper-text">Accessible data table: each assessment and percentage is listed below.</div></>}</div>
      <div className="section-heading"><div><h2>Assessment records</h2><p>Only completed records contribute to achieved grades.</p></div></div>
      <div className="surface">{assessments.data.length === 0 ? <EmptyState title="No assessments recorded" description="Add a test, exam, assignment, or mock result. Upcoming assessments can be saved without a score." icon={<BarChart3 size={18} />} action={<button className="button button-primary" onClick={() => setAddAssessment(true)}><Plus size={13} /> Record assessment</button>} /> : <div className="data-table-wrap" style={{ border: 0 }}><table className="data-table"><thead><tr><th>Assessment</th><th>Subject</th><th>Date</th><th>Score</th><th>Weight</th><th>Status</th></tr></thead><tbody>{assessments.data.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><div className="helper-text">{item.assessment_type}</div></td><td>{subjects.data.find((subject) => subject.id === item.subject_id)?.name ?? "—"}</td><td>{formatDate(item.assessment_date)}</td><td>{item.score !== null && item.max_score ? `${item.score}/${item.max_score} (${(item.score/item.max_score*100).toFixed(1)}%)` : "—"}</td><td>{item.weight ?? "—"}</td><td><StatusPill tone={item.completed ? "green" : "amber"}>{item.completed ? "Completed" : "Upcoming"}</StatusPill></td></tr>)}</tbody></table></div>}</div>
      {trendData.length > 0 && <div className="chart-card" style={{ marginTop: 10 }}><h3>Assessment percentages</h3><div className="data-table-wrap" style={{ border: 0, marginTop: 9 }}><table className="data-table"><thead><tr><th>Assessment</th><th>Date</th><th>Percentage</th></tr></thead><tbody>{trendData.map((item,index) => <tr key={`${item.title}-${index}`}><td>{item.title}</td><td>{item.name}</td><td>{item.percentage.toFixed(1)}%</td></tr>)}</tbody></table></div></div>}
    </section>
    <aside>
      <div className="section-heading" style={{ marginTop: 0 }}><div><h2>Scenario modelling</h2><p>Explore one possible upcoming result.</p></div></div>
      <div className="surface surface-pad"><form className="form-stack" onSubmit={(event) => event.preventDefault()}><label className="field-label">Subject<select className="text-input" value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)}><option value="">Choose a subject</option>{subjects.data.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label><div className="form-grid-two"><label className="field-label">Projected score<input className="text-input" type="number" min="0" max={projectionMax} value={projectionScore} onChange={(event) => setProjectionScore(Number(event.target.value))} /></label><label className="field-label">Maximum score<input className="text-input" type="number" min="1" value={projectionMax} onChange={(event) => setProjectionMax(Math.max(1, Number(event.target.value)))} /></label></div><label className="field-label">Upcoming weight (optional)<input className="text-input" type="number" min="0" step="0.1" value={projectionWeight} onChange={(event) => setProjectionWeight(event.target.value)} placeholder="Leave blank for unweighted" /></label></form><div className="grade-callout" style={{ marginTop: 15 }}><div className="eyebrow">ESTIMATED RESULT</div><div className="grade-callout-value">{formatPercent(scenario.percentage)}</div><p>{scenario.message}</p></div><div style={{ marginTop: 12 }}><div className="eyebrow">HISTORICAL TREND ESTIMATE</div><div style={{ fontFamily: "Georgia,serif", fontSize: 27, marginTop: 5 }}>{formatPercent(historical.percentage)}</div><p className="helper-text">{historical.message}</p></div><p className="helper-text" style={{ marginTop: 12 }}>Both values are estimates, not guarantees. Arithmetic is deterministic; the historical trend is a simple projection from completed assessment percentages only.</p></div>
      <div className="section-heading"><div><h2>Academic goals</h2><p>Targets you have chosen.</p></div><button className="button button-secondary button-small" onClick={() => setGoalOpen(true)}><Plus size={12} /> Add</button></div>
      <div className="surface surface-pad">{goals.data.length === 0 ? <p className="helper-text">Create a goal to track a target you care about.</p> : goals.data.map((goal) => <div key={goal.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><strong style={{ fontSize: 10 }}>{goal.title}</strong><StatusPill tone={goal.status === "completed" ? "green" : "neutral"}>{goal.status}</StatusPill></div>{goal.target_value && <><div className="helper-text" style={{ marginTop: 4 }}>{goal.current_value} / {goal.target_value} {goal.unit}</div><div className="progress-bar" style={{ marginTop: 6 }}><span style={{ width: `${Math.min(100, Math.max(0, goal.current_value / goal.target_value * 100))}%` }} /></div></>}</div>)}</div>
    </aside></div>

    {addAssessment && <div className="modal-backdrop"><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="eyebrow">GRADE TRACKER</p><h2>Record assessment</h2></div><button className="icon-button" onClick={() => setAddAssessment(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={addGrade}><label className="field-label">Assessment name<input className="text-input" name="title" required placeholder="e.g. Mechanics mock" /></label><div className="form-grid-two"><label className="field-label">Subject<select className="text-input" name="subject_id" required><option value="">Choose subject</option>{subjects.data.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label><label className="field-label">Type<select className="text-input" name="assessment_type"><option value="exam">Exam</option><option value="quiz">Quiz</option><option value="assignment">Assignment</option><option value="coursework">Coursework</option><option value="mock">Mock</option><option value="other">Other</option></select></label></div><label className="field-label">Assessment date<input className="text-input" type="date" name="assessment_date" /></label><div className="form-grid-two"><label className="field-label">Score<input className="text-input" type="number" min="0" step="0.01" name="score" placeholder="Leave blank if upcoming" /></label><label className="field-label">Maximum score<input className="text-input" type="number" min="0.01" step="0.01" name="max_score" /></label></div><label className="field-label">Weight (optional)<input className="text-input" type="number" min="0" step="0.1" name="weight" placeholder="Use the same unit across this subject" /></label><label className="field-label" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><input type="checkbox" name="completed" /> This assessment has been completed</label><label className="field-label">Notes<textarea className="text-input" rows={2} name="notes" /></label>{error && <p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setAddAssessment(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save assessment"}</button></div></form></div></div>}
    {goalOpen && <div className="modal-backdrop"><div className="modal-card" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="eyebrow">PERSONAL TARGETS</p><h2>Create a goal</h2></div><button className="icon-button" onClick={() => setGoalOpen(false)} aria-label="Close">×</button></div><form className="form-stack" onSubmit={addGoal}><label className="field-label">Goal title<input className="text-input" required name="title" placeholder="e.g. Finish the syllabus" /></label><label className="field-label">Description<textarea className="text-input" name="description" rows={2} /></label><div className="form-grid-two"><label className="field-label">Target value<input className="text-input" type="number" name="target_value" min="0" step="0.1" /></label><label className="field-label">Unit<input className="text-input" name="unit" placeholder="chapters, hours…" /></label></div><label className="field-label">Target date<input className="text-input" type="date" name="target_date" /></label><div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setGoalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Create goal"}</button></div></form></div></div>}
  </>;
}
