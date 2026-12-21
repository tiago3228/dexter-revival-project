import { VIVIAN_DEDUCTIONS } from "../vivianDeductions";
import {
  CASE_DOSSIER,
  CLUES,
  CODE_LOCKS,
  LINKS,
  PLACES,
  RIDDLES,
  TIMELINE,
} from "../VivianInvestigationGame";
import { VIVIAN_QUICK_CASES, WITNESS_CASE } from "../vivianQuickCases";
import { ask, askText, read, type MobileChapter, type MobileStage, type MobileStep } from "./types";

// Which records open each place, as on the website (isUnlocked in VivianInvestigationGame.tsx).
const PLACE_GATES: Record<string, string[]> = {
  archive: ["abertura"],
  mansion: ["police-report", "scott-denial"],
  hospital: ["hospital-closure"],
  church: ["charles-secret"],
  lake: ["funds-investigation"],
};

// Codes the phone can ask for: the ones whose origin is written in the case dossier.
const PHONE_CODE_LOCKS = ["katherine-cabinet", "gallery-safe"];

const places: MobileStage[] = PLACES.map((place) => {
  const gate = PLACE_GATES[place.id] ?? ["abertura"];
  const clues = CLUES.filter((clue) => clue.place === place.id);
  return {
    id: place.id,
    title: place.name,
    description: place.description,
    steps: [
      // On the phone every record is read first; its riddle comes right after it.
      ...clues.flatMap((clue): MobileStep[] => [
        read("document", clue.id, clue.title, clue.summary, {
          source: clue.source,
          note: clue.caution,
          audio: clue.audioSrc,
          requires: gate,
        }),
        ...RIDDLES.filter((riddle) => riddle.clueId === clue.id).map((riddle) =>
          askText(`enigma-${riddle.id}`, riddle.title, riddle.prompt, riddle.answers, {
            hint: riddle.hint,
            requires: [...new Set([clue.id, ...clues.slice(0, clues.indexOf(clue)).map((c) => c.id)])],
            success: "Resposta registrada no caderno.",
          }),
        ),
      ]),
      ...CODE_LOCKS.filter(
        (lock) => lock.place === place.id && PHONE_CODE_LOCKS.includes(lock.id),
      ).map((lock) =>
        askText(`codigo-${lock.id}`, lock.title, lock.prompt, [lock.code], {
          hint: lock.hint,
          requires: [...gate, "dossie-2"],
          success: lock.reward,
        }),
      ),
    ],
  };
});

const clueIds = CLUES.map((clue) => clue.id);

const board: MobileStep[] = [
  ...LINKS.map((link) =>
    ask(
      `ligacao-${link.id}`,
      link.title,
      "Quais dois registros, lidos juntos, sustentam esta leitura? Marque os dois.",
      CLUES.map((clue) => ({ id: clue.id, label: clue.title })),
      [...link.clues],
      { kind: "multi", requires: [...link.clues], success: link.insight },
    ),
  ),
  ask(
    "cronologia",
    "Cronologia",
    "Toque nos registros do mais antigo para o mais recente.",
    [...TIMELINE].reverse().map((item) => ({ id: item.id, label: item.label.replace(/ \(\d{4}\)$/, "") })),
    [...TIMELINE].sort((a, b) => a.year - b.year).map((item) => item.id),
    {
      kind: "order",
      requires: ["hospital-contract", "funds-investigation", "police-report", "hospital-closure"],
      success: TIMELINE.map((item) => item.label).join("\n"),
    },
  ),
  ...VIVIAN_DEDUCTIONS.map((deduction) =>
    ask(
      `deducao-${deduction.id}`,
      deduction.title,
      deduction.question,
      deduction.options.map((option) => ({ ...option })),
      [deduction.answer],
      {
        requires: deduction.sources.filter((source) => clueIds.includes(source)),
        success: deduction.insight,
      },
    ),
  ),
];

// Quick dossiers: the briefing is a file to read; its questions open only after it.
const quickCases: MobileStep[] = [
  read("story", "qc:witness-one-liar", WITNESS_CASE.title, WITNESS_CASE.instructions, {
    lines: WITNESS_CASE.statements.map((statement) => ({
      speaker: statement.speaker,
      text: statement.text,
    })),
    requires: [...WITNESS_CASE.requiredRecords],
  }),
  ask(
    "qc:witness-one-liar:answer",
    "Qual relato contradiz o relatório do xerife?",
    WITNESS_CASE.statements.map((item) => `${item.speaker}: ${item.text}`).join("\n\n"),
    WITNESS_CASE.statements.map((statement) => ({ id: statement.id, label: statement.speaker })),
    [WITNESS_CASE.answer],
    { requires: ["qc:witness-one-liar"], success: WITNESS_CASE.explanation },
  ),
  ...VIVIAN_QUICK_CASES.filter((item) => !item.logicGrid && item.steps.length > 0).flatMap(
    (item): MobileStep[] => [
      read(
        "document",
        `qc:${item.id}`,
        item.title,
        [item.briefing ?? item.summary, item.objective].filter(Boolean).join("\n\n"),
        {
          source: item.sourceReference,
          audio: item.audioSources?.[0]?.audioSrc,
          requires: item.requiredRecords.filter((record) => clueIds.includes(record)),
        },
      ),
      ...item.steps.map((step, index) =>
        ask(
          `qc:${item.id}:${step.id}`,
          `${item.title} · passo ${index + 1}`,
          step.question,
          step.options.map((option) => ({ ...option })),
          [step.answer],
          {
            requires: [
              `qc:${item.id}`,
              ...(index > 0 ? [`qc:${item.id}:${item.steps[index - 1]?.id}`] : []),
            ],
            success: step.explanation,
          },
        ),
      ),
    ],
  ),
];

export const VIVIAN_CHAPTER: MobileChapter = {
  id: "vivian",
  index: "Capítulo 06 · Painscreek",
  title: "O Caso Vivian Roberts",
  detail: "O arquivo investigativo e o catálogo de evidências.",
  stages: [
    {
      id: "abertura",
      title: "Painscreek, 1995",
      subtitle: "O caso que a cidade tentou esquecer",
      steps: [
        read(
          "story",
          "abertura",
          "O caso que a cidade tentou esquecer",
          "Vivian Roberts, esposa do prefeito Charles Roberts, foi morta em julho de 1995. A cidade de Painscreek nunca fechou a história.\n\nReconstrua as relações, compare os registros e descubra quais conexões resistem às evidências. Não confunda suspeita com prova.\n\nComece pelo dossiê do caso e depois percorra os cinco lugares, um registro de cada vez.",
          { audio: "/audio/painscreek/case-opening.wav" },
        ),
        ...CASE_DOSSIER.map((section, index) =>
          read(
            "story",
            `dossie-${index}`,
            section.title,
            section.items.map((item) => `• ${item}`).join("\n\n"),
            { requires: ["abertura"] },
          ),
        ),
      ],
    },
    ...places,
    {
      id: "quadro",
      title: "Quadro de evidências",
      description: "Ligações entre registros, cronologia e deduções.",
      steps: board,
    },
    {
      id: "desafios",
      title: "Desafios rápidos",
      description: "Cada desafio abre depois que você leu os registros em que ele se apoia.",
      steps: quickCases,
    },
  ],
};
