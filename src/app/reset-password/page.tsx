"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) { setError("Use at least 8 characters for your new password."); return; }
    if (password !== confirmPassword) { setError("The passwords do not match."); return; }
    const supabase = createClient();
    if (!supabase) { setError("Supabase is not configured. Add your project credentials and restart the app."); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) { setError(updateError.message); return; }
    setComplete(true);
    setPassword("");
    setConfirmPassword("");
  }

  return <div className="auth-layout">
    <section className="auth-story"><Link href="/" className="public-brand"><span className="brand-mark">S</span><span>scholar<span>OS</span></span></Link><div className="auth-story-copy"><span className="hero-kicker">Account security</span><h1>A fresh start, <em>securely.</em></h1><p>Choose a new password for your academic workspace.</p></div><div className="auth-story-foot">Private by default · Built for deliberate learning</div></section>
    <section className="auth-card-wrap"><div className="auth-card"><Link href="/login" className="helper-text" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><ArrowLeft size={12} /> Back to sign in</Link>
      {complete ? <><div className="success-icon" style={{ marginTop: 28 }}><CheckCircle2 size={21} /></div><h2>Password updated.</h2><p className="auth-subtitle">Your new password is ready. Sign in to continue.</p><Link href="/login" className="button button-primary button-full" style={{ marginTop: 24 }}>Continue to sign in</Link></> : <><h2>Set a new password.</h2><p className="auth-subtitle">Use at least 8 characters. You can sign in with it right away.</p>
        {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}
        <form className="form-stack" onSubmit={submit}><label className="field-label">New password<input className="text-input" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label><label className="field-label">Confirm new password<input className="text-input" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" /></label><button type="submit" className="button button-primary button-full" disabled={busy}>{busy ? "Updating password…" : "Update password"}</button></form>
      </>}
    </div></section>
  </div>;
}
