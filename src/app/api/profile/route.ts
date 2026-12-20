import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { z } from "zod";

const profileSchema = z.object({ full_name: z.string().trim().max(100).optional(), timezone: z.string().max(80).optional() }).strict();
const preferencesSchema = z.object({ academic_level: z.string().max(80).nullable().optional(), exam_board: z.string().max(80).nullable().optional(), academic_year: z.string().max(40).nullable().optional(), term_name: z.string().max(80).nullable().optional(), preferred_study_minutes: z.number().int().min(5).max(180).optional(), daily_available_minutes: z.number().int().min(0).max(1440).nullable().optional(), study_days: z.array(z.string().max(12)).max(7).optional(), theme: z.enum(["light","dark","system"]).optional(), accent_color: z.string().max(32).optional(), reduced_motion: z.boolean().optional(), high_contrast: z.boolean().optional(), grading_scale: z.array(z.record(z.string(), z.unknown())).optional(), notification_preferences: z.record(z.string(), z.unknown()).optional(), integrations: z.record(z.string(), z.unknown()).optional(), onboarding_completed_at: z.string().datetime({ offset: true }).nullable().optional() }).strict();

export async function GET() {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const [{ data: profile }, { data: preferences }] = await Promise.all([
    auth.supabase.from("profiles").select("full_name,avatar_url,timezone").eq("user_id", auth.user.id).maybeSingle(),
    auth.supabase.from("user_preferences").select("*").eq("user_id", auth.user.id).maybeSingle()
  ]);
  return NextResponse.json({ profile, preferences, email: auth.user.email });
}

export async function PATCH(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid input." }, { status: 422 });
  const profile = profileSchema.safeParse((body as Record<string, unknown>).profile ?? {});
  const preferences = preferencesSchema.safeParse((body as Record<string, unknown>).preferences ?? {});
  if (!profile.success || !preferences.success) return NextResponse.json({ error: "Invalid settings.", issues: [...(profile.success ? [] : profile.error.issues), ...(preferences.success ? [] : preferences.error.issues)] }, { status: 422 });

  if (Object.keys(profile.data).length) {
    const { error } = await auth.supabase.from("profiles").upsert({ ...profile.data, id: auth.user.id, user_id: auth.user.id }, { onConflict: "user_id" });
    if (error) return NextResponse.json({ error: "Unable to save profile." }, { status: 400 });
  }
  if (Object.keys(preferences.data).length) {
    const { error } = await auth.supabase.from("user_preferences").upsert({ ...preferences.data, user_id: auth.user.id }, { onConflict: "user_id" });
    if (error) return NextResponse.json({ error: "Unable to save preferences." }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
