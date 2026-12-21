import { ACTS, EVIDENCE, SUSPECTS, WINCHESTER_DIALOGUES, WINCHESTER_ENDINGS } from "../WinchesterCase";
import { ask, dialogue, read, type MobileChapter, type MobileStage, type MobileStep } from "./types";

// What each act needs before the next one opens, as on the website (WinchesterCase.tsx).
const ACT_GATES = [
  ["blood", "clock"],
  ["camera", "autopsy"],
  ["sam", "dean"],
  ["archive", "family"],
  ["ledger", "symbol"],
];

const INTERACTIONS: Record<string, MobileStep> = {
  "route-map": ask(
    "rota",
    "A rota de Mateo",
    "Qual rota coincide com o intervalo da câmera às 03h11?",
    [
      { id: "main-road", label: "Avenida principal" },
      { id: "service-road", label: "Estrada de serviço" },
      { id: "canal", label: "Margem do canal" },
    ],
    ["service-road"],
    {
      requires: ["route-map", "camera"],
      success:
        "Rota confirmada: a estrada de serviço cruza o apagão às 03h11 e termina na entrada de manutenção.",
    },
  ),
  manifest: ask(
    "lote",
    "O lote do manifesto",
    "Qual lote coincide com o peso preservado na via carbono?",
    [
      { id: "lot-09", label: "Lote 09" },
      { id: "lot-17", label: "Lote 17" },
      { id: "lot-31", label: "Lote 31" },
    ],
    ["lot-09"],
    {
      requires: ["manifest"],
      hint: "Tente cruzar o número com o Armazém 9.",
      success: "Lote confirmado: o número 09 liga a caixa ao inventário oculto do armazém.",
    },
  ),
};

const acts: MobileStage[] = ACTS.map((act, index) => {
  const gate = index === 0 ? ["abertura"] : (ACT_GATES[index - 1] ?? []);
  return {
    id: `ato-${index + 1}`,
    title: `Ato ${index + 1} · ${act.title}`,
    subtitle: act.subtitle,
    description: act.desc,
    steps: EVIDENCE.filter((item) => item.act === index).flatMap((item) => {
      const file = read("document", item.id, item.title, item.detail, {
        source: `${item.source} · ${item.category}`,
        audio: item.audio,
        requires: gate,
      });
      const extra = INTERACTIONS[item.id];
      return extra ? [file, extra] : [file];
    }),
  };
});

const interviews: MobileStep[] = [
  ...SUSPECTS.map((person) =>
    dialogue(
      `entrevista-${person.id}`,
      {
        title: person.name,
        subtitle: `${person.role} · ${person.clue}`,
        audioSrc: person.audio,
        opening: person.dialogue ?? [
          { speaker: "Dexter", text: person.question },
          { speaker: person.name, text: person.answer },
        ],
        choices: [],
      },
      ACT_GATES[0],
    ),
  ),
  ...Object.values(WINCHESTER_DIALOGUES).map((scene) =>
    dialogue(
      `conversa-${scene.id}`,
      {
        title: scene.name,
        subtitle: scene.role,
        audioSrc: scene.audioSrc,
        opening: scene.opening,
        choices: scene.followUps,
      },
      ACT_GATES[2],
    ),
  ),
];

const ending = (id: keyof typeof WINCHESTER_ENDINGS, label: string) => ({
  id,
  label,
  feedback: `${WINCHESTER_ENDINGS[id].title} — ${WINCHESTER_ENDINGS[id].subtitle}\n\n${WINCHESTER_ENDINGS[id].text}`,
});

export const WINCHESTER_CHAPTER: MobileChapter = {
  id: "winchester",
  index: "Capítulo 05 · Miami / Docas",
  title: "O Sangue dos Condenados",
  detail: "Homicídios com evidências que desafiam a perícia.",
  stages: [
    {
      id: "abertura",
      title: "Canal de Miami",
      steps: [
        read(
          "story",
          "abertura",
          "Uma cena montada",
          `${ACTS.map((act) => act.desc).slice(0, 3).join("\n\n")}\n\nO caso avança em seis atos. Em cada um, leia os vestígios antes de seguir adiante.`,
        ),
      ],
    },
    ...acts,
    {
      id: "entrevistas",
      title: "Entrevistas",
      description: "Depoimentos e conversas fora do relatório.",
      steps: interviews,
    },
    {
      id: "conclusao",
      title: "Conclusão",
      subtitle: "Cada escolha leva a um final diferente",
      steps: [
        ask(
          "final",
          "Como Dexter fecha o arquivo?",
          "Escolha uma conclusão. A hipótese sobrenatural só se confirma se a cadeia de provas for consistente.",
          [
            ending("false", "Encerrar com o que a polícia consegue provar."),
            ending("partial", "Expor o encobrimento, sem concluir o inexplicável."),
            ending("true", "Sustentar a prova forense, a linha histórica e o testemunho."),
            ending("sam", "Manter o círculo intacto e cruzar o padrão histórico, com Sam."),
            ending("dean", "Retirar a testemunha primeiro e selar o armazém, com Dean."),
            ending("dexter", "Preservar uma cópia fora do circuito e manter a decisão final consigo."),
            ending("secret", "Abrir o dossiê secreto, com todas as provas reunidas."),
          ],
          [],
          {
            open: true,
            requires: [...EVIDENCE.map((item) => item.id), "rota", "lote"],
          },
        ),
      ],
    },
  ],
};
