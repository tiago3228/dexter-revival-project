import type { GetChapterOutput, ListChaptersOutput } from "./api.gen";

export type Chapter = GetChapterOutput;
export type Stage = Chapter["stages"][number];
export type Step = Stage["steps"][number];
export type ChapterSummary = ListChaptersOutput["chapters"][number];

export const allSteps = (chapter: Chapter): Step[] => chapter.stages.flatMap((stage) => stage.steps);

/** A step opens once everything it leans on was read or answered. */
export function isOpen(step: Step, done: ReadonlySet<string>): boolean {
  return step.requires.every((id) => done.has(id));
}

/** What still has to be read or answered before this step opens. */
export function missingFor(step: Step, chapter: Chapter, done: ReadonlySet<string>): Step[] {
  const steps = allSteps(chapter);
  return step.requires
    .filter((id) => !done.has(id))
    .flatMap((id) => steps.find((item) => item.id === id) ?? []);
}

/** The next thing to do: the first open step not done yet, looking after `afterId` first. */
export function nextStep(chapter: Chapter, done: ReadonlySet<string>, afterId?: string): Step | undefined {
  const steps = allSteps(chapter);
  const start = afterId ? steps.findIndex((step) => step.id === afterId) + 1 : 0;
  const ordered = [...steps.slice(start), ...steps.slice(0, start)];
  return ordered.find((step) => !done.has(step.id) && isOpen(step, done));
}

/** Typed answers are compared without accents, case, spaces or punctuation. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function checkAnswer(step: Step, value: string | readonly string[]): boolean {
  if (step.open) return typeof value === "string" && step.options.some((option) => option.id === value);
  if (typeof value === "string") {
    if (step.kind === "text") {
      const typed = normalizeAnswer(value);
      return typed.length > 0 && step.answers.some((answer) => normalizeAnswer(answer) === typed);
    }
    return step.answers.includes(value);
  }
  if (step.kind === "order") {
    return value.length === step.answers.length && value.every((id, index) => id === step.answers[index]);
  }
  return value.length === step.answers.length && step.answers.every((id) => value.includes(id));
}

export function countDone(ids: readonly string[], done: ReadonlySet<string>): number {
  return ids.filter((id) => done.has(id)).length;
}
