import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";

export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const term = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (term.length < 2) return NextResponse.json({ data: [] });
  const pattern = `%${term.replace(/[%,()]/g, " ")}%`;
  const [{ data: subjects }, { data: tasks }, { data: modules }] = await Promise.all([
    auth.supabase.from("subjects").select("id,name").eq("user_id", auth.user.id).is("archived_at", null).ilike("name", pattern).limit(8),
    auth.supabase.from("tasks").select("id,title,due_at,status").eq("user_id", auth.user.id).is("archived_at", null).ilike("title", pattern).limit(8),
    auth.supabase.from("modules").select("id,title,subject_id").eq("user_id", auth.user.id).is("archived_at", null).ilike("title", pattern).limit(8)
  ]);
  return NextResponse.json({ data: [
    ...(subjects ?? []).map((item) => ({ id: item.id, title: item.name, kind: "subject", href: `/app/subjects/${item.id}` })),
    ...(tasks ?? []).map((item) => ({ id: item.id, title: item.title, kind: "task", href: "/app/work" })),
    ...(modules ?? []).map((item) => ({ id: item.id, title: item.title, kind: "module", href: "/app/learning" }))
  ] });
}
