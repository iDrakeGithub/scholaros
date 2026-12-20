import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { aiConfiguration, callAi, consumeAiQuota, safeJsonParse } from "@/lib/server/ai";

const inputSchema = z.object({ subject_id: z.string().uuid(), module_id: z.string().uuid().optional(), topic: z.string().trim().max(160).optional(), difficulty: z.enum(["easy","medium","hard"]).default("medium"), count: z.number().int().min(3).max(15).default(5) }).strict();
const generatedSchema = z.object({ title: z.string().min(1).max(160), questions: z.array(z.object({ question: z.string().min(1).max(3000), options: z.array(z.string().max(500)).min(2).max(6), correct_answer: z.string().min(1).max(500), explanation: z.string().max(2000), topic: z.string().max(160).optional() })).min(3).max(15) });

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!aiConfiguration()) return NextResponse.json({ error: "Quiz generation requires AI_API_KEY and AI_MODEL on the server." }, { status: 503 });
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Secure quiz scoring requires SUPABASE_SERVICE_ROLE_KEY to be configured as a server-only environment variable." }, { status: 503 });
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Choose a subject and valid quiz settings." }, { status: 422 });

  const [{ data: subject }, { data: module }] = await Promise.all([
    auth.supabase.from("subjects").select("id,name,exam_board,syllabus").eq("id", input.data.subject_id).eq("user_id", auth.user.id).maybeSingle(),
    input.data.module_id ? auth.supabase.from("modules").select("id,title,summary,notes,subject_id").eq("id", input.data.module_id).eq("user_id", auth.user.id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  if (!subject || (input.data.module_id && !module)) return NextResponse.json({ error: "Subject or module not found." }, { status: 404 });
  if (module && module.subject_id !== subject.id) return NextResponse.json({ error: "The selected module does not belong to this subject." }, { status: 422 });
  try {
    if (!await consumeAiQuota(auth.user.id)) return NextResponse.json({ error: "AI usage limit reached. Try again in a minute." }, { status: 429 });
    const content = await callAi([
      { role: "system", content: "Create an accurate educational multiple-choice quiz. Output only valid JSON with shape {title, questions:[{question,options,correct_answer,explanation,topic}]}. Each question must have exactly one unambiguous correct answer included in options. Explanations should teach. Never copy a copyrighted past-paper question verbatim; create original practice questions aligned to the topic." },
      { role: "user", content: `Subject: ${subject.name}. Exam board: ${subject.exam_board ?? "not specified"}. Syllabus: ${subject.syllabus ?? "not specified"}. Module: ${module?.title ?? "not specified"}. Module notes: ${module?.notes ?? module?.summary ?? "none"}. Topic: ${input.data.topic ?? "cover the selected module"}. Difficulty: ${input.data.difficulty}. Create ${input.data.count} questions.` }
    ], { json: true, temperature: 0.4 });
    const generated = safeJsonParse(content, generatedSchema);
    if (generated.questions.length !== input.data.count || generated.questions.some((question) => !question.options.includes(question.correct_answer) || new Set(question.options).size !== question.options.length)) {
      return NextResponse.json({ error: "The generated quiz did not meet the requested question count or answer-key checks. Please try again." }, { status: 502 });
    }
    const rows = generated.questions.map((question) => ({
      id: randomUUID(), user_id: auth.user.id, subject_id: subject.id, module_id: module?.id ?? null,
      question_text: question.question, question_type: "multiple_choice", options: question.options,
      correct_answer: question.correct_answer, explanation: question.explanation,
      topic: question.topic ?? input.data.topic ?? module?.title ?? subject.name,
      difficulty: input.data.difficulty, source_metadata: { source: "ai_generated", created_at: new Date().toISOString() }
    }));
    const { error: insertError } = await admin.from("quiz_questions").insert(rows);
    if (insertError) return NextResponse.json({ error: "Questions were generated but could not be saved." }, { status: 400 });
    const { data: saved, error: readError } = await admin.from("quiz_questions").select("id,question_text,options,topic,difficulty").in("id", rows.map((row) => row.id)).eq("user_id", auth.user.id);
    if (readError || !saved || saved.length !== rows.length) return NextResponse.json({ error: "Questions were saved, but the safe quiz view could not be prepared." }, { status: 500 });
    const savedById = new Map(saved.map((question) => [question.id, question]));
    const orderedQuestions = rows.map((row) => savedById.get(row.id)).filter((question) => question !== undefined);
    return NextResponse.json({ title: generated.title, questions: orderedQuestions });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quiz generation failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
