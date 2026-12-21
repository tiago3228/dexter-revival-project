import { ask, askIds, read, type MobileChapter, type MobileStage } from "./types";

type StageInfo = { id: string; number: string; title: string; period: string; brief: string; hint: string };
type TimelineItem = { id: string; stage: string; when: string; title: string; text: string; source: string };
type RecordItem = {
  id: string;
  stage: string;
  title: string;
  text: string;
  source: string;
  imageSrc?: string;
  imageCaption?: string;
};
type InterviewItem = {
  id: string;
  stage: string;
  name: string;
  question: string;
  answer: string;
  note?: string;
  source: string;
};
type ClaimItem = { id: string; stage: string; statement: string; correctClass: string; explanation: string };
type EvidenceClass = { id: string; label: string; description: string };
type Verdict = { id: string; title: string; correct: boolean; explanation: string };

// Sparrow Hollow and Threshold share one shape: per stage, read the timeline, the records and
// the interviews, then classify each claim; the verdict comes last.
export function stagedChapter(
  meta: Pick<MobileChapter, "id" | "index" | "title" | "detail">,
  data: {
    stages: readonly StageInfo[];
    timeline: readonly TimelineItem[];
    records: readonly RecordItem[];
    interviews: readonly InterviewItem[];
    claims: readonly ClaimItem[];
    classes: readonly EvidenceClass[];
    verdicts: readonly Verdict[];
  },
): MobileChapter {
  const classOptions = data.classes.map((item) => ({
    id: item.id,
    label: `${item.label} — ${item.description}`,
  }));
  const stages: MobileStage[] = [];
  for (const info of data.stages) {
    const gate = stages.length > 0 ? askIds(stages[stages.length - 1] as MobileStage) : [];
    const reads = [
      ...data.timeline
        .filter((item) => item.stage === info.id)
        .map((item) =>
          read("story", `tempo-${item.id}`, item.title, item.text, {
            source: `${item.when} · ${item.source}`,
            requires: gate,
          }),
        ),
      ...data.records
        .filter((item) => item.stage === info.id)
        .map((item) =>
          read("document", `registro-${item.id}`, item.title, item.text, {
            source: item.source,
            image: item.imageSrc,
            imageCaption: item.imageCaption,
            requires: gate,
          }),
        ),
      ...data.interviews
        .filter((item) => item.stage === info.id)
        .map((item) =>
          read("testimony", `entrevista-${item.id}`, item.name, "", {
            source: item.source,
            note: item.note,
            lines: [
              { speaker: "Pergunta", text: item.question },
              { speaker: item.name, text: item.answer },
            ],
            requires: gate,
          }),
        ),
    ];
    const readIds = reads.map((step) => step.id);
    stages.push({
      id: info.id,
      title: `${info.number} · ${info.title}`,
      subtitle: info.period,
      description: info.brief,
      steps: [
        ...reads,
        ...data.claims
          .filter((claim) => claim.stage === info.id)
          .map((claim, index) =>
            ask(
              `afirmacao-${claim.id}`,
              `Classifique a afirmação ${index + 1}`,
              `“${claim.statement}”\n\nComo esta afirmação deve ser classificada?`,
              classOptions,
              [claim.correctClass],
              { requires: readIds, hint: info.hint, success: claim.explanation },
            ),
          ),
      ],
    });
  }
  const correct = data.verdicts.find((verdict) => verdict.correct);
  stages.push({
    id: "veredito",
    title: "Veredito",
    steps: [
      ask(
        "veredito",
        "O que o dossiê sustenta?",
        "Escolha a síntese que não vai além do que está narrado ou registrado.",
        data.verdicts.map((verdict) => ({
          id: verdict.id,
          label: verdict.title,
          feedback: verdict.correct ? undefined : verdict.explanation,
        })),
        correct ? [correct.id] : [],
        { requires: stages.flatMap(askIds), success: correct?.explanation },
      ),
    ],
  });
  return { ...meta, stages };
}
