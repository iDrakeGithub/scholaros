import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const inputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subject_id: z.string().uuid(),
  module_id: z.string().uuid().nullable().optional(),
  difficulty: z.enum(["easy","medium","hard"]).optional(),
  duration_seconds: z.number().int().min(0).max(86400).optional(),
  answers: z.array(z.object({ question_id: z.string().uuid(), selected_answer: z.string().max(500) })).min(1).max(20)
}).strict();

function normalize(value: unknown) { return String(value ?? "").trim().toLocaleLowerCase(); }

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedContext();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid quiz attempt." }, { status: 422 });
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Secure quiz scoring is unavailable until SUPABASE_SERVICE_ROLE_KEY is configured server-side." }, { status: 503 });
  const questionIds = [...new Set(parsed.data.answers.map((answer) => answer.question_id))];
  if (questionIds.length !== parsed.data.answers.length) return NextResponse.json({ error: "Each question can only be submitted once." }, { status: 422 });

  const [{ data: subject }, { data: questions, error: questionError }] = await Promise.all([
    auth.supabase.from("subjects").select("id").eq("id", parsed.data.subject_id).eq("user_id", auth.user.id).maybeSingle(),
    admin.from("quiz_questions").select("id,subject_id,module_id,question_text,correct_answer,explanation,topic").in("id", questionIds).eq("user_id", auth.user.id)
  ]);
  if (!subject || questionError || !questions || questions.length !== questionIds.length) return NextResponse.json({ error: "One or more quiz questions are unavailable." }, { status: 404 });
  if (parsed.data.module_id && questions.some((question) => question.module_id !== parsed.data.module_id)) return NextResponse.json({ error: "The submitted questions do not match the selected module." }, { status: 422 });
  if (questions.some((question) => question.subject_id !== parsed.data.subject_id)) return NextResponse.json({ error: "The submitted questions do not match the selected subject." }, { status: 422 });
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const evaluated = parsed.data.answers.map((answer) => {
    const question = questionById.get(answer.question_id)!;
    const isCorrect = normalize(answer.selected_answer) === normalize(question.correct_answer);
    return { question, selected: answer.selected_answer, isCorrect };
  });
  const correctCount = evaluated.filter((item) => item.isCorrect).length;
  const percentage = Math.round((correctCount / evaluated.length) * 10000) / 100;
  const { data: attempt, error: attemptError } = await admin.from("quiz_attempts").insert({
    user_id: auth.user.id, subject_id: parsed.data.subject_id, module_id: parsed.data.module_id ?? null,
    title: parsed.data.title, total_questions: evaluated.length, correct_answers: correctCount,
    score_percent: percentage, difficulty: parsed.data.difficulty ?? null, duration_seconds: parsed.data.duration_seconds ?? null
  }).select("*").single();
  if (attemptError || !attempt) return NextResponse.json({ error: "Unable to save quiz attempt." }, { status: 400 });

  const answerRows = evaluated.map((item) => ({
    user_id: auth.user.id, attempt_id: attempt.id, question_id: item.question.id,
    question_text: item.question.question_text, selected_answer: item.selected,
    correct_answer: item.question.correct_answer, is_correct: item.isCorrect,
    explanation: item.question.explanation, topic: item.question.topic
  }));
  const { data: savedAnswers, error: answersError } = await admin.from("quiz_answers").insert(answerRows).select("id,question_id,is_correct");
  if (answersError || !savedAnswers) return NextResponse.json({ error: "Attempt recorded, but answer details could not be saved." }, { status: 500 });
  const answerByQuestion = new Map(savedAnswers.map((answer) => [answer.question_id, answer.id]));
  const mistakes = evaluated.filter((item) => !item.isCorrect).map((item) => ({
    user_id: auth.user.id, answer_id: answerByQuestion.get(item.question.id), attempt_id: attempt.id,
    subject_id: parsed.data.subject_id, module_id: parsed.data.module_id ?? null,
    question_text: item.question.question_text, selected_answer: item.selected,
    correct_answer: item.question.correct_answer, explanation: item.question.explanation,
    topic: item.question.topic, error_category: "unclassified"
  }));
  if (mistakes.length) {
    const { error: mistakesError } = await auth.supabase.from("mistake_records").insert(mistakes);
    if (mistakesError) return NextResponse.json({ data: attempt, answerDetails: evaluated.map((item) => ({ question_id: item.question.id, is_correct: item.isCorrect, correct_answer: item.question.correct_answer, explanation: item.question.explanation })), warning: "Attempt saved; some mistakes could not be added to the tracker." }, { status: 200 });
  }
  return NextResponse.json({ data: attempt, answerDetails: evaluated.map((item) => ({ question_id: item.question.id, is_correct: item.isCorrect, correct_answer: item.question.correct_answer, explanation: item.question.explanation })) }, { status: 201 });
}
