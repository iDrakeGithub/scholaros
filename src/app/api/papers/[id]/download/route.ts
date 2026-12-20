import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/server/auth";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data: document } = await auth.supabase.from("paper_documents").select("storage_path").eq("id", id).eq("user_id", auth.user.id).maybeSingle();
  if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const bucket = process.env.PAPER_STORAGE_BUCKET || "paper-library";
  const { data, error } = await auth.supabase.storage.from(bucket).createSignedUrl(document.storage_path, 60);
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Unable to create a temporary document link." }, { status: 400 });
  return NextResponse.redirect(data.signedUrl);
}
