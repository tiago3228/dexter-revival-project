import { describe, expect, test } from "bun:test";

import { checkAnswer, isOpen, missingFor, nextStep, type Chapter, type Step } from "./play";

const step = (id: string, extra: Partial<Step> = {}): Step => ({
  id,
  type: "read",
  kind: "document",
  title: id,
  body: "",
  source: null,
  note: null,
  imageUrl: null,
  imageCaption: null,
  audioUrl: null,
  lines: [],
  choices: [],
  hint: null,
  options: [],
  answers: [],
  open: false,
  success: null,
  requires: [],
  ...extra,
});

const chapter: Chapter = {
  id: "c",
  index: "",
  title: "",
  detail: "",
  stages: [
    {
      id: "s",
      title: "",
      subtitle: null,
      description: null,
      steps: [
        step("historia", { kind: "story" }),
        step("relatorio", { requires: ["historia"] }),
        step("pergunta", { type: "ask", kind: "choice", requires: ["relatorio"], answers: ["a"] }),
      ],
    },
  ],
};
const question = chapter.stages[0]!.steps[2]!;

describe("a história vem antes das perguntas", () => {
  test("a pergunta fica fechada até o arquivo ser lido", () => {
    expect(isOpen(question, new Set(["historia"]))).toBe(false);
    expect(missingFor(question, chapter, new Set(["historia"])).map((item) => item.id)).toEqual(["relatorio"]);
    expect(isOpen(question, new Set(["historia", "relatorio"]))).toBe(true);
  });

  test("o próximo passo é sempre a leitura que falta", () => {
    expect(nextStep(chapter, new Set())?.id).toBe("historia");
    expect(nextStep(chapter, new Set(["historia"]))?.id).toBe("relatorio");
    expect(nextStep(chapter, new Set(["historia", "relatorio"]))?.id).toBe("pergunta");
    expect(nextStep(chapter, new Set(["historia", "relatorio", "pergunta"]))).toBeUndefined();
  });
});

describe("conferência de respostas", () => {
  test("resposta digitada ignora acentos, maiúsculas e pontuação", () => {
    const typed = step("t", { type: "ask", kind: "text", answers: ["relatório policial", "03/18"] });
    expect(checkAnswer(typed, " Relatorio  Policial ")).toBe(true);
    expect(checkAnswer(typed, "0318")).toBe(true);
    expect(checkAnswer(typed, "")).toBe(false);
    expect(checkAnswer(typed, "carta")).toBe(false);
  });

  test("sequência exige a ordem exata; marcação múltipla exige o conjunto exato", () => {
    const order = step("o", { type: "ask", kind: "order", answers: ["a", "b", "c"] });
    expect(checkAnswer(order, ["a", "b", "c"])).toBe(true);
    expect(checkAnswer(order, ["b", "a", "c"])).toBe(false);
    const multi = step("m", { type: "ask", kind: "multi", answers: ["a", "b"] });
    expect(checkAnswer(multi, ["b", "a"])).toBe(true);
    expect(checkAnswer(multi, ["a"])).toBe(false);
    expect(checkAnswer(multi, ["a", "b", "c"])).toBe(false);
  });
});
