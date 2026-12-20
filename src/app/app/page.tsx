"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowUpRight, BookOpen, CalendarClock, Check, Clock3, ListTodo, Plus } from "lucide-react";
import { useResource } from "@/hooks/use-resource";
import { formatDate, formatDuration, apiRequest } from "@/lib/api";
import { isOverdue } from "@/lib/domain/tasks";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, PrimaryButton, StatusPill } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";

interface Subject { id: string; name: string; color: string; target_grade: string | null; }
interface Task { id: string; title: string; status: "not_started" | "in_progress" | "completed" | "archived"; due_at: string | null; priority: string; subject_id: string | null; }
interface Assessment { id: string; title: string; assessment_date: string | null; subject_id: string; completed: boolean; }
interface Session { id: string; started_at: string; ended_at: string | null; duration_minutes: number | null; }
interface Goal { id: string; title: string; target_value: number | null; current_value: number; unit: string | null; status: string; }

export default function DashboardPage() {
  const subjects = useResource<Subject>("subjects");
  const tasks = useResource<Task>("tasks");
  const assessments = useResource<Assessment>("assessments");
  const sessions = useResource<Session>("study_sessions");
  const goals = useResource<Goal>("goals");
  const loading = subjects.loading || tasks.loading || assessments.loading || sessions.loading;

  const summary = useMemo(() => {
    const openTasks = tasks.data.filter((task) => task.status !== "completed" && task.status !== "archived");
    const upcomingTasks = openTasks.filter((task) => task.due_at).sort((a,b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime());
    const overdue = openTasks.filter((task) => isOverdue(task));
    const upcomingExams = assessments.data.filter((item) => !item.completed && item.assessment_date && new Date(`${item.assessment_date}T23:59:59`).getTime() >= Date.now()).sort((a,b) => new Date(a.assessment_date!).getTime() - new Date(b.assessment_date!).getTime());
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const minutes = sessions.data.filter((session) => session.ended_at && new Date(session.started_at).getTime() >= sevenDaysAgo).reduce((sum, session) => sum + (session.duration_minutes ?? 0), 0);
    return { openTasks, upcomingTasks, overdue, upcomingExams, minutes, completed: tasks.data.filter((task) => task.status === "completed").length };
  }, [tasks.data, assessments.data, sessions.data]);

  async function completeTask(task: Task) {
    try { await apiRequest(`/api/data/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }); window.dispatchEvent(new Event("scholar:data-updated")); }
    catch { /* the page keeps its last verified data; the user can retry */ }
  }

  const hasSetup = subjects.data.length > 0;
  return <>
    <PageHeader eyebrow="YOUR ACADEMIC WORKSPACE" title="A clearer view of today." description="Your subjects, upcoming work, and learning activity — all drawn from your saved records." action={<Link href="/app/work" className="button button-secondary">View all work <ArrowUpRight size={14} /></Link>} />
    {!hasSetup && !loading && <div className="surface surface-pad" style={{ marginBottom: 17 }}><EmptyState title="Start with your first subject" description="Add the subjects you are studying. Your deadlines, modules, assessments, and progress will appear here as you build your workspace." icon={<BookOpen size={18} />} action={<Link className="button button-primary" href="/app/onboarding"><Plus size={14} /> Set up my workspace</Link>} /></div>}

    <div className="stats-grid">
      <StatCard label="Open tasks" value={loading ? "—" : summary.openTasks.length} foot={`${summary.overdue.length} overdue`} icon={<ListTodo size={14} />} />
      <StatCard label="Upcoming assessments" value={loading ? "—" : summary.upcomingExams.length} foot="Not yet marked complete" icon={<CalendarClock size={14} />} />
      <StatCard label="Study time · 7 days" value={loading ? "—" : formatDuration(summary.minutes)} foot="From finished study sessions" icon={<Clock3 size={14} />} />
      <StatCard label="Tasks completed" value={loading ? "—" : summary.completed} foot="Saved as completed" icon={<Check size={14} />} />
    </div>

    <div className="dashboard-grid" style={{ marginTop: 25 }}>
      <section>
        <div className="section-heading"><div><h2>Today's priorities</h2><p>Open work sorted by due date.</p></div><Link href="/app/work" className="section-link">All tasks <ArrowUpRight size={11} /></Link></div>
        <div className="surface">
          {loading ? <div className="empty-state"><p>Loading your records…</p></div> : summary.openTasks.length === 0 ? <EmptyState title="Nothing on your task list" description="Create a task when you have something to work on. It will show up here and in your calendar." action={<Link href="/app/work" className="button button-secondary"><Plus size={13} /> Add a task</Link>} /> : <div className="task-list">
            {summary.openTasks.slice(0,6).map((task) => <div className="task-list-row" key={task.id}><button className="task-check" aria-label={`Complete ${task.title}`} onClick={() => completeTask(task)}><Check size={11} /></button><div className="task-row-copy"><strong>{task.title}</strong><span>{subjects.data.find((subject) => subject.id === task.subject_id)?.name ?? "No subject"}</span></div><div className="task-row-date">{task.due_at ? formatDate(task.due_at) : "No due date"}</div><StatusPill tone={task.priority === "urgent" || task.priority === "high" ? "red" : task.priority === "medium" ? "amber" : "muted"}>{task.priority}</StatusPill></div>)}
          </div>}
        </div>

        <div className="section-heading"><div><h2>Upcoming assessments</h2><p>Dates you have recorded.</p></div><Link href="/app/progress" className="section-link">Grade tracker <ArrowUpRight size={11} /></Link></div>
        <div className="surface">
          {summary.upcomingExams.length === 0 ? <div className="empty-state" style={{ minHeight: 128 }}><p>No upcoming assessments saved yet.</p><Link href="/app/progress" className="section-link">Add an assessment <ArrowUpRight size={11} /></Link></div> : summary.upcomingExams.slice(0,4).map((assessment) => <div className="task-list-row" key={assessment.id}><span className="subject-color-dot" style={{ background: "#a83232" }} /><div className="task-row-copy"><strong>{assessment.title}</strong><span>{subjects.data.find((subject) => subject.id === assessment.subject_id)?.name ?? "Subject"}</span></div><div className="task-row-date">{formatDate(assessment.assessment_date)}</div></div>)}
        </div>
      </section>

      <aside>
        <div className="section-heading" style={{ marginTop: 27 }}><div><h2>Your subjects</h2><p>{subjects.data.length} in your workspace</p></div><Link href="/app/subjects" className="section-link">View all</Link></div>
        <div className="surface surface-pad">
          {subjects.data.length === 0 ? <div className="helper-text">Your subjects will appear here once added.</div> : <div className="subject-mini-list">{subjects.data.slice(0,7).map((subject) => <Link className="subject-mini-item" href={`/app/subjects/${subject.id}`} key={subject.id}><i className="subject-color-dot" style={{ background: subject.color || "#a83232" }} /><div><strong>{subject.name}</strong><span>{subject.target_grade ? `Target ${subject.target_grade}` : "No target grade set"}</span></div><span className="subject-mini-count">↗</span></Link>)}</div>}
          <Link href="/app/subjects" className="button button-secondary button-full" style={{ marginTop: 18 }}><Plus size={13} /> Add or manage subjects</Link>
        </div>

        <div className="section-heading"><div><h2>Academic goals</h2><p>Progress you have recorded.</p></div><Link href="/app/progress" className="section-link">Manage</Link></div>
        <div className="surface surface-pad">
          {goals.data.filter((goal) => goal.status === "active").length === 0 ? <p className="helper-text">No active goals yet. Add one when you know what you are working towards.</p> : goals.data.filter((goal) => goal.status === "active").slice(0,3).map((goal) => {
            const value = goal.target_value && goal.target_value > 0 ? Math.min(100, Math.max(0, goal.current_value / goal.target_value * 100)) : 0;
            return <div key={goal.id} style={{ marginBottom: 15 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 10 }}><strong>{goal.title}</strong><span style={{ color: "#8d897f" }}>{goal.target_value ? `${Math.round(value)}%` : "No target"}</span></div><div className="progress-bar" style={{ marginTop: 8 }}><span style={{ width: `${value}%` }} /></div></div>;
          })}
        </div>
      </aside>
    </div>
  </>;
}
