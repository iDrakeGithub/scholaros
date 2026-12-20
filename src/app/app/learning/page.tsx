"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, CheckCircle2, FileText, GraduationCap, RefreshCcw, Sparkles, Upload, XCircle } from "lucide-react";
import { useResource } from "@/hooks/use-resource";
import { apiRequest, formatDate, formatDuration } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, StatusPill } from "@/components/ui/empty-state";

interface Subject { id: string; name: string; }
interface Chapter { id: string; title: string; subject_id: string; }
interface Module { id: string; title: string; subject_id: string; chapter_id: string; status: string; difficulty: string; summary: string | null; notes: string | null; confidence: number | null; }
interface Attempt { id: string; title: string; subject_id: string | null; score_percent: number; correct_answers: number; total_questions: number; completed_at: string; }
interface Mistake { id: string; question_text: string; topic: string | null; error_category: string; corrected: boolean; explanation: string | null; created_at: string; }
interface Paper { id: string; original_name: string; page_count: number | null; extraction_status: string; extraction_error: string | null; created_at: string; }
interface ExtractedQuestion { id: string; paper_document_id: string; question_number: string | null; question_text: string; topic: string | null; marks: number | null; source_page: number | null; extraction_confidence: number | null; extraction_status: "review_required"|"accepted"|"rejected"; }
type Question = { id: string; question_text: string; options: string[]; topic: string | null; difficulty: string };
type Feedback = { question_id: string; is_correct: boolean; correct_answer: string; explanation: string };

type Tab = "modules" | "quiz" | "papers" | "mistakes";

