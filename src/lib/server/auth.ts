import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function getAuthenticatedContext(): Promise<
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; status: number; error: string }
> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, status: 503, error: "Supabase is not configured. Add the required environment variables first." };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { ok: false, status: 401, error: "Authentication required." };
  return { ok: true, supabase, user: data.user };
}
