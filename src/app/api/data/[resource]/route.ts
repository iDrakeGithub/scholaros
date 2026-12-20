import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { isResourceName, parseResourcePayload, resourceSchemas } from "@/lib/validation/resources";

const archivedResources = new Set(["subjects", "chapters", "modules", "tasks", "assessments", "resources", "goals", "paper_documents"]);
const orderColumns: Record<string, string> = {
  subjects: "created_at", chapters: "order_index", modules: "order_index", tasks: "due_at",
  assessments: "assessment_date", study_sessions: "started_at", resources: "created_at",
  goals: "created_at", quiz_attempts: "completed_at", mistake_records: "created_at",
  ai_recommendations: "created_at", notifications: "created_at"
};

export async function GET(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!isResourceName(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 100), 1), 250);
  let query = auth.supabase.from(resource).select("*").eq("user_id", auth.user.id);
  if (archivedResources.has(resource) && url.searchParams.get("includeArchived") !== "true") {
    query = url.searchParams.get("archivedOnly") === "true" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  }
  const subjectId = url.searchParams.get("subject_id");
  if (subjectId) query = query.eq("subject_id", subjectId);
  const moduleId = url.searchParams.get("module_id");
  if (moduleId) query = query.eq("module_id", moduleId);
  query = query.order(orderColumns[resource] || "created_at", { ascending: resource === "chapters" || resource === "modules", nullsFirst: false }).limit(limit);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Unable to load records.", detail: error.message }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!isResourceName(resource) || resource === "study_sessions" || resource === "quiz_attempts" || resource === "mistake_records" || resource === "paper_documents" || resource === "extracted_questions" || resource === "notifications" || resource === "ai_recommendations") {
    return NextResponse.json({ error: "This resource must be created through its dedicated workflow." }, { status: 404 });
  }
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  const parsed = resourceSchemas[resource].safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input.", issues: parsed.error.issues }, { status: 422 });

  const insertData: Record<string, unknown> = { ...parsed.data, user_id: auth.user.id };
  if (resource === "subjects" && !insertData.workspace_id) {
    const { data: workspace } = await auth.supabase.from("workspaces").select("id").eq("user_id", auth.user.id).maybeSingle();
    if (workspace) insertData.workspace_id = workspace.id;
  }
  if (resource === "tasks" && insertData.status === "completed" && !insertData.completed_at) insertData.completed_at = new Date().toISOString();
  if (resource === "modules" && insertData.status === "completed" && !insertData.completed_at) insertData.completed_at = new Date().toISOString();
  const { data, error } = await auth.supabase.from(resource).insert(insertData).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create record.", detail: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
