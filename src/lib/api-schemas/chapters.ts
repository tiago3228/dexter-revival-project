import { z } from "zod/v4";

const Line = z.object({ speaker: z.string(), text: z.string() });

// One step of a chapter on the phone: something to read, or a question that opens after it.
export const ChapterStepSchema = z.object({
  id: z.string(),
  type: z.enum(["read", "ask"]),
  kind: z.enum(["story", "document", "testimony", "dialogue", "choice", "multi", "text", "order"]),
  title: z.string(),
  body: z.string(),
  source: z.string().nullable(),
  note: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageCaption: z.string().nullable(),
  audioUrl: z.string().nullable(),
  lines: z.array(Line),
  choices: z.array(
    z.object({ id: z.string(), label: z.string(), lines: z.array(Line), audioUrl: z.string().nullable() }),
  ),
  hint: z.string().nullable(),
  options: z.array(z.object({ id: z.string(), label: z.string(), feedback: z.string().nullable() })),
  answers: z.array(z.string()),
  open: z.boolean(),
  success: z.string().nullable(),
  requires: z.array(z.string()),
});

export const ChapterSchema = z.object({
  id: z.string(),
  index: z.string(),
  title: z.string(),
  detail: z.string(),
  stages: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      subtitle: z.string().nullable(),
      description: z.string().nullable(),
      steps: z.array(ChapterStepSchema),
    }),
  ),
});

export const ChapterSummarySchema = z.object({
  id: z.string(),
  index: z.string(),
  title: z.string(),
  detail: z.string(),
  stepIds: z.array(z.string()),
  questionIds: z.array(z.string()),
});

export const ChapterProgressSchema = z.object({
  chapters: z.array(
    z.object({
      id: z.string().max(60),
      done: z.array(z.string().max(160)).max(600),
      picks: z.array(z.object({ step: z.string().max(160), option: z.string().max(160) })).max(100),
    }),
  ).max(40),
});
export type ChapterProgress = z.infer<typeof ChapterProgressSchema>;
