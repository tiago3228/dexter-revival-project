import { BLACK_PINE_CHAPTER, BLACK_PINE_DLC_CHAPTER } from "./blackpine";
import { GREYBRIDGE_CHAPTER } from "./greybridge";
import { MENTALIST_CHAPTER } from "./mentalist";
import { MONROE_CHAPTER } from "./monroe";
import { ORTEGA_CHAPTER } from "./ortega";
import { SPARROW_HOLLOW_CHAPTER, THRESHOLD_CHAPTER } from "./sparrowThreshold";
import type { MobileChapter } from "./types";
import { VIVIAN_CHAPTER } from "./vivian";
import { WINCHESTER_CHAPTER } from "./winchester";

// Same order as the website's main menu.
export const MOBILE_CHAPTERS: readonly MobileChapter[] = [
  ORTEGA_CHAPTER,
  MONROE_CHAPTER,
  GREYBRIDGE_CHAPTER,
  MENTALIST_CHAPTER,
  WINCHESTER_CHAPTER,
  VIVIAN_CHAPTER,
  BLACK_PINE_CHAPTER,
  SPARROW_HOLLOW_CHAPTER,
  THRESHOLD_CHAPTER,
  BLACK_PINE_DLC_CHAPTER,
];

export const stepIds = (chapter: MobileChapter) =>
  chapter.stages.flatMap((stage) => stage.steps.map((step) => step.id));

// Every step must be reachable: unique ids, and each requirement names an earlier-solvable step.
export function findScriptProblems(chapter: MobileChapter): string[] {
  const problems: string[] = [];
  const steps = chapter.stages.flatMap((stage) => stage.steps);
  const ids = new Set<string>();
  for (const step of steps) {
    if (ids.has(step.id)) problems.push(`${chapter.id}: duplicate id ${step.id}`);
    ids.add(step.id);
  }
  for (const step of steps) {
    for (const needed of step.requires ?? []) {
      if (!ids.has(needed)) problems.push(`${chapter.id}: ${step.id} requires unknown ${needed}`);
    }
    if (step.type === "ask" && !step.open && (step.answers ?? []).length === 0) {
      problems.push(`${chapter.id}: ${step.id} has no answer`);
    }
    if (step.type === "ask" && step.kind !== "text") {
      const options = new Set((step.options ?? []).map((option) => option.id));
      for (const answer of step.answers ?? []) {
        if (!options.has(answer)) problems.push(`${chapter.id}: ${step.id} answer ${answer} is not an option`);
      }
    }
  }
  const done = new Set<string>();
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const step of steps) {
      if (!done.has(step.id) && (step.requires ?? []).every((needed) => done.has(needed))) {
        done.add(step.id);
        progressed = true;
      }
    }
  }
  for (const step of steps) {
    if (!done.has(step.id)) problems.push(`${chapter.id}: ${step.id} can never open`);
  }
  return problems;
}