export default function LearningPage() {
  const subjects = useResource<Subject>("subjects");
  const chapters = useResource<Chapter>("chapters");
  const modules = useResource<Module>("modules");
  const attempts = useResource<Attempt>("quiz_attempts");
  const mistakes = useResource<Mistake>("mistake_records");
  const papers = useResource<Paper>("paper_documents");
  const extracted = useResource<ExtractedQuestion>("extracted_questions");
  const [tab, setTab] = useState<Tab>("modules");
  const [subjectId, setSubjectId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Feedback[] | null>(null);
  const [quizSaving, setQuizSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [paperSubject, setPaperSubject] = useState("");

  const filteredModules = useMemo(() => modules.data.filter((module) => !subjectId || module.subject_id === subjectId), [modules.data, subjectId]);
  const incompleteMistakes = mistakes.data.filter((mistake) => !mistake.corrected);
  const generatedCount = questions.length;

  async function generateQuiz(event: FormEvent) {
    event.preventDefault(); setGenerating(true); setError(null); setFeedback(null); setQuestions([]); setAnswers({});
    try {
      const result = await apiRequest<{ title: string; questions: Question[] }>("/api/quiz/generate", { method: "POST", body: JSON.stringify({ subject_id: subjectId, module_id: moduleId || undefined, topic: topic || undefined, difficulty, count }) });
      setQuizTitle(result.title); setQuestions(result.questions);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Quiz generation is unavailable."); }
    finally { setGenerating(false); }
  }

  async function submitQuiz() {
    if (!subjectId || !questions.length) return;
    setQuizSaving(true); setError(null);
    try {
      const result = await apiRequest<{ data: Attempt; answerDetails: Feedback[] }>("/api/quiz/attempt", { method: "POST", body: JSON.stringify({ title: quizTitle, subject_id: subjectId, module_id: moduleId || null, difficulty, answers: questions.map((question) => ({ question_id: question.id, selected_answer: answers[question.id] ?? "" })) }) });
      setFeedback(result.answerDetails); await attempts.refresh(); await mistakes.refresh(); window.dispatchEvent(new Event("scholar:data-updated"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this attempt."); }
    finally { setQuizSaving(false); }
  }

  async function uploadPaper(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setUploading(true); setError(null); setUploadMessage(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (paperSubject) form.set("subject_id", paperSubject);
    try {
      const response = await fetch("/api/papers", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to upload the PDF.");
      setUploadMessage(`${payload.data.original_name} uploaded. ${payload.extractedCharacters} characters extracted; inspect the result before using it.`);
      formElement.reset(); setPaperSubject(""); await papers.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed."); }
    finally { setUploading(false); }
  }

  async function analyzePaper(paper: Paper) {
    setError(null); setUploadMessage(null);
    try {
      const result = await apiRequest<{ data: ExtractedQuestion[]; count: number; truncated: boolean }>(`/api/papers/${paper.id}/analyze`, { method: "POST" });
      setUploadMessage(`${result.count} questions identified from ${paper.original_name}. All are marked for review${result.truncated ? "; the extracted text was truncated for analysis" : ""}.`);
      await extracted.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to identify questions."); }
  }

  async function reviewExtracted(question: ExtractedQuestion, extraction_status: "accepted"|"rejected") {
    try { await apiRequest(`/api/data/extracted_questions/${question.id}`, { method: "PATCH", body: JSON.stringify({ extraction_status }) }); await extracted.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update extracted question."); }
  }

  async function markCorrected(mistake: Mistake) {
    try { await apiRequest(`/api/data/mistake_records/${mistake.id}`, { method: "PATCH", body: JSON.stringify({ corrected: true, corrected_at: new Date().toISOString() }) }); await mistakes.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update mistake."); }
  }

  async function toggleModule(module: Module) {
    try { await apiRequest(`/api/data/modules/${module.id}`, { method: "PATCH", body: JSON.stringify({ status: module.status === "completed" ? "not_started" : "completed" }) }); await modules.refresh(); window.dispatchEvent(new Event("scholar:data-updated")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update module."); }
  }

  const tabs: Array<{ key: Tab; label: string }> = [{ key: "modules", label: "Modules" }, { key: "quiz", label: "Quiz centre" }, { key: "papers", label: "Past papers" }, { key: "mistakes", label: "Mistake tracker" }];

  return <>
    <PageHeader eyebrow="FOCUSED LEARNING" title="My learning." description="Build your syllabus, practise retrieval, keep source documents, and review the mistakes worth revisiting." action={<StatusPill tone="green">Learning records are saved</StatusPill>} />
    <div className="view-switch" style={{ marginBottom: 16 }}>{tabs.map((item) => <button key={item.key} className={tab === item.key ? "active" : ""} onClick={() => { setTab(item.key); setError(null); }}>{item.label}{item.key === "mistakes" && incompleteMistakes.length > 0 ? ` · ${incompleteMistakes.length}` : ""}</button>)}</div>
    {error && <div className="form-error" style={{ marginBottom: 13 }}>{error}</div>}

    {tab === "modules" && <div className="learning-layout">
      <section><div className="section-heading" style={{ marginTop: 0 }}><div><h2>Learning modules</h2><p>Subject → chapter → module.</p></div><span className="helper-text">{modules.data.length} modules</span></div><div className="surface">{modules.loading ? <div className="empty-state">Loading modules…</div> : modules.data.length === 0 ? <EmptyState title="No modules to revise" description="Create subjects, chapters, and modules first. Each module can hold the material you want to review." icon={<BookOpen size={18} />} action={<Link className="button button-secondary" href="/app/subjects">Open subjects</Link>} /> : modules.data.map((module) => <div className="learning-module" key={module.id}><button className={`task-check ${module.status === "completed" ? "checked" : ""}`} onClick={() => toggleModule(module)} aria-label="Toggle module completion">{module.status === "completed" && <Check size={11} />}</button><div className="learning-module-copy"><strong>{module.title}</strong><span>{subjects.data.find((subject) => subject.id === module.subject_id)?.name || "Subject"} · {chapters.data.find((chapter) => chapter.id === module.chapter_id)?.title || "Chapter"}</span></div><StatusPill tone={module.status === "completed" ? "green" : "neutral"}>{module.status.replace("_", " ")}</StatusPill></div>)}</div></section>
      <aside><div className="revision-card"><p className="eyebrow">ACTIVE RECALL</p><h3>Revise with intention.</h3><p>Choose a subject or module, generate a short quiz, and save every answer. Incorrect responses are kept in your mistake tracker so you can return to them.</p><button className="button" onClick={() => setTab("quiz")}>Open quiz centre <Sparkles size={13} /></button></div><div className="section-heading"><div><h2>Recent attempts</h2><p>Saved quiz performance.</p></div></div><div className="surface surface-pad">{attempts.data.length === 0 ? <p className="helper-text">Your quiz attempts will appear here.</p> : attempts.data.slice(0,5).map((attempt) => <div key={attempt.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--line)" }}><div><strong style={{ display: "block", fontSize: 10 }}>{attempt.title}</strong><span className="helper-text">{formatDate(attempt.completed_at)}</span></div><StatusPill tone={attempt.score_percent >= 70 ? "green" : "amber"}>{attempt.score_percent.toFixed(0)}%</StatusPill></div>)}</div></aside>
    </div>}

    {tab === "quiz" && <div className="learning-layout"><section><div className="surface surface-pad"><div className="section-heading" style={{ marginTop: 0 }}><div><h2>Generate a quiz</h2><p>Original practice questions generated from your chosen topic.</p></div><Sparkles size={17} color="#a83232" /></div><form className="form-stack" onSubmit={generateQuiz}><label className="field-label">Subject<select className="text-input" required value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setModuleId(""); }}><option value="">Choose a subject</option>{subjects.data.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label><label className="field-label">Module (optional)<select className="text-input" value={moduleId} onChange={(event) => setModuleId(event.target.value)}><option value="">Any module in this subject</option>{filteredModules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}</select></label><label className="field-label">Topic (optional)<input className="text-input" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Trigonometric identities" /></label><div className="form-grid-two"><label className="field-label">Difficulty<select className="text-input" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label><label className="field-label">Question count<select className="text-input" value={count} onChange={(event) => setCount(Number(event.target.value))}><option value={3}>3 questions</option><option value={5}>5 questions</option><option value={10}>10 questions</option><option value={15}>15 questions</option></select></label></div><button className="button button-primary" disabled={generating || !subjectId}><Sparkles size={14} />{generating ? "Generating questions…" : "Generate quiz"}</button><p className="helper-text">Requires an AI provider in server environment variables. Generated questions are stored in your question bank.</p></form></div></section><aside><div className="surface surface-pad"><h3 style={{ margin: "0 0 9px", fontSize: 12 }}>How quiz tracking works</h3><p className="helper-text">Each generated question is saved to your account. When you submit, the server evaluates your selected answers against the saved answer key, stores the attempt, and adds incorrect answers to your mistake tracker.</p><div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}><span className="stat-icon"><CheckCircle2 size={14} /></span><span className="helper-text">Saved quiz attempts: {attempts.data.length}</span></div><div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}><span className="stat-icon"><RefreshCcw size={14} /></span><span className="helper-text">Unreviewed mistakes: {incompleteMistakes.length}</span></div></div></aside>
      {questions.length > 0 && <section className="surface surface-pad" style={{ gridColumn: "1/-1" }}><div className="section-heading" style={{ marginTop: 0 }}><div><p className="eyebrow">PRACTICE SET</p><h2>{quizTitle}</h2><p>Choose one answer for each question, then submit to save your attempt.</p></div><StatusPill>{generatedCount} questions</StatusPill></div>{questions.map((question, index) => <div key={question.id} style={{ padding: "17px 0", borderTop: "1px solid var(--line)" }}><p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 700 }}>{index + 1}. {question.question_text}</p><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 7 }}>{question.options.map((option) => <label key={option} style={{ minHeight: 34, padding: "8px 10px", display: "flex", alignItems: "center", gap: 8, background: answers[question.id] === option ? "#f8eeec" : "#faf9f6", border: `1px solid ${answers[question.id] === option ? "#d8aaa5" : "var(--line)"}`, borderRadius: 6, fontSize: 10, cursor: "pointer" }}><input type="radio" name={question.id} value={option} checked={answers[question.id] === option} onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))} />{option}</label>)}</div>{feedback && <div style={{ marginTop: 10, padding: 11, background: feedback.find((item) => item.question_id === question.id)?.is_correct ? "#eef4ef" : "#fbefed", borderRadius: 6 }}><div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700 }}>{feedback.find((item) => item.question_id === question.id)?.is_correct ? <CheckCircle2 size={13} color="#47765b" /> : <XCircle size={13} color="#a83232" />}{feedback.find((item) => item.question_id === question.id)?.is_correct ? "Correct" : `Correct answer: ${feedback.find((item) => item.question_id === question.id)?.correct_answer}`}</div><p className="helper-text" style={{ margin: "5px 0 0" }}>{feedback.find((item) => item.question_id === question.id)?.explanation}</p></div>}</div>)}{feedback ? <div className="grade-callout"><div className="eyebrow">ATTEMPT RESULT</div><div className="grade-callout-value">{feedback.filter((item) => item.is_correct).length}/{feedback.length}</div><p>Saved to your learning history. Incorrect answers have been added to the mistake tracker.</p><button className="button button-secondary button-small" style={{ marginTop: 11 }} onClick={() => { setQuestions([]); setFeedback(null); setAnswers({}); }}>Create another quiz</button></div> : <button className="button button-primary" disabled={quizSaving || Object.keys(answers).length !== questions.length} onClick={submitQuiz}>{quizSaving ? "Saving attempt…" : "Submit answers"}</button>}</section>}
    </div>}

    {tab === "papers" && <div className="learning-layout"><section><div className="surface surface-pad"><div className="section-heading" style={{ marginTop: 0 }}><div><h2>Past-paper library</h2><p>Upload a PDF you are authorized to use.</p></div><Upload size={17} color="#a83232" /></div><form className="form-stack" onSubmit={uploadPaper}><label className="field-label">PDF document<input className="text-input" type="file" name="file" accept="application/pdf,.pdf" required /></label><label className="field-label">Subject (optional)<select className="text-input" value={paperSubject} onChange={(event) => setPaperSubject(event.target.value)}><option value="">Unassigned</option>{subjects.data.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label><button className="button button-primary" disabled={uploading}><Upload size={14} />{uploading ? "Uploading and extracting…" : "Upload paper"}</button><p className="helper-text">PDF only · maximum 15 MB · stored in a private bucket. Image-only scans require OCR and will be flagged for manual review.</p></form>{uploadMessage && <div className="auth-message" style={{ marginTop: 12 }}>{uploadMessage}</div>}</div></section><aside><div className="surface surface-pad"><h3 style={{ margin: "0 0 7px", fontSize: 12 }}>Document provenance</h3><p className="helper-text">Uploaded files keep their original filename, upload date, page count, and extraction state. Extracted text is not automatically treated as verified question content.</p></div></aside><section style={{ gridColumn: "1/-1" }}><div className="section-heading" style={{ marginTop: 0 }}><div><h2>Your documents</h2><p>{papers.data.length} uploaded PDFs</p></div></div><div className="surface">{papers.data.length === 0 ? <EmptyState title="No past papers uploaded" description="Upload a PDF to start building your private document library." icon={<FileText size={18} />} /> : <div className="data-table-wrap" style={{ border: 0 }}><table className="data-table"><thead><tr><th>Document</th><th>Pages</th><th>Uploaded</th><th>Extraction status</th><th /></tr></thead><tbody>{papers.data.map((paper) => <tr key={paper.id}><td><strong>{paper.original_name}</strong>{paper.extraction_error && <div className="helper-text">{paper.extraction_error}</div>}</td><td>{paper.page_count ?? "—"}</td><td>{formatDate(paper.created_at)}</td><td><StatusPill tone={paper.extraction_status === "complete" ? "green" : paper.extraction_status === "failed" ? "red" : "amber"}>{paper.extraction_status.replace("_", " ")}</StatusPill></td><td><div className="row-actions"><a className="button button-secondary button-small" href={`/api/papers/${paper.id}/download`} target="_blank" rel="noreferrer">Open PDF</a><button className="button button-secondary button-small" onClick={() => analyzePaper(paper)}>Identify questions</button></div></td></tr>)}</tbody></table></div>}</div></section><section style={{ gridColumn: "1/-1" }}><div className="section-heading"><div><h2>Extracted questions for review</h2><p>AI-assisted identification only. Check the original document before accepting.</p></div><StatusPill>{extracted.data.filter((item) => item.extraction_status === "review_required").length} awaiting review</StatusPill></div><div className="surface">{extracted.data.length === 0 ? <EmptyState title="No questions extracted" description="Upload a PDF, then use Identify questions. Questions are saved with source document references and a confidence score." icon={<FileText size={18} />} /> : <div className="data-table-wrap" style={{ border: 0 }}><table className="data-table"><thead><tr><th>Question</th><th>Topic</th><th>Source</th><th>Confidence</th><th>Status</th><th /></tr></thead><tbody>{extracted.data.map((question) => <tr key={question.id}><td style={{ maxWidth: 420 }}><strong>{question.question_number ? `${question.question_number}. ` : ""}{question.question_text}</strong></td><td>{question.topic ?? "Unclassified"}</td><td>{papers.data.find((paper) => paper.id === question.paper_document_id)?.original_name ?? "Paper"}{question.source_page ? ` · p.${question.source_page}` : ""}</td><td>{question.extraction_confidence === null ? "—" : `${Math.round(question.extraction_confidence * 100)}%`}</td><td><StatusPill tone={question.extraction_status === "accepted" ? "green" : question.extraction_status === "rejected" ? "red" : "amber"}>{question.extraction_status.replace("_", " ")}</StatusPill></td><td>{question.extraction_status === "review_required" && <div className="row-actions"><button className="button button-secondary button-small" onClick={() => reviewExtracted(question, "accepted")}>Accept</button><button className="button button-quiet button-small" onClick={() => reviewExtracted(question, "rejected")}>Reject</button></div>}</td></tr>)}</tbody></table></div>}</div></section></div>}

    {tab === "mistakes" && <section><div className="section-heading" style={{ marginTop: 0 }}><div><h2>Mistake tracker</h2><p>Incorrect quiz answers, linked to their topic and explanation.</p></div><StatusPill tone={incompleteMistakes.length ? "amber" : "green"}>{incompleteMistakes.length} to revisit</StatusPill></div><div className="surface">{mistakes.loading ? <div className="empty-state">Loading mistakes…</div> : mistakes.data.length === 0 ? <EmptyState title="No mistakes saved yet" description="Submit a generated quiz. Incorrect answers will appear here with their explanation and topic." icon={<CheckCircle2 size={18} />} /> : <div className="data-table-wrap" style={{ border: 0 }}><table className="data-table"><thead><tr><th>Question</th><th>Topic</th><th>Logged</th><th>Status</th><th /></tr></thead><tbody>{mistakes.data.map((mistake) => <tr key={mistake.id}><td style={{ maxWidth: 420 }}><strong>{mistake.question_text}</strong>{mistake.explanation && <div className="helper-text" style={{ marginTop: 4 }}>{mistake.explanation}</div>}</td><td>{mistake.topic ?? "Unclassified"}</td><td>{formatDate(mistake.created_at)}</td><td><StatusPill tone={mistake.corrected ? "green" : "amber"}>{mistake.corrected ? "Reviewed" : "Needs review"}</StatusPill></td><td>{!mistake.corrected && <button className="button button-secondary button-small" onClick={() => markCorrected(mistake)}>Mark reviewed</button>}</td></tr>)}</tbody></table></div>}</div></section>}
  </>;
}
