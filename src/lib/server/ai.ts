import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional() }) })).min(1)
});

export function aiConfiguration() {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) return null;
  return { apiKey, baseUrl, model };
}

export async function callAi(messages: Array<{ role: "system" | "user" | "assistant"; content: string }>, options?: { json?: boolean; temperature?: number }) {
  const config = aiConfiguration();
  if (!config) throw new Error("AI is not configured. Add AI_API_KEY and AI_MODEL to the server environment.");
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: options?.temperature ?? 0.3,
      ...(options?.json ? { response_format: { type: "json_object" } } : {})
    }),
    signal: AbortSignal.timeout(45000),
    cache: "no-store"
  });
  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`AI provider request failed (${response.status}). ${errorBody.slice(0, 300)}`);
  }
  const payload = completionSchema.parse(await response.json());
  const content = payload.choices[0]?.message.content?.trim();
  if (!content) throw new Error("The AI provider returned an empty response.");
  return content;
}

export async function consumeAiQuota(userId: string) {
  const admin = createAdminClient();
  if (!admin) throw new Error("AI usage tracking requires SUPABASE_SERVICE_ROLE_KEY configured server-side.");
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error } = await admin.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since);
  if (error) throw new Error("Unable to verify AI usage limits.");
  if ((count ?? 0) >= 20) return false;
  const { error: insertError } = await admin.from("ai_usage").insert({ user_id: userId });
  if (insertError) throw new Error("Unable to record AI usage.");
  return true;
}

export function safeJsonParse<T>(value: string, schema: z.ZodType<T>) {
  const parsed = JSON.parse(value) as unknown;
  return schema.parse(parsed);
}
