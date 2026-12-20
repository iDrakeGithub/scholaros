import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import pdfParse from "pdf-parse";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { z } from "zod";

export const runtime = "nodejs";

const configuredMegabytes = Number(process.env.MAX_PAPER_SIZE_MB || 15);
const MAX_BYTES = (Number.isFinite(configuredMegabytes) ? Math.min(Math.max(configuredMegabytes, 1), 15) : 15) * 1024 * 1024;
const metaSchema = z.object({ subject_id: z.string().uuid().nullable().optional(), exam_board: z.string().max(80).nullable().optional(), exam_year: z.number().int().min(1900).max(2100).nullable().optional(), paper_identifier: z.string().max(80).nullable().optional() }).strict();

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file." }, { status: 422 });
  if (file.size <= 0 || file.size > MAX_BYTES || file.type !== "application/pdf") return NextResponse.json({ error: `Upload a PDF smaller than ${Math.floor(MAX_BYTES / 1024 / 1024)} MB.` }, { status: 422 });
  const meta = metaSchema.safeParse({
    subject_id: form?.get("subject_id") || null,
    exam_board: form?.get("exam_board") || null,
    exam_year: form?.get("exam_year") ? Number(form.get("exam_year")) : null,
    paper_identifier: form?.get("paper_identifier") || null
  });
  if (!meta.success) return NextResponse.json({ error: "Invalid document metadata." }, { status: 422 });
  if (meta.data.subject_id) {
    const { data: subject } = await auth.supabase.from("subjects").select("id").eq("id", meta.data.subject_id).eq("user_id", auth.user.id).maybeSingle();
    if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 404 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = new TextDecoder().decode(bytes.slice(0, 5));
  if (signature !== "%PDF-") return NextResponse.json({ error: "The uploaded file does not have a valid PDF signature." }, { status: 422 });
  const storagePath = `${auth.user.id}/${randomUUID()}.pdf`;
  const bucket = process.env.PAPER_STORAGE_BUCKET || "paper-library";
  const { error: uploadError } = await auth.supabase.storage.from(bucket).upload(storagePath, bytes, { contentType: "application/pdf", upsert: false });
  if (uploadError) return NextResponse.json({ error: "Unable to store the PDF in private storage. Check the bucket and storage policies." }, { status: 400 });

  let extractedText = "";
  let pageCount: number | null = null;
  let extractionStatus: "review_required" | "failed" = "review_required";
  let extractionError: string | null = null;
  try {
    const parsed = await pdfParse(Buffer.from(bytes));
    extractedText = String(parsed.text || "").slice(0, 1_000_000);
    pageCount = Number.isFinite(parsed.numpages) ? parsed.numpages : null;
    if (!extractedText.trim()) extractionError = "No selectable text was found. The document may be scanned; OCR is not configured.";
  } catch (error) {
    extractionStatus = "failed";
    extractionError = error instanceof Error ? error.message.slice(0, 400) : "PDF text extraction failed.";
  }
  const { data, error: rowError } = await auth.supabase.from("paper_documents").insert({
    user_id: auth.user.id, subject_id: meta.data.subject_id ?? null,
    original_name: file.name.slice(0, 250), storage_path: storagePath, mime_type: "application/pdf",
    file_size_bytes: file.size, page_count: pageCount, exam_board: meta.data.exam_board ?? null,
    exam_year: meta.data.exam_year ?? null, paper_identifier: meta.data.paper_identifier ?? null,
    extraction_status: extractionStatus, extracted_text: extractedText || null,
    extraction_error: extractionError
  }).select("id,original_name,file_size_bytes,page_count,extraction_status,extraction_error,created_at").single();
  if (rowError || !data) {
    await auth.supabase.storage.from(bucket).remove([storagePath]);
    return NextResponse.json({ error: "The file was uploaded but its record could not be created." }, { status: 400 });
  }
  return NextResponse.json({ data, extractedCharacters: extractedText.length }, { status: 201 });
}
