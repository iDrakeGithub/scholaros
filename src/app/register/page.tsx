"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null); setMessage(null);
    if (password.length < 8) { setError("Use at least 8 characters for your password."); setBusy(false); return; }
    const supabase = createClient();
    if (!supabase) { setError("Supabase is not configured. Add the project URL and anon key to .env.local, then restart the app."); setBusy(false); return; }
    const { data, error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/app` } });
    if (authError) { setError(authError.message); setBusy(false); return; }
    if (data.session) window.location.assign("/app");
    else setMessage("Your account request is ready. Check your email to confirm the address, then sign in.");
    setBusy(false);
  }

  return <div className="auth-layout">
    <section className="auth-story"><Link href="/" className="public-brand"><span className="brand-mark">S</span><span>scholar<span>OS</span></span></Link><div className="auth-story-copy"><span className="hero-kicker">Start with what matters</span><h1>Build a workspace around <em>your learning.</em></h1><p>Add your first subject, organize the syllabus, and let your academic records become more useful over time.</p></div><div className="auth-story-foot">No sample grades or invented progress. Just your own workspace.</div></section>
    <section className="auth-card-wrap"><div className="auth-card"><Link href="/" className="helper-text" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><ArrowLeft size={12} /> Back to home</Link><h2>Create an account.</h2><p className="auth-subtitle">Your personal academic workspace starts here.</p>
      {message && <div className="auth-message">{message}</div>}{error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}
      <form className="form-stack" onSubmit={submit}><label className="field-label">Your name<input className="text-input" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we address you?" /></label><label className="field-label">Email address<input className="text-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label className="field-label">Password<input className="text-input" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label><button type="submit" className="button button-primary button-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}<ArrowUpRight size={14} /></button><p className="helper-text">By creating an account, you agree to use this workspace responsibly. Keep your login details private.</p></form>
      <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
    </div></section>
  </div>;
}
