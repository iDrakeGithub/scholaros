import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data: session, error: readError } = await auth.supabase.from("study_sessions").select("id,started_at,ended_at").eq("id", id).eq("user_id", auth.user.id).maybeSingle();
  if (readError || !session) return NextResponse.json({ error: "Study session not found." }, { status: 404 });
  if (session.ended_at) return NextResponse.json({ error: "This session has already ended." }, { status: 409 });
  const start = new Date(session.started_at).getTime();
  const end = Date.now();
  const minutes = Math.floor((end - start) / 60000);
  if (!Number.isFinite(start) || minutes < 1 || minutes > 720) return NextResponse.json({ error: "Session duration is outside the supported range. It must be between 1 minute and 12 hours." }, { status: 422 });
  const { data, error } = await auth.supabase.from("study_sessions").update({ ended_at: new Date(end).toISOString(), duration_minutes: minutes }).eq("id", id).eq("user_id", auth.user.id).is("ended_at", null).select("*").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Unable to finish the session." }, { status: 409 });
  return NextResponse.json({ data });
}
