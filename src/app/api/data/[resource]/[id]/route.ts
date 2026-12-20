import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { isResourceName, resourceSchemas } from "@/lib/validation/resources";

const archivedResources = new Set(["subjects", "chapters", "modules", "tasks", "assessments", "resources", "goals", "paper_documents"]);

export async function GET(_request: NextRequest, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResourceName(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.supabase.from(resource).select("*").eq("id", id).eq("user_id", auth.user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load record." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ data });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResourceName(resource) || resource === "study_sessions" || resource === "quiz_attempts" || resource === "paper_documents") {
    return NextResponse.json({ error: "This resource must be updated through its dedicated workflow." }, { status: 404 });
  }
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid input." }, { status: 422 });
  const schema = resourceSchemas[resource].partial();
  const parsed = schema.safeParse(body);
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) return NextResponse.json({ error: "Invalid input.", issues: parsed.success ? [] : parsed.error.issues }, { status: 422 });

  const updates: Record<string, unknown> = { ...parsed.data };
  if (resource !== "notifications") updates.updated_at = new Date().toISOString();
  if ((resource === "tasks" || resource === "modules") && updates.status === "completed" && !updates.completed_at) updates.completed_at = new Date().toISOString();
  if ((resource === "tasks" || resource === "modules") && updates.status && updates.status !== "completed") updates.completed_at = null;
  const { data, error } = await auth.supabase.from(resource).update(updates).eq("id", id).eq("user_id", auth.user.id).select("*").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to update record.", detail: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ data });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResourceName(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  if (resource === "quiz_attempts") return NextResponse.json({ error: "Quiz attempt history is immutable." }, { status: 405 });
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (archivedResources.has(resource)) {
    const { data, error } = await auth.supabase.from(resource).update({ archived_at: new Date().toISOString() }).eq("id", id).eq("user_id", auth.user.id).select("id").maybeSingle();
    if (error) return NextResponse.json({ error: "Unable to archive record.", detail: error.message }, { status: 400 });
    if (!data) return NextResponse.json({ error: "Record not found." }, { status: 404 });
    return NextResponse.json({ success: true, archived: true });
  }
  const { data, error } = await auth.supabase.from(resource).delete().eq("id", id).eq("user_id", auth.user.id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to remove record.", detail: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ success: true, archived: false });
}
