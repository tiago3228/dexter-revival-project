import {
  BLACK_PINE_ARTIFACTS,
  BLACK_PINE_ARTIFACT_SOLUTION,
  BLACK_PINE_CLUES,
  BLACK_PINE_INTERVIEWS,
  BLACK_PINE_LOCATIONS,
  BLACK_PINE_LOCATION_SOLUTION,
  BLACK_PINE_PEOPLE,
  BLACK_PINE_RECORDS,
  BLACK_PINE_TIMELINE,
  BLACK_PINE_VERDICTS,
} from "../blackPineCase";
import {
  BLACK_PINE_DLC_LOCATIONS,
  BLACK_PINE_DLC_OBJECTS,
  BLACK_PINE_DLC_RECORDS,
  BLACK_PINE_DLC_SOLUTION,
  BLACK_PINE_DLC_SUSPECTS,
} from "../blackPineDlcCase";
import { ask, read, type MobileChapter } from "./types";

const recordIds = BLACK_PINE_RECORDS.map((record) => `registro-${record.id}`);

export const BLACK_PINE_CHAPTER: MobileChapter = {
  id: "blackpine",
  index: "Capítulo 07 · Black Pine, Maine",
  title: "O Quarto 17",
  detail: "O desaparecimento de Whitmore, sem confundir fatos com lendas.",
  stages: [
    {
      id: "cronologia",
      title: "O que aconteceu",
      subtitle: "Outubro de 1987",
      steps: BLACK_PINE_TIMELINE.map((item, index) =>
        read("story", `tempo-${item.id}`, item.title, item.text, {
          source: item.when,
          requires: index > 0 ? [`tempo-${BLACK_PINE_TIMELINE[index - 1]?.id}`] : [],
        }),
      ),
    },
    {
      id: "registros",
      title: "Registros",
      steps: BLACK_PINE_RECORDS.map((record) =>
        read("document", `registro-${record.id}`, record.title, record.text, {
          requires: BLACK_PINE_TIMELINE.map((item) => `tempo-${item.id}`),
        }),
      ),
    },
    {
      id: "entrevistas",
      title: "Entrevistas",
      steps: BLACK_PINE_INTERVIEWS.map((interview) =>
        read("testimony", `entrevista-${interview.id}`, interview.name, "", {
          lines: [
            { speaker: "Pergunta", text: interview.question },
            { speaker: interview.name, text: interview.answer },
          ],
          note: interview.clue,
          requires: recordIds.slice(0, 1),
        }),
      ),
    },
    {
      id: "grade",
      title: "Grade de associações",
      description: "Cenas e evidências, não a última localização de cada pessoa.",
      steps: [
        read(
          "story",
          "pistas-grade",
          "Pistas da grade",
          BLACK_PINE_CLUES.map((clue) => `• ${clue}`).join("\n\n"),
          { requires: BLACK_PINE_INTERVIEWS.map((interview) => `entrevista-${interview.id}`) },
        ),
        ...BLACK_PINE_PEOPLE.flatMap((person) => [
          ask(
            `local-${person.id}`,
            `${person.name} · locais`,
            `${person.role}. A quais locais as pistas associam ${person.name}? Marque todos.`,
            BLACK_PINE_LOCATIONS.map((location) => ({ id: location.id, label: location.label })),
            [...BLACK_PINE_LOCATION_SOLUTION[person.id]],
            { kind: "multi", requires: ["pistas-grade"], success: "Associação sustentada pelas pistas." },
          ),
          ask(
            `objeto-${person.id}`,
            `${person.name} · evidência`,
            `Qual evidência as pistas associam a ${person.name}?`,
            BLACK_PINE_ARTIFACTS.map((artifact) => ({ id: artifact.id, label: artifact.label })),
            [BLACK_PINE_ARTIFACT_SOLUTION[person.id]],
            { requires: ["pistas-grade"], success: "Associação sustentada pelas pistas." },
          ),
        ]),
      ],
    },
    {
      id: "veredito",
      title: "Veredito",
      steps: [
        ask(
          "veredito",
          "O que os registros sustentam?",
          "Escolha a conclusão que não vai além das evidências.",
          BLACK_PINE_VERDICTS.map((verdict) => ({
            id: verdict.id,
            label: verdict.title,
            feedback: verdict.correct ? undefined : verdict.text,
          })),
          BLACK_PINE_VERDICTS.filter((verdict) => verdict.correct).map((verdict) => verdict.id),
          {
            requires: recordIds,
            success: BLACK_PINE_VERDICTS.find((verdict) => verdict.correct)?.text,
          },
        ),
      ],
    },
  ],
};

const dlcRecords = BLACK_PINE_DLC_RECORDS.map((record) => `registro-${record.id}`);

export const BLACK_PINE_DLC_CHAPTER: MobileChapter = {
  id: "blackpine-dlc",
  index: "Expansão · Capítulo 10",
  title: "A Moeda 217",
  detail: "O armário da estação e um sinal fora do arquivo principal.",
  stages: [
    {
      id: "registros",
      title: "Registros da estação",
      steps: BLACK_PINE_DLC_RECORDS.map((record) =>
        read("document", `registro-${record.id}`, record.title, record.text),
      ),
    },
    {
      id: "veredito",
      title: "Quem, o quê e onde",
      description: "As três respostas precisam fechar com os quatro registros.",
      steps: [
        ask(
          "suspeito",
          "Quem retirou a chave e conhecia o sinal?",
          "Cruze o livro de chaves com o registro de rádio.",
          BLACK_PINE_DLC_SUSPECTS.map((item) => ({ ...item })),
          [BLACK_PINE_DLC_SOLUTION.suspect],
          { requires: dlcRecords, success: "Resposta sustentada pelos registros." },
        ),
        ask(
          "objeto",
          "Qual objeto está no centro do caso?",
          "Procure o item que alguém tentou alterar.",
          BLACK_PINE_DLC_OBJECTS.map((item) => ({ ...item })),
          [BLACK_PINE_DLC_SOLUTION.object],
          { requires: dlcRecords, success: "Resposta sustentada pelos registros." },
        ),
        ask(
          "local",
          "Onde o sinal foi dado?",
          "Volte à fotografia e ao horário do relógio.",
          BLACK_PINE_DLC_LOCATIONS.map((item) => ({ ...item })),
          [BLACK_PINE_DLC_SOLUTION.location],
          { requires: dlcRecords, success: "Resposta sustentada pelos registros." },
        ),
      ],
    },
  ],
};
