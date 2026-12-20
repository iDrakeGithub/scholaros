"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState("/app");
  useEffect(() => { const requested = new URLSearchParams(window.location.search).get("next"); if (requested?.startsWith("/")) setNextPath(requested); }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null); setMessage(null);
    const supabase = createClient();
    if (!supabase) { setError("Supabase is not configured. Add the project URL and anon key to .env.local, then restart the app."); setBusy(false); return; }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) { setError(authError.message); setBusy(false); return; }
    router.replace(nextPath); router.refresh();
  }

  async function resetPassword() {
    setError(null); setMessage(null);
    const supabase = createClient();
    if (!supabase) { setError("Configure Supabase before requesting a password reset."); return; }
    if (!email) { setError("Enter your email address first."); return; }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (resetError) setError(resetError.message); else setMessage("If the account exists, a password reset email has been sent.");
  }

  return <div className="auth-layout">
    <section className="auth-story"><Link href="/" className="public-brand"><span className="brand-mark">S</span><span>scholar<span>OS</span></span></Link><div className="auth-story-copy"><span className="hero-kicker">Your work, in context</span><h1>Come back to a <em>clearer picture.</em></h1><p>Your subjects, deadlines, learning notes, and progress belong together. Pick up where you left off.</p></div><div className="auth-story-foot">Private by default · Built for deliberate learning</div></section>
    <section className="auth-card-wrap"><div className="auth-card"><Link href="/" className="helper-text" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><ArrowLeft size={12} /> Back to home</Link><h2>Welcome back.</h2><p className="auth-subtitle">Sign in to your academic workspace.</p>
      {message && <div className="auth-message">{message}</div>}{error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}
      <form className="form-stack" onSubmit={submit}><label className="field-label">Email address<input className="text-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label className="field-label">Password<input className="text-input" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></label><div style={{ textAlign: "right", marginTop: -6 }}><button type="button" className="button button-quiet button-small" onClick={resetPassword}>Forgot password?</button></div><button type="submit" className="button button-primary button-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}<ArrowUpRight size={14} /></button></form>
      <p className="auth-switch">New to Scholar OS? <Link href="/register">Create an account</Link></p>
    </div></section>
  </div>;
}
