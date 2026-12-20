import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { aiConfiguration, callAi, consumeAiQuota, safeJsonParse } from "@/lib/server/ai";

const extractedSchema = z.object({ questions: z.array(z.object({ question_number: z.string().max(40).nullable().optional(), question_text: z.string().min(1).max(10000), topic: z.string().max(160).nullable().optional(), marks: z.number().min(0).nullable().optional(), source_page: z.number().int().positive().nullable().optional(), confidence: z.number().min(0).max(1) })).max(100) });

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!aiConfiguration()) return NextResponse.json({ error: "Question identification requires AI_API_KEY and AI_MODEL on the server." }, { status: 503 });
  if (!createAdminClient()) return NextResponse.json({ error: "AI usage tracking requires SUPABASE_SERVICE_ROLE_KEY configured server-side." }, { status: 503 });
  const { data: document, error } = await auth.supabase.from("paper_documents").select("id,original_name,subject_id,exam_board,exam_year,paper_identifier,extracted_text").eq("id", id).eq("user_id", auth.user.id).maybeSingle();
  if (error || !document) return NextResponse.json({ error: "Paper document not found." }, { status: 404 });
  if (!document.extracted_text?.trim()) return NextResponse.json({ error: "This PDF has no selectable text. OCR is not configured for scanned documents." }, { status: 422 });

  try {
    if (!await consumeAiQuota(auth.user.id)) return NextResponse.json({ error: "AI usage limit reached. Try again shortly." }, { status: 429 });
    const text = document.extracted_text.slice(0, 18000);
    const content = await callAi([
      { role: "system", content: "Identify distinct exam questions in the supplied student-provided paper text. Return JSON only: {questions:[{question_number,question_text,topic,marks,source_page,confidence}]}. Preserve question wording accurately, but do not fabricate missing subparts or marks. Topic labels should be concise. Use confidence between 0 and 1 based on extraction clarity. If text is ambiguous, lower confidence. Do not invent answers or solutions." },
      { role: "user", content: `Document: ${document.original_name}. Exam board: ${document.exam_board ?? "unknown"}; year: ${document.exam_year ?? "unknown"}; paper: ${document.paper_identifier ?? "unknown"}. Text may be truncated after 18,000 characters.\n\n${text}` }
    ], { json: true, temperature: 0.1 });
    const result = safeJsonParse(content, extractedSchema);
    if (result.questions.length === 0) return NextResponse.json({ error: "No clear questions were identified. Review the PDF text manually." }, { status: 422 });
    const rows = result.questions.map((question) => ({
      user_id: auth.user.id, paper_document_id: document.id, subject_id: document.subject_id,
      question_number: question.question_number ?? null, question_text: question.question_text,
      topic: question.topic ?? null, marks: question.marks ?? null, source_page: question.source_page ?? null,
      extraction_confidence: question.confidence, extraction_status: "review_required",
      source_metadata: { original_name: document.original_name, exam_board: document.exam_board, exam_year: document.exam_year, paper_identifier: document.paper_identifier, ai_extraction: true, text_was_truncated: document.extracted_text.length > 18000 }
    }));
    const { data: saved, error: insertError } = await auth.supabase.from("extracted_questions").insert(rows).select("id,question_number,question_text,topic,marks,source_page,extraction_confidence,extraction_status");
    if (insertError || !saved) return NextResponse.json({ error: "Questions were identified but could not be saved." }, { status: 400 });
    await auth.supabase.from("paper_documents").update({ extraction_status: "review_required" }).eq("id", id).eq("user_id", auth.user.id);
    return NextResponse.json({ data: saved, count: saved.length, truncated: document.extracted_text.length > 18000 }, { status: 201 });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Question identification failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
