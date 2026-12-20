import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

function SetupRequired() {
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}><div style={{ maxWidth: 560, padding: 30, background: "white", border: "1px solid #dedad2", borderRadius: 12 }}><p className="eyebrow">SETUP REQUIRED</p><h1 style={{ fontFamily: "Georgia,serif", fontSize: 36, fontWeight: 500, margin: "8px 0" }}>Connect your workspace.</h1><p style={{ color: "#77766f", fontSize: 13, lineHeight: 1.7 }}>Scholar OS needs a Supabase project to provide real authentication and persistent academic data. Copy <code>.env.example</code> to <code>.env.local</code>, add your project URL and anon key, apply the migration in <code>supabase/migrations</code>, then restart the app.</p><a className="button button-primary" href="/">Back to home</a></div></main>;
}

export default async function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) return <SetupRequired />;
  const supabase = await createClient();
  if (!supabase) return <SetupRequired />;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
  return <AppShell email={user.email} name={profile?.full_name || user.user_metadata?.full_name}>{children}</AppShell>;
}
