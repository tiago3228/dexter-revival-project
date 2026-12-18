import { z } from "zod/v4";

export const QuickCaseStepSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.object({ id: z.string(), label: z.string() })),
  answer: z.string(),
  explanation: z.string(),
});

export const QuickCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  sourceReference: z.string().nullable(),
  briefing: z.string().nullable(),
  objective: z.string().nullable(),
  steps: z.array(QuickCaseStepSchema),
});

export const QuickCaseProgressSchema = z.object({
  completed: z.array(z.string()),
});

export const CaseFileSchema = z.object({
  id: z.string(),
  index: z.string(),
  title: z.string(),
  detail: z.string(),
});
