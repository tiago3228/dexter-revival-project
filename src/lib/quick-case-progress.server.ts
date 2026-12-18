import type { SupabaseClient } from "@supabase/supabase-js";

import { QUICK_CASE_IDS } from "@/game/vivianQuickCases";
import { VIVIAN_INVESTIGATION_SAVE_KEY } from "@/game/vivianQuickCaseProgress";
import type { Database } from "@/integrations/supabase/types";

const allowed = new Set<string>(QUICK_CASE_IDS);

function parseSave(value: string | null | undefined): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function completedIds(save: Record<string, unknown>): string[] {
  const raw = save["completedQuickCases"];
  return Array.isArray(raw)
    ? [...new Set(raw.filter((id): id is string => typeof id === "string" && allowed.has(id)))]
    : [];
}

// The phone only ever adds completed quick cases to the shared Vivian save;
// every other field of that save belongs to the website and is kept as is.
export async function mergeQuickCaseProgress(
  supabase: SupabaseClient<Database>,
  userId: string,
  fromPhone: readonly string[],
): Promise<string[]> {
  const { data, error } = await supabase
    .from("player_saves")
    .select("value")
    .eq("save_key", VIVIAN_INVESTIGATION_SAVE_KEY)
    .maybeSingle();
  if (error) throw error;

  const save = parseSave(data?.value);
  const existing = completedIds(save);
  const completed = [...new Set([...existing, ...fromPhone.filter((id) => allowed.has(id))])];
  if (completed.length === existing.length) return completed;

  const { error: writeError } = await supabase.from("player_saves").upsert(
    {
      user_id: userId,
      save_key: VIVIAN_INVESTIGATION_SAVE_KEY,
      value: JSON.stringify({ ...save, completedQuickCases: completed }),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,save_key" },
  );
  if (writeError) throw writeError;
  return completed;
}
