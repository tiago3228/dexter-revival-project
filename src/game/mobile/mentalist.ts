import { CLUES, SUSPECTS, SUSPECT_DIALOGUES, SUSPECT_VOICE_PATHS } from "../MentalistCase";
import { DEXTER_JANE_DIALOGUE, RED_JOHN_SUSPECT_DIALOGUES } from "../redJohnDialogues";
import { ask, dialogue, read, type MobileChapter, type MobileStep } from "./types";

const clueIds = CLUES.map((clue) => clue.id);

const interrogations: MobileStep[] = SUSPECTS.flatMap((suspect) => {
  const scene = RED_JOHN_SUSPECT_DIALOGUES[suspect.id];
  const file = read(
    "testimony",
    `ficha-${suspect.id}`,
    `${suspect.name} · ${suspect.role}`,
    `${suspect.detail}\n\n“${SUSPECT_DIALOGUES[suspect.id]}”`,
    { audio: SUSPECT_VOICE_PATHS[suspect.id], requires: clueIds },
  );
  const question = ask(
    `confronto-${suspect.id}`,
    `Confrontar ${suspect.name}`,
    "Qual pista você põe na mesa para confrontar esta versão?",
    CLUES.map((clue) => ({ id: clue.id, label: clue.title })),
    [suspect.correctEvidence],
    {
      requires: [file.id],
      success: "Escolha relevante: esta é a pista que toca diretamente na versão do suspeito.",
    },
  );
  return scene
    ? [file, question, dialogue(`conversa-${suspect.id}`, scene, [question.id])]
    : [file, question];
});

export const MENTALIST_CHAPTER: MobileChapter = {
  id: "mentalist",
  index: "Capítulo 04 · Miami / CBI",
  title: "O Mentalista: O Caso Red John",
  detail: "As evidências de Dexter e Patrick Jane.",
  stages: [
    {
      id: "abertura",
      title: "Uma assinatura em Miami",
      steps: [
        read(
          "story",
          "abertura",
          "O sorriso de Red John",
          "Dexter Morgan precisa recorrer a Patrick Jane quando uma assinatura de Red John surge numa cena em Miami.\n\nHá três nomes no quadro: Thomas McAllister, xerife do condado; Gale Bertram, diretor do CBI; e Bret Stiles, líder da Visualize. Antes de confrontar qualquer um deles, reúna as seis pistas.",
          {
            note: "Caso inspirado no arco mais famoso de O Mentalista; esta investigação é uma história original do jogo.",
          },
        ),
      ],
    },
    {
      id: "pistas",
      title: "Pistas",
      description: "Seis vestígios em cinco lugares.",
      steps: [
        ...CLUES.map((clue) =>
          read("document", clue.id, clue.title, clue.text, {
            source: clue.place,
            requires: ["abertura"],
          }),
        ),
        dialogue("dexter-jane", DEXTER_JANE_DIALOGUE, ["smile"]),
      ],
    },
    {
      id: "interrogatorios",
      title: "Interrogatórios",
      description: "Ouça cada versão e escolha a pista que a confronta.",
      steps: interrogations,
    },
    {
      id: "acusacao",
      title: "Acusação",
      steps: [
        ask(
          "acusar",
          "Quem é Red John?",
          "Aponte o nome que as pistas sustentam.",
          SUSPECTS.map((suspect) => ({ id: suspect.id, label: `${suspect.name} · ${suspect.role}` })),
          ["mcallister"],
          {
            requires: SUSPECTS.map((suspect) => `confronto-${suspect.id}`),
            hint: "Volte ao livro de acesso e à fibra de uniforme.",
            success:
              "DEXTER: A autoridade que controlava a cena tentou controlar também a narrativa. JANE: Exatamente. Thomas McAllister é Red John.",
          },
        ),
      ],
    },
  ],
};
