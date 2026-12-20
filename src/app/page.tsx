import Link from "next/link";
import { ArrowUpRight, BookOpen, BrainCircuit, CalendarDays, ChartNoAxesCombined, CheckCircle2, Layers3, LockKeyhole, Sparkles } from "lucide-react";

export default function LandingPage() {
  return <div className="public-shell">
    <nav className="public-nav">
      <Link href="/" className="public-brand"><span className="brand-mark">S</span><span>scholar<span>OS</span></span></Link>
      <div className="public-nav-links"><a href="#workspace">Workspace</a><a href="#intelligence">Learning intelligence</a><a href="#principles">Principles</a></div>
      <div className="public-nav-actions"><Link href="/login">Log in</Link><Link href="/register" className="button button-primary">Create workspace <ArrowUpRight size={14} /></Link></div>
    </nav>

    <main>
      <section className="public-hero">
        <div>
          <span className="hero-kicker">A more deliberate way to learn</span>
          <h1>Your academic life, <em>in one place.</em></h1>
          <p className="hero-copy">A connected workspace for the subjects you study, the work you have to do, and the progress you are actually making.</p>
          <div className="hero-actions"><Link href="/register" className="button button-primary">Build your workspace <ArrowUpRight size={15} /></Link><a href="#workspace" className="button button-secondary">Explore the approach</a></div>
          <div className="hero-note"><span /> Designed around clarity, not constant notifications.</div>
        </div>
        <div className="hero-preview-wrap" aria-label="Illustrative preview of the academic dashboard">
          <div className="hero-preview">
            <div className="preview-top"><span className="preview-brand">scholar<b>OS</b></span><span>Academic workspace · Overview</span><span>◉</span></div>
            <div className="preview-body">
              <div className="preview-date">MONDAY · YOUR WORKSPACE</div><div className="preview-title">A clearer view of the week.</div>
              <div className="preview-stats"><div className="preview-stat"><span>Open tasks</span><strong>—</strong></div><div className="preview-stat"><span>Assessments</span><strong>—</strong></div><div className="preview-stat"><span>Study time</span><strong>—</strong></div></div>
              <div className="preview-lower"><div className="preview-panel"><h4>Today’s priorities</h4><div className="preview-task"><i className="preview-check" /> Your upcoming work</div><div className="preview-task"><i className="preview-check" /> Linked to your subjects</div><div className="preview-task"><i className="preview-check done" /> Saved in one place</div></div><div className="preview-panel"><h4>Learning progress</h4><div className="preview-ring">—</div></div></div>
            </div>
          </div>
          <div className="preview-caption">Your records. One connected system.</div>
        </div>
      </section>

      <section className="public-section" id="workspace">
        <div className="public-section-inner">
          <span className="section-kicker">The academic workspace</span>
          <h2>Organization that understands how learning fits together.</h2>
          <p className="public-section-intro">A deadline belongs to a subject. A module belongs to a chapter. A score belongs to an assessment. Scholar OS connects the details instead of scattering them across separate tools.</p>
          <div className="feature-grid">
            <article className="feature-item"><span className="feature-icon"><BookOpen size={17} /></span><h3>Subjects with structure</h3><p>Organize subjects into chapters and modules. Keep notes, learning resources, and confidence in context.</p></article>
            <article className="feature-item"><span className="feature-icon"><CalendarDays size={17} /></span><h3>Work that stays connected</h3><p>One task database powers table, board, calendar, and dashboard views. Change it once; see it everywhere.</p></article>
            <article className="feature-item"><span className="feature-icon"><ChartNoAxesCombined size={17} /></span><h3>Progress with evidence</h3><p>Track saved assessments, study sessions, module completion, and mistakes without invented metrics.</p></article>
          </div>
        </div>
      </section>

      <section className="public-section" id="intelligence" style={{ background: "#f1efe9" }}>
        <div className="public-section-inner">
          <span className="section-kicker">Learning intelligence</span>
          <h2>AI that works with your academic context.</h2>
          <p className="public-section-intro">The assistant can use your authorized subjects, deadlines, assessment records, quiz attempts, and mistakes to help you reason about what to do next.</p>
          <div className="feature-grid">
            <article className="feature-item"><span className="feature-icon"><BrainCircuit size={17} /></span><h3>A tutor with context</h3><p>Ask for explanations and practice on the topics you are studying.</p></article>
            <article className="feature-item"><span className="feature-icon"><Sparkles size={17} /></span><h3>A planner with priorities</h3><p>Explore realistic study plans shaped by your upcoming work and weak areas.</p></article>
            <article className="feature-item"><span className="feature-icon"><Layers3 size={17} /></span><h3>A learning feedback loop</h3><p>Quiz answers are saved, incorrect responses enter the mistake tracker, and review can be based on evidence.</p></article>
          </div>
        </div>
      </section>

      <section className="public-section" id="principles">
        <div className="public-section-inner">
          <span className="section-kicker">Built on useful principles</span>
          <h2>Less noise. Better information. More ownership.</h2>
          <div className="feature-grid">
            <article className="feature-item"><span className="feature-icon"><LockKeyhole size={17} /></span><h3>Private by default</h3><p>Authenticated accounts, user-scoped database policies, and private document storage.</p></article>
            <article className="feature-item"><span className="feature-icon"><CheckCircle2 size={17} /></span><h3>Honest analytics</h3><p>Grade calculations use deterministic formulas. Future assessments do not count as achieved grades.</p></article>
            <article className="feature-item"><span className="feature-icon"><BookOpen size={17} /></span><h3>Made for real study</h3><p>Focused revision, reviewable quiz results, and a workspace that stays out of the way.</p></article>
          </div>
        </div>
      </section>

      <section className="public-cta"><div className="public-cta-inner"><div><span className="section-kicker" style={{ color: "#d1a6a0" }}>Start with your own records</span><h2>Make your academic work easier to see.</h2></div><div><p>Create a workspace, add the subjects you are studying, and build from there. Your dashboard fills in as you add real information.</p><Link href="/register" className="button" style={{ background: "#f7f6f2", color: "#242421" }}>Create your account <ArrowUpRight size={14} /></Link></div></div></section>
    </main>
    <footer className="public-footer"><Link href="/" className="public-brand"><span className="brand-mark">S</span><span>scholar<span>OS</span></span></Link><span>Academic clarity, built one record at a time.</span><span>© Scholar OS</span></footer>
  </div>;
}
