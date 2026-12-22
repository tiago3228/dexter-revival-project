import type { SupabaseClient } from "@supabase/supabase-js";

import { MOBILE_CHAPTERS, stepIds } from "@/game/mobile";
import type { MobileChapter } from "@/game/mobile/types";
import { VIVIAN_QUICK_CASES, WITNESS_CASE_ID } from "@/game/vivianQuickCases";
import type { Database } from "@/integrations/supabase/types";
import type { ChapterProgress } from "@/lib/api-schemas/chapters";
import { mergeQuickCaseProgress } from "@/lib/quick-case-progress.server";

// The phone's own save. The website never reads or writes this key, so neither side can
// overwrite the other; only finished quick cases are shared, through the Vivian save.
export const PHONE_CHAPTERS_SAVE_KEY = "phone-chapters-v1";

const media = (path: string | undefined, base: string) =>
  path ? (path.startsWith("http") ? path : `${base}${path}`) : null;

export function chapterForPhone(chapter: MobileChapter, base: string) {
  return {
    id: chapter.id,
    index: chapter.index,
    title: chapter.title,
    detail: chapter.detail,
    stages: chapter.stages.map((stage) => ({
      id: stage.id,
      title: stage.title,
      subtitle: stage.subtitle ?? null,
      description: stage.description ?? null,
      steps: stage.steps.map((step) => ({
        id: step.id,
        type: step.type,
        kind: step.kind,
        title: step.title,
        body: step.body,
        source: step.source ?? null,
        note: step.note ?? null,
        imageUrl: media(step.image, base),
        imageCaption: step.imageCaption ?? null,
        audioUrl: media(step.audio, base),
        lines: step.lines ?? [],
        choices: (step.choices ?? []).map((choice) => ({
          id: choice.id,
          label: choice.label,
          lines: choice.lines,
          audioUrl: media(choice.audio, base),
        })),
        hint: step.hint ?? null,
        options: (step.options ?? []).map((option) => ({
          id: option.id,
          label: option.label,
          feedback: option.feedback ?? null,
        })),
        answers: step.answers ?? [],
        open: step.open ?? false,
        success: step.success ?? null,
        requires: step.requires ?? [],
      })),
    })),
  };
}

export function chapterSummaries() {
  return MOBILE_CHAPTERS.map((chapter) => ({
    id: chapter.id,
    index: chapter.index,
    title: chapter.title,
    detail: chapter.detail,
    stepIds: stepIds(chapter),
    questionIds: chapter.stages.flatMap((stage) =>
      stage.steps.filter((step) => step.type === "ask").map((step) => step.id),
    ),
  }));
}

type Saved = ChapterProgress["chapters"];

const known = new Map(MOBILE_CHAPTERS.map((chapter) => [chapter.id, new Set(stepIds(chapter))]));

// Union of two saves: a step done on any phone stays done; unknown ids are dropped.
export function mergeChapterProgress(a: Saved, b: Saved): Saved {
  const merged = new Map<string, { done: Set<string>; picks: Map<string, string> }>();
  for (const entry of [...a, ...b]) {
    const ids = known.get(entry.id);
    if (!ids) continue;
    const target = merged.get(entry.id) ?? { done: new Set<string>(), picks: new Map<string, string>() };
    for (const id of entry.done) if (ids.has(id)) target.done.add(id);
    for (const pick of entry.picks) if (ids.has(pick.step)) target.picks.set(pick.step, pick.option);
    merged.set(entry.id, target);
  }
  return [...merged].map(([id, value]) => ({
    id,
    done: [...value.done],
    picks: [...value.picks].map(([step, option]) => ({ step, option })),
  }));
}

function quickCaseSteps(caseId: string): string[] {
  if (caseId === WITNESS_CASE_ID) return [`qc:${caseId}`, `qc:${caseId}:answer`];
  const quickCase = VIVIAN_QUICK_CASES.find((item) => item.id === caseId);
  return quickCase ? [`qc:${caseId}`, ...quickCase.steps.map((step) => `qc:${caseId}:${step.id}`)] : [];
}

function parse(value: string | null | undefined): Saved {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as { chapters?: unknown };
    if (!Array.isArray(parsed.chapters)) return [];
    return parsed.chapters.flatMap((entry) => {
      const item = entry as { id?: unknown; done?: unknown; picks?: unknown };
      if (typeof item.id !== "string" || !Array.isArray(item.done)) return [];
      return [
        {
          id: item.id,
          done: item.done.filter((id): id is string => typeof id === "string"),
          picks: Array.isArray(item.picks)
            ? item.picks.filter(
                (pick): pick is { step: string; option: string } =>
                  typeof pick?.step === "string" && typeof pick?.option === "string",
              )
            : [],
        },
      ];
    });
  } catch {
    return [];
  }
}

export async function syncChapterProgress(
  supabase: SupabaseClient<Database>,
  userId: string,
  fromPhone: Saved,
): Promise<Saved> {
  const { data, error } = await supabase
    .from("player_saves")
    .select("value")
    .eq("save_key", PHONE_CHAPTERS_SAVE_KEY)
    .maybeSingle();
  if (error) throw error;
  let merged = mergeChapterProgress(parse(data?.value), fromPhone);

  // Quick cases are the one thing both the website and the phone complete.
  const vivianDone = new Set(merged.find((entry) => entry.id === "vivian")?.done ?? []);
  const finishedOnPhone = [WITNESS_CASE_ID, ...VIVIAN_QUICK_CASES.map((item) => item.id)].filter((id) => {
    const steps = quickCaseSteps(id).filter((step) => step.includes(":", 3));
    return steps.length > 0 && steps.every((step) => vivianDone.has(step));
  });
  const shared = await mergeQuickCaseProgress(supabase, userId, finishedOnPhone);
  merged = mergeChapterProgress(merged, [
    { id: "vivian", done: shared.flatMap(quickCaseSteps), picks: [] },
  ]);

  const { error: writeError } = await supabase.from("player_saves").upsert(
    {
      user_id: userId,
      save_key: PHONE_CHAPTERS_SAVE_KEY,
      value: JSON.stringify({ chapters: merged }),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,save_key" },
  );
  if (writeError) throw writeError;
  return merged;
}
