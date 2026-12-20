import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { resourceSchemas } from "@/lib/validation/resources";

export async function GET() {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.supabase.from("study_sessions").select("*").eq("user_id", auth.user.id).order("started_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Unable to load study sessions." }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  const parsed = resourceSchemas.study_sessions.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input.", issues: parsed.error.issues }, { status: 422 });
  const { data: active } = await auth.supabase.from("study_sessions").select("id").eq("user_id", auth.user.id).is("ended_at", null).maybeSingle();
  if (active) return NextResponse.json({ error: "A study session is already active." }, { status: 409 });
  const { data, error } = await auth.supabase.from("study_sessions").insert({ ...parsed.data, user_id: auth.user.id, started_at: new Date().toISOString() }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to start session.", detail: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
