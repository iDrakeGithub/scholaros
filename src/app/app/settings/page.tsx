"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bell, Check, ExternalLink, Eye, LockKeyhole, Palette, UserRound } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/empty-state";

interface SettingsPayload {
  email?: string;
  profile?: { full_name?: string; timezone?: string };
  preferences?: { academic_level?: string; exam_board?: string; academic_year?: string; term_name?: string; preferred_study_minutes?: number; daily_available_minutes?: number; theme?: "light"|"dark"|"system"; accent_color?: string; reduced_motion?: boolean; high_contrast?: boolean; notification_preferences?: Record<string, boolean>; integrations?: Record<string, boolean> };
}

export default function SettingsPage() {
  const [payload, setPayload] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Dhaka");
  const [level, setLevel] = useState("");
  const [board, setBoard] = useState("");
  const [year, setYear] = useState("");
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [dailyMinutes, setDailyMinutes] = useState(120);
  const [theme, setTheme] = useState<"light"|"dark"|"system">("system");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [notifications, setNotifications] = useState({ deadline: true, assessment: true, study: false, recommendations: true });

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      if (!active) return;
      setPayload(data); setName(data.profile?.full_name ?? ""); setTimezone(data.profile?.timezone ?? "Asia/Dhaka");
      setLevel(data.preferences?.academic_level ?? ""); setBoard(data.preferences?.exam_board ?? ""); setYear(data.preferences?.academic_year ?? "");
      setStudyMinutes(data.preferences?.preferred_study_minutes ?? 25); setDailyMinutes(data.preferences?.daily_available_minutes ?? 120);
      setTheme(data.preferences?.theme ?? "system"); setReducedMotion(Boolean(data.preferences?.reduced_motion)); setHighContrast(Boolean(data.preferences?.high_contrast));
      setNotifications({ deadline: data.preferences?.notification_preferences?.deadline ?? true, assessment: data.preferences?.notification_preferences?.assessment ?? true, study: data.preferences?.notification_preferences?.study ?? false, recommendations: data.preferences?.notification_preferences?.recommendations ?? true });
    }).catch(() => setError("Unable to load account settings.")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setMessage(null); setError(null);
    try {
      await apiRequest("/api/profile", { method: "PATCH", body: JSON.stringify({ profile: { full_name: name, timezone }, preferences: { academic_level: level || null, exam_board: board || null, academic_year: year || null, preferred_study_minutes: studyMinutes, daily_available_minutes: dailyMinutes, theme, reduced_motion: reducedMotion, high_contrast: highContrast, notification_preferences: notifications } }) });
      setMessage("Your settings have been saved."); window.dispatchEvent(new Event("scholar:data-updated"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save settings."); }
    finally { setSaving(false); }
  }

  function toggle<T extends string>(key: T, current: Record<T, boolean>, setter: (value: Record<T, boolean>) => void) {
    setter({ ...current, [key]: !current[key] });
  }

  if (loading) return <div className="surface empty-state">Loading settings…</div>;
  return <>
    <PageHeader eyebrow="YOUR ACCOUNT" title="Settings." description="Personalize your academic workspace, accessibility, and study preferences." action={<StatusPill tone="green">Account settings</StatusPill>} />
    <form onSubmit={save}>
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections"><a href="#profile" className="active"><UserRound size={14} /> Profile</a><a href="#academic"><BookIcon /> Academic</a><a href="#appearance"><Palette size={14} /> Appearance</a><a href="#notifications"><Bell size={14} /> Notifications</a><a href="#integrations"><ExternalLink size={14} /> Integrations</a><a href="#privacy"><LockKeyhole size={14} /> Privacy</a></nav>
        <div>
          <section className="settings-section" id="profile"><h3>Profile</h3><p>Personal details associated with your account.</p><div className="settings-fields"><label className="field-label">Display name<input className="text-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} /></label><label className="field-label">Email address<input className="text-input" value={payload?.email ?? ""} disabled /></label><label className="field-label">Timezone<input className="text-input" value={timezone} onChange={(event) => setTimezone(event.target.value)} /></label></div></section>
          <section className="settings-section" id="academic"><h3>Academic preferences</h3><p>Used as context for your workspace and AI assistance.</p><div className="settings-fields"><label className="field-label">Academic level<input className="text-input" value={level} onChange={(event) => setLevel(event.target.value)} placeholder="e.g. O Level" /></label><label className="field-label">Exam board<input className="text-input" value={board} onChange={(event) => setBoard(event.target.value)} placeholder="e.g. Cambridge International" /></label><label className="field-label">Academic year<input className="text-input" value={year} onChange={(event) => setYear(event.target.value)} /></label><label className="field-label">Preferred study duration<select className="text-input" value={studyMinutes} onChange={(event) => setStudyMinutes(Number(event.target.value))}><option value={15}>15 minutes</option><option value={25}>25 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>60 minutes</option><option value={90}>90 minutes</option></select></label><label className="field-label">Daily study availability<select className="text-input" value={dailyMinutes} onChange={(event) => setDailyMinutes(Number(event.target.value))}><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option><option value={120}>2 hours</option><option value={180}>3 hours</option><option value={240}>4 hours</option></select></label></div></section>
          <section className="settings-section" id="appearance"><h3>Appearance and accessibility</h3><p>Keep the interface comfortable and readable.</p><div className="settings-fields"><label className="field-label">Theme<select className="text-input" value={theme} onChange={(event) => setTheme(event.target.value as "light"|"dark"|"system")}><option value="system">System preference</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div><div style={{ marginTop: 14 }}><ToggleRow title="Reduced motion" description="Reduce non-essential animation and transitions." value={reducedMotion} onChange={() => setReducedMotion(!reducedMotion)} /><ToggleRow title="Higher contrast" description="Increase the contrast of interface dividers and controls." value={highContrast} onChange={() => setHighContrast(!highContrast)} /></div></section>
          <section className="settings-section" id="notifications"><h3>Notification preferences</h3><p>These are saved preferences only. Outbound email or push delivery is not configured in this build.</p><ToggleRow title="Deadline reminders" description="Keep deadline reminders enabled in your preferences." value={notifications.deadline} onChange={() => toggle("deadline", notifications, setNotifications)} /><ToggleRow title="Assessment reminders" description="Keep exam and assessment reminders enabled." value={notifications.assessment} onChange={() => toggle("assessment", notifications, setNotifications)} /><ToggleRow title="Study reminders" description="Allow study-session reminders in your preferences." value={notifications.study} onChange={() => toggle("study", notifications, setNotifications)} /><ToggleRow title="AI recommendations" description="Allow recommendations to appear in the workspace." value={notifications.recommendations} onChange={() => toggle("recommendations", notifications, setNotifications)} /></section>
          <section className="settings-section" id="integrations"><h3>External resources and integrations</h3><p>These services are not synchronized. Add resource links from a subject workspace until a supported OAuth/API integration is configured.</p><div className="toggle-row"><div className="toggle-copy"><strong>Google Classroom</strong><span>Link-only workflow · no sync active</span></div><StatusPill>Not connected</StatusPill></div><div className="toggle-row"><div className="toggle-copy"><strong>Obsidian / ZNotes</strong><span>Save vault or resource URLs in a subject</span></div><StatusPill>Link support</StatusPill></div><div className="toggle-row"><div className="toggle-copy"><strong>AI provider</strong><span>Configured on the server using environment variables</span></div><StatusPill>Server setting</StatusPill></div></section>
          <section className="settings-section" id="privacy"><h3>Privacy and security</h3><p>Your records are scoped to your authenticated account using database row-level security. Uploaded past papers are stored in a private bucket.</p><div className="toggle-row"><div className="toggle-copy"><strong>Account email</strong><span>{payload?.email || "Unavailable"}</span></div><StatusPill tone="green">Authenticated</StatusPill></div><div className="toggle-row"><div className="toggle-copy"><strong>Data export and account deletion</strong><span>Self-service export/deletion controls are not included in this release.</span></div><StatusPill tone="amber">Not implemented</StatusPill></div></section>
          {error && <p className="form-error">{error}</p>}{message && <p className="auth-message"><Check size={13} style={{ display: "inline", marginRight: 6 }} />{message}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="button button-primary" disabled={saving}>{saving ? "Saving settings…" : "Save settings"}</button></div>
        </div>
      </div>
    </form>
  </>;
}

function ToggleRow({ title, description, value, onChange }: { title: string; description: string; value: boolean; onChange: () => void }) {
  return <div className="toggle-row"><div className="toggle-copy"><strong>{title}</strong><span>{description}</span></div><button className="toggle" type="button" aria-label={title} aria-pressed={value} onClick={onChange}><span /></button></div>;
}

function BookIcon() { return <Eye size={14} />; }
