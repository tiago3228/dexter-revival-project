import { DOCUMENTS, HINTS, TESTIMONIES } from "../MonroeCase";
import { MONROE_DIALOGUES } from "../monroeDialogues";
import { ask, dialogue, read, type MobileChapter, type MobileStep } from "./types";

const testimonies: MobileStep[] = TESTIMONIES.flatMap((item) => {
  const scene = MONROE_DIALOGUES[item.id];
  const transcript = read("testimony", `dep-${item.id}`, item.title, item.body, {
    audio: item.audio,
    requires: ["briefing"],
  });
  return scene ? [transcript, dialogue(`conversa-${item.id}`, scene, [transcript.id])] : [transcript];
});

const docs = (ids: string[], requires: string[]): MobileStep[] =>
  DOCUMENTS.filter((item) => ids.includes(item.id)).map((item) =>
    read("document", item.id, item.title, item.body, { image: item.image, requires }),
  );

// The four objectives and their answers follow the website's chapter (MonroeCase.tsx).
export const MONROE_CHAPTER: MobileChapter = {
  id: "monroe",
  index: "Capítulo 02 · Greenfield",
  title: "O Caso Monroe",
  detail: "Depoimentos, documentos e evidências do dossiê.",
  stages: [
    {
      id: "briefing",
      title: "Homicídios · Arquivo Greenfield",
      subtitle: "20/05/2023",
      steps: [
        read(
          "story",
          "briefing",
          "O Caso Monroe",
          "Você foi convocado para auxiliar em um caso de grande repercussão. O advogado Jonathan Monroe foi encontrado morto no escritório de sua casa, em Greenfield, depois de uma noite de trabalho. A ligação para a polícia foi feita por Monica Monroe quando ela voltou de uma viagem em 21 de maio de 2023.\n\nO cofre da residência guardava as economias do casal, mas há sinais de que dinheiro desapareceu. Jonathan também mantinha encontros com um cliente não oficial, alguém que não aparece no laptop nem nos arquivos do escritório.\n\nO dossiê reúne cinco pessoas de interesse: Monica Monroe, Richard Stevens, Daniel Thompson, Emily Parker e Jacob Kline. Cada depoimento pode ser lido ou ouvido; as faturas, mensagens, páginas de diário e registros visuais precisam ser comparados.\n\nSua missão: descobrir o cliente secreto, identificar quem mentiu sobre o álibi, entender o que essa pessoa sabia e apontar quem matou Jonathan e com quem trabalhou.",
          {
            note: "Nem tudo será evidente à primeira vista. Algumas pistas só fazem sentido quando cruzadas com depoimentos e imagens posteriores.",
          },
        ),
      ],
    },
    {
      id: "depoimentos",
      title: "Depoimentos",
      subtitle: "Cinco pessoas de interesse",
      description: "Leia ou ouça cada depoimento. As conversas com Dexter são opcionais.",
      steps: testimonies,
    },
    {
      id: "objetivo-1",
      title: "Objetivo 1 · O cliente secreto",
      description:
        "O cliente secreto aparece no e-mail de Jonathan e em uma visita que não consta nos arquivos.",
      steps: [
        ...docs(["email-client", "diary-early"], ["briefing"]),
        ask(
          "objetivo-1",
          "Quem era o cliente secreto?",
          "Cruze o e-mail de Jonathan com os depoimentos.",
          [
            { id: "jacob", label: "Jacob Kline" },
            { id: "daniel", label: "Daniel Thompson" },
            { id: "emily", label: "Emily Parker" },
          ],
          ["jacob"],
          {
            requires: ["email-client", "diary-early", "dep-jacob", "dep-daniel", "dep-emily"],
            hint: HINTS[1],
            success: "Objetivo 1 resolvido: o cliente secreto era Jacob Kline.",
          },
        ),
      ],
    },
    {
      id: "objetivo-2",
      title: "Objetivo 2 · O álibi falso",
      description: "Compare álibis com evidências externas, especialmente a notícia da gala.",
      steps: [
        ...docs(["hotel-carvelle", "hotel-luxe", "receipt", "newspaper"], ["objetivo-1"]),
        ask(
          "objetivo-2",
          "Quem mentiu sobre o álibi?",
          "Não aceite um álibi só porque alguém disse que outra pessoa pode confirmar.",
          [
            { id: "monica", label: "Monica Monroe" },
            { id: "richard", label: "Richard Stevens" },
            { id: "daniel", label: "Daniel Thompson" },
            { id: "emily", label: "Emily Parker" },
          ],
          ["richard"],
          {
            requires: [
              "hotel-carvelle",
              "hotel-luxe",
              "receipt",
              "newspaper",
              "dep-monica",
              "dep-richard",
            ],
            hint: HINTS[2],
            success: "Objetivo 2 resolvido: Richard mentiu sobre o álibi.",
          },
        ),
      ],
    },
    {
      id: "objetivo-3",
      title: "Objetivo 3 · O que Richard sabia",
      description: "O dinheiro desaparecido transforma a discussão profissional em chantagem.",
      steps: [
        ...docs(["sms-richard", "draft", "diary-final"], ["objetivo-2"]),
        ask(
          "objetivo-3",
          "O que Richard sabia?",
          "Leia a mensagem apagada, o rascunho de Jonathan e a última página do diário.",
          [
            { id: "money", label: "Sabia do dinheiro desaparecido e encontraria Jonathan às 20h" },
            { id: "rivalry", label: "Sabia apenas da rivalidade profissional" },
            { id: "nothing", label: "Não sabia nada e iria ao hotel" },
          ],
          ["money"],
          {
            requires: ["sms-richard", "draft", "diary-final"],
            hint: HINTS[3],
            success:
              "Objetivo 3 resolvido: Richard sabia do dinheiro desaparecido e ia encontrar Jonathan.",
          },
        ),
      ],
    },
    {
      id: "objetivo-4",
      title: "Objetivo 4 · Quem matou Jonathan",
      description: "Escolha a dupla que explica motivo, oportunidade e ligação.",
      steps: [
        ...docs(["jacob-sms", "military"], ["objetivo-3"]),
        ask(
          "objetivo-4",
          "Quem matou Jonathan, e com quem?",
          "A solução precisa explicar o dinheiro, a raiva de Emily e por que Richard escondia algo.",
          [
            { id: "emily-richard", label: "Emily Parker, com Richard Stevens" },
            {
              id: "jacob-daniel",
              label: "Jacob Kline, com Daniel Thompson",
              feedback:
                "Hipótese registrada, mas as faturas de hotel colocam Daniel fora de Greenfield e essa leitura deixa contradições sem resposta.",
            },
            {
              id: "monica-alone",
              label: "Monica Monroe, sozinha",
              feedback:
                "Hipótese registrada, mas a fatura do Luxe Hotel coloca Monica fora de Greenfield e várias provas ficam sem explicação.",
            },
          ],
          ["emily-richard"],
          {
            requires: ["jacob-sms", "military", "objetivo-3"],
            hint: HINTS[4],
            success:
              "Caso Monroe solucionado: Emily matou Jonathan e Richard estava trabalhando com ela.",
          },
        ),
      ],
    },
  ],
};
