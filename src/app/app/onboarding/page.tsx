"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Check } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";

export default function OnboardingPage() {
  const router = useRouter();
  const [level, setLevel] = useState("O Level");
  const [board, setBoard] = useState("Cambridge International");
  const [year, setYear] = useState("2026–2027");
  const [subjectText, setSubjectText] = useState("");
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [dailyMinutes, setDailyMinutes] = useState(120);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      await apiRequest("/api/profile", { method: "PATCH", body: JSON.stringify({ preferences: { academic_level: level, exam_board: board, academic_year: year, preferred_study_minutes: studyMinutes, daily_available_minutes: dailyMinutes, onboarding_completed_at: new Date().toISOString() } }) });
      const names = [...new Set(subjectText.split(/[,\n]/).map((item) => item.trim()).filter(Boolean))];
      for (const name of names.slice(0, 20)) await apiRequest("/api/data/subjects", { method: "POST", body: JSON.stringify({ name, exam_board: board || null }) });
      window.dispatchEvent(new Event("scholar:data-updated")); router.replace("/app"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save onboarding details."); }
    finally { setBusy(false); }
  }

  return <>
    <PageHeader eyebrow="WORKSPACE SETUP" title="Set up your academic space." description="Start with the details that are useful now. You can edit all of this later in settings." />
    <div className="ai-page-card" style={{ maxWidth: 760 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 19 }}><div className="subject-icon"><BookOpen size={17} /></div><div><strong style={{ fontSize: 12 }}>A few starting details</strong><p className="helper-text">Optional fields can be changed later.</p></div></div>
      <form className="form-stack" onSubmit={submit}>
        <div className="form-grid-two"><label className="field-label">Academic level<select className="text-input" value={level} onChange={(event) => setLevel(event.target.value)}><option>Middle school</option><option>O Level</option><option>IGCSE</option><option>A Level</option><option>IB Diploma</option><option>High school</option><option>Undergraduate</option><option>Other</option></select></label><label className="field-label">Exam board<select className="text-input" value={board} onChange={(event) => setBoard(event.target.value)}><option>Cambridge International</option><option>Pearson Edexcel</option><option>OxfordAQA</option><option>International Baccalaureate</option><option>National curriculum</option><option>Other / not applicable</option></select></label></div>
        <label className="field-label">Academic year<input className="text-input" value={year} onChange={(event) => setYear(event.target.value)} placeholder="e.g. 2026–2027" /></label>
        <label className="field-label">Subjects you are studying<textarea className="text-input" rows={3} value={subjectText} onChange={(event) => setSubjectText(event.target.value)} placeholder="Mathematics, Physics, Chemistry…" /><span className="helper-text">Separate subjects with commas or new lines. You can add chapters and modules after setup.</span></label>
        <div className="form-grid-two"><label className="field-label">Preferred focus session<select className="text-input" value={studyMinutes} onChange={(event) => setStudyMinutes(Number(event.target.value))}><option value={15}>15 minutes</option><option value={25}>25 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>60 minutes</option><option value={90}>90 minutes</option></select></label><label className="field-label">Available study time per day<select className="text-input" value={dailyMinutes} onChange={(event) => setDailyMinutes(Number(event.target.value))}><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option><option value={120}>2 hours</option><option value={180}>3 hours</option><option value={240}>4 hours</option></select></label></div>
        {error && <p className="form-error">{error}</p>}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, paddingTop: 8 }}><p className="helper-text"><Check size={11} /> Your workspace will start with only the information you entered.</p><button className="button button-primary" disabled={busy}>{busy ? "Saving workspace…" : "Finish setup"}<ArrowRight size={14} /></button></div>
      </form>
    </div>
  </>;
}
