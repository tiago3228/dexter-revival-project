import { EVIDENCE, LOCATIONS, SUSPECTS } from "../DexterCase";
import { PAINSCREEK_DIALOGUES } from "../painscreekDialogues";
import { ask, askText, dialogue, read, type MobileChapter, type MobileStage, type MobileStep } from "./types";

// The tape and the receipt are behind the two code locks, as on the website (DexterCase.tsx).
const LOCKED: Record<string, string> = { tape: "cofre", receipt: "deposito" };
const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");

const evidenceStep = (id: string): MobileStep[] => {
  const item = EVIDENCE.find((entry) => entry.id === id);
  if (!item) return [];
  const lock = LOCKED[id];
  return [
    read("document", item.id, item.title, item.body, {
      source: item.location,
      requires: lock ? [lock] : ["abertura"],
    }),
  ];
};

const cofre = askText(
  "cofre",
  "O cofre de Eleanor",
  "O cofre aceita quatro dígitos. Descubra o código usando as evidências reunidas durante a investigação.",
  ["0427"],
  {
    requires: ["letter"],
    hint: "Eleanor escreveu a data-chave na carta que deixou. Observe como a data pode ser convertida em quatro dígitos.",
    success: "A fita estava escondida no forro do cofre.",
  },
);
const deposito = askText(
  "deposito",
  "Depósito do cais",
  "Procure as referências que conectam a fotografia ao depósito do cais. O cadeado aceita quatro dígitos.",
  ["7319"],
  {
    requires: ["photo"],
    hint: "Leia o verso da fotografia encontrada no arquivo do xerife. As duas referências ali devem ser combinadas em um único código.",
    success: "A caixa 19 contém o recibo que liga Renner ao depósito.",
  },
);

const places: MobileStage[] = LOCATIONS.map((place) => ({
  id: place.id,
  title: place.name,
  description: place.description,
  steps: [
    ...(place.id === "pier" ? [deposito] : []),
    ...place.evidence.flatMap(evidenceStep),
    ...(place.id === "house" ? [cofre] : []),
  ],
}));

const interrogations: MobileStep[] = SUSPECTS.flatMap((suspect) => {
  const id = slug(suspect.name);
  const scene = PAINSCREEK_DIALOGUES[suspect.name];
  const file = read(
    "testimony",
    `ficha-${id}`,
    `${suspect.name} · ${suspect.role}`,
    `Motivo: ${suspect.motive}\n\nÁlibi: ${suspect.alibi}\n\n“${suspect.interrogationResponse}”`,
    { audio: suspect.interrogationAudio, requires: ["abertura"] },
  );
  const question = ask(
    `confronto-${id}`,
    `Confrontar ${suspect.name}`,
    suspect.interrogationPrompt,
    EVIDENCE.map((item) => ({ id: item.id, label: item.title })),
    [suspect.interrogationEvidence],
    { requires: [file.id, suspect.interrogationEvidence], success: suspect.contradiction },
  );
  return scene ? [file, question, dialogue(`conversa-${id}`, scene, [question.id])] : [file, question];
});

export const GREYBRIDGE_CHAPTER: MobileChapter = {
  id: "painscreek",
  index: "Capítulo 03 · Greybridge",
  title: "O Segredo de Greybridge",
  detail: "Os arquivos forenses de Greybridge.",
  stages: [
    {
      id: "abertura",
      title: "O arquivo reaberto",
      steps: [
        read(
          "story",
          "abertura",
          "A morte de Eleanor Whitmore",
          "A investigação oficial sobre a morte de Eleanor Whitmore terminou cedo demais. A casa foi preservada como se a proprietária fosse voltar a qualquer momento, e os registros estão espalhados por cinco lugares de Greybridge: a casa, o arquivo do xerife, o hospital, a capela e o cais antigo.\n\nPercorra cada lugar, leia o que ficou guardado e só então confronte as versões de Paul Renner, do Dr. Henry Vale e do pastor Matthew Cole.",
        ),
      ],
    },
    ...places,
    {
      id: "deducoes",
      title: "Deduções",
      subtitle: "Reconstrução temporal e análise forense",
      steps: [
        ask(
          "timeline",
          "Reconstrução temporal",
          "A versão oficial diz que Renner deixou o posto antes do crime e não retornou. O livro de entrada tem duas marcações; a fita coloca em dúvida o local do encontro. Qual conclusão é sustentada pelas evidências?",
          [
            { id: "a", label: "A fita prova que Eleanor nunca saiu de casa." },
            {
              id: "b",
              label:
                "O registro de retorno contradiz o álibi de Renner; a fita também contém um detalhe temporal impossível.",
            },
            { id: "c", label: "O sino confirma que o encontro ocorreu na capela naquela noite." },
          ],
          ["b"],
          {
            requires: ["log", "tape"],
            hint: "Compare as duas marcações do livro de entrada com o detalhe do sino mencionado na fita.",
            success:
              "Dedução confirmada: o álibi de Renner não se sustenta e a gravação não pode ser interpretada literalmente.",
          },
        ),
        ask(
          "forensics",
          "Análise forense · Dexter",
          "A ausência de sangue no corredor, o detergente nas mãos e a tinta azul sob as unhas sugerem que a vítima tocou em algo pouco antes de morrer. Qual evidência conecta a vítima ao depósito?",
          [
            { id: "a", label: "O detergente prova que Eleanor limpou a casa inteira." },
            {
              id: "b",
              label:
                "A tinta azul sob as unhas combina com o recibo recém-impresso e limpo do depósito.",
            },
            { id: "c", label: "A ausência de sangue prova que a morte foi natural." },
          ],
          ["b"],
          {
            requires: ["autopsy", "receipt"],
            hint: "Procure outro item do caso que tenha tinta azul.",
            success: "Análise validada: a tinta conecta o contato de Eleanor ao recibo do depósito.",
          },
        ),
      ],
    },
    {
      id: "interrogatorios",
      title: "Interrogatórios",
      description: "Confronte cada versão com o registro que a põe em dúvida.",
      steps: interrogations,
    },
    {
      id: "conclusao",
      title: "Conclusão do caso",
      steps: [
        ask(
          "acusar",
          "Quem responde pela morte de Eleanor?",
          "Selecione o suspeito e confronte sua escolha com os registros, o recibo e a análise.",
          SUSPECTS.map((suspect) => ({ id: slug(suspect.name), label: suspect.name })),
          [slug("Paul Renner")],
          {
            requires: ["cofre", "deposito", "timeline", "forensics"],
            success:
              "Caso reconstruído. Renner usou seu retorno não registrado para voltar à casa de Eleanor, limpou a cena e alterou o arquivo. A tinta azul e o recibo do depósito ligam a vítima à caixa escondida; a fita foi deixada para que alguém percebesse a contradição do sino. A investigação oficial terminou cedo demais — e agora Dexter sabe por quê.",
          },
        ),
      ],
    },
  ],
};
