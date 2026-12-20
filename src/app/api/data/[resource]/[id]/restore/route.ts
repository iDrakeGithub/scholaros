import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { isResourceName } from "@/lib/validation/resources";

const archivedResources = new Set(["subjects", "chapters", "modules", "tasks", "assessments", "resources", "goals", "paper_documents"]);

export async function POST(_request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResourceName(resource) || !archivedResources.has(resource)) return NextResponse.json({ error: "This resource cannot be restored." }, { status: 404 });
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.supabase.from(resource).update({ archived_at: null }).eq("id", id).eq("user_id", auth.user.id).not("archived_at", "is", null).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to restore record." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Archived record not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
