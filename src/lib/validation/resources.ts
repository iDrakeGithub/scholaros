import { z } from "zod";

const uuid = z.string().uuid();
const shortText = (max: number) => z.string().trim().min(1).max(max);
const nullableUuid = uuid.nullable().optional();
const dateTime = z.string().datetime({ offset: true }).nullable().optional();
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

export const resourceSchemas = {
  subjects: z.object({ name: shortText(100), code: z.string().max(32).nullable().optional(), color: z.string().max(32).optional(), icon: z.string().max(40).optional(), exam_board: z.string().max(80).nullable().optional(), syllabus: z.string().max(160).nullable().optional(), target_grade: z.string().max(32).nullable().optional(), notes: z.string().max(10000).nullable().optional(), workspace_id: nullableUuid }).strict(),
  chapters: z.object({ subject_id: uuid, title: shortText(160), description: z.string().max(5000).nullable().optional(), order_index: z.number().int().min(0).max(10000).optional(), status: z.enum(["not_started","in_progress","completed"]).optional() }).strict(),
  modules: z.object({ subject_id: uuid, chapter_id: uuid, title: shortText(160), summary: z.string().max(3000).nullable().optional(), content: z.record(z.string(), z.unknown()).optional(), notes: z.string().max(30000).nullable().optional(), difficulty: z.enum(["easy","medium","hard"]).optional(), confidence: z.number().int().min(1).max(5).nullable().optional(), status: z.enum(["not_started","in_progress","completed"]).optional(), completed_at: dateTime, order_index: z.number().int().min(0).max(10000).optional() }).strict(),
  tasks: z.object({ title: shortText(200), description: z.string().max(10000).nullable().optional(), subject_id: nullableUuid, chapter_id: nullableUuid, module_id: nullableUuid, due_at: dateTime, priority: z.enum(["low","medium","high","urgent"]).optional(), status: z.enum(["not_started","in_progress","completed","archived"]).optional(), estimated_minutes: z.number().int().min(1).max(10080).nullable().optional(), actual_minutes: z.number().int().min(0).max(10080).nullable().optional(), tags: z.array(z.string().max(40)).max(20).optional(), completed_at: dateTime }).strict(),
  assessments: z.object({ subject_id: uuid, title: shortText(200), assessment_type: z.enum(["exam","quiz","assignment","coursework","mock","other"]).optional(), assessment_date: dateOnly, score: z.number().min(0).nullable().optional(), max_score: z.number().positive().nullable().optional(), weight: z.number().min(0).nullable().optional(), completed: z.boolean().optional(), notes: z.string().max(10000).nullable().optional() }).strict(),
  study_sessions: z.object({ subject_id: nullableUuid, module_id: nullableUuid, task_id: nullableUuid, notes: z.string().max(3000).nullable().optional() }).strict(),
  resources: z.object({ subject_id: nullableUuid, chapter_id: nullableUuid, module_id: nullableUuid, title: shortText(200), url: z.string().url().max(2048), resource_type: z.enum(["link","video","document","notes","past_paper","other"]).optional(), description: z.string().max(3000).nullable().optional() }).strict(),
  goals: z.object({ subject_id: nullableUuid, title: shortText(200), description: z.string().max(3000).nullable().optional(), target_date: dateOnly, target_value: z.number().nullable().optional(), current_value: z.number().optional(), unit: z.string().max(40).nullable().optional(), status: z.enum(["active","completed","paused","archived"]).optional(), completed_at: dateTime }).strict(),
  extracted_questions: z.object({ question_text: shortText(10000), question_number: z.string().max(40).nullable().optional(), topic: z.string().max(160).nullable().optional(), marks: z.number().min(0).nullable().optional(), source_page: z.number().int().positive().nullable().optional(), extraction_confidence: z.number().min(0).max(1).nullable().optional(), extraction_status: z.enum(["review_required","accepted","rejected"]).optional() }).strict(),
  paper_documents: z.object({ subject_id: nullableUuid, original_name: shortText(255), mime_type: z.string().max(120), file_size_bytes: z.number().int().positive(), exam_board: z.string().max(100).nullable().optional(), exam_year: z.number().int().min(1900).max(2200).nullable().optional(), paper_identifier: z.string().max(100).nullable().optional(), extraction_status: z.enum(["uploaded","extracting","review_required","complete","failed"]).optional() }).strict(),
  quiz_attempts: z.object({ subject_id: nullableUuid, module_id: nullableUuid, title: shortText(200), total_questions: z.number().int().positive().max(100), correct_answers: z.number().int().min(0).max(100), score_percent: z.number().min(0).max(100), difficulty: z.enum(["easy","medium","hard"]).nullable().optional(), duration_seconds: z.number().int().min(0).nullable().optional() }).strict(),
  mistake_records: z.object({ answer_id: nullableUuid, attempt_id: nullableUuid, subject_id: nullableUuid, module_id: nullableUuid, question_text: shortText(5000), selected_answer: z.unknown().optional(), correct_answer: z.unknown().optional(), explanation: z.string().max(5000).nullable().optional(), topic: z.string().max(160).nullable().optional(), error_category: z.string().max(80).optional(), corrected: z.boolean().optional(), corrected_at: dateTime }).strict(),
  ai_recommendations: z.object({ recommendation_type: z.enum(["study","revision","grade","wellbeing","general"]), title: shortText(200), body: shortText(5000), source_record_ids: z.array(uuid).max(50).optional(), status: z.enum(["new","accepted","dismissed","completed"]).optional() }).strict(),
  notifications: z.object({ title: shortText(200), body: shortText(2000), notification_type: z.string().max(60).optional(), read_at: dateTime }).strict()
} as const;

export type ResourceName = keyof typeof resourceSchemas;
export const resourceNames = Object.keys(resourceSchemas) as ResourceName[];

export function isResourceName(value: string): value is ResourceName {
  return resourceNames.includes(value as ResourceName);
}

export function parseResourcePayload(resource: ResourceName, value: unknown) {
  return resourceSchemas[resource].parse(value);
}
