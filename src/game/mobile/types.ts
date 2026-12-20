import type { StoryDialogueScene } from "../StoryDialogue";

// The phone plays every chapter as an ordered script: read the files first, answer afterwards.
// Each adapter in this folder builds that script from the chapter's own source data in src/game.
export type MobileLine = { speaker: string; text: string };
export type MobileChoice = { id: string; label: string; lines: MobileLine[]; audio?: string };
export type MobileOption = { id: string; label: string; feedback?: string };
export type MobileStep = {
  id: string;
  type: "read" | "ask";
  kind: "story" | "document" | "testimony" | "dialogue" | "choice" | "multi" | "text" | "order";
  title: string;
  body: string;
  source?: string;
  note?: string;
  image?: string;
  imageCaption?: string;
  audio?: string;
  lines?: MobileLine[];
  choices?: MobileChoice[];
  hint?: string;
  options?: MobileOption[];
  answers?: string[];
  open?: boolean;
  success?: string;
  requires?: string[];
};
export type MobileStage = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  steps: MobileStep[];
};
export type MobileChapter = {
  id: string;
  index: string;
  title: string;
  detail: string;
  stages: MobileStage[];
};

type ReadExtra = Partial<Omit<MobileStep, "id" | "type" | "kind" | "title" | "body">>;

export function read(
  kind: "story" | "document" | "testimony",
  id: string,
  title: string,
  body: string,
  extra: ReadExtra = {},
): MobileStep {
  return { id, type: "read", kind, title, body, ...extra };
}

export function dialogue(
  id: string,
  scene: Pick<StoryDialogueScene, "title" | "subtitle" | "opening" | "choices" | "audioSrc">,
  requires: string[] = [],
): MobileStep {
  return {
    id,
    type: "read",
    kind: "dialogue",
    title: scene.title,
    body: "",
    source: scene.subtitle,
    audio: scene.audioSrc,
    lines: scene.opening.map((line) => ({ ...line })),
    choices: scene.choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      lines: choice.lines.map((line) => ({ ...line })),
      audio: choice.audioSrc,
    })),
    requires,
  };
}

export function ask(
  id: string,
  title: string,
  prompt: string,
  options: MobileOption[],
  answers: string[],
  extra: ReadExtra & { kind?: "choice" | "multi" | "order" } = {},
): MobileStep {
  const { kind = "choice", ...rest } = extra;
  return { id, type: "ask", kind, title, body: prompt, options, answers, ...rest };
}

export function askText(
  id: string,
  title: string,
  prompt: string,
  answers: string[],
  extra: ReadExtra = {},
): MobileStep {
  return { id, type: "ask", kind: "text", title, body: prompt, answers, ...extra };
}

export const askIds = (stage: MobileStage) =>
  stage.steps.filter((step) => step.type === "ask").map((step) => step.id);
