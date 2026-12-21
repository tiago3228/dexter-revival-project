import {
  SPARROW_HOLLOW_CLAIMS,
  SPARROW_HOLLOW_EVIDENCE_CLASSES,
  SPARROW_HOLLOW_INTERVIEWS,
  SPARROW_HOLLOW_RECORDS,
  SPARROW_HOLLOW_STAGES,
  SPARROW_HOLLOW_TIMELINE,
  SPARROW_HOLLOW_VERDICTS,
} from "../sparrowHollowCase";
import {
  THRESHOLD_CLAIMS,
  THRESHOLD_EVIDENCE_CLASSES,
  THRESHOLD_INTERVIEWS,
  THRESHOLD_RECORDS,
  THRESHOLD_STAGES,
  THRESHOLD_TIMELINE,
  THRESHOLD_VERDICTS,
} from "../thresholdCase";
import { stagedChapter } from "./staged";

export const SPARROW_HOLLOW_CHAPTER = stagedChapter(
  {
    id: "sparrowhollow",
    index: "Capítulo 08 · Sparrow Hollow",
    title: "O Verão de 1986",
    detail: "Os registros da antiga pedreira.",
  },
  {
    stages: SPARROW_HOLLOW_STAGES,
    timeline: SPARROW_HOLLOW_TIMELINE,
    records: SPARROW_HOLLOW_RECORDS,
    interviews: SPARROW_HOLLOW_INTERVIEWS.map((item) => ({ ...item, note: item.clue })),
    claims: SPARROW_HOLLOW_CLAIMS,
    classes: SPARROW_HOLLOW_EVIDENCE_CLASSES,
    verdicts: SPARROW_HOLLOW_VERDICTS,
  },
);

export const THRESHOLD_CHAPTER = stagedChapter(
  {
    id: "threshold",
    index: "Capítulo 09 · Ashen Creek",
    title: "Threshold",
    detail: "O Programa Limiar, entre observações e hipóteses.",
  },
  {
    stages: THRESHOLD_STAGES,
    timeline: THRESHOLD_TIMELINE,
    records: THRESHOLD_RECORDS,
    interviews: THRESHOLD_INTERVIEWS.map((item) => ({
      ...item,
      name: `${item.name} · ${item.role}`,
      question: item.prompt,
    })),
    claims: THRESHOLD_CLAIMS.map((claim) => ({ ...claim, explanation: claim.rationale })),
    classes: THRESHOLD_EVIDENCE_CLASSES,
    verdicts: THRESHOLD_VERDICTS.map((verdict) => ({ ...verdict, explanation: verdict.text })),
  },
);
