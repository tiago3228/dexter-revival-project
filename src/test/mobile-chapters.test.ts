import { describe, expect, it } from "vitest";

import { MOBILE_CHAPTERS, findScriptProblems } from "@/game/mobile";

describe("roteiros dos capítulos no celular", () => {
  it("traz os dez capítulos do menu do site", () => {
    expect(MOBILE_CHAPTERS.map((chapter) => chapter.id)).toEqual([
      "ortega",
      "monroe",
      "painscreek",
      "mentalist",
      "winchester",
      "vivian",
      "blackpine",
      "sparrowhollow",
      "threshold",
      "blackpine-dlc",
    ]);
  });

  it.each(MOBILE_CHAPTERS.map((chapter) => [chapter.id, chapter] as const))(
    "%s: todo passo pode ser aberto e toda pergunta tem resposta",
    (_id, chapter) => {
      expect(findScriptProblems(chapter)).toEqual([]);
    },
  );

  it.each(MOBILE_CHAPTERS.map((chapter) => [chapter.id, chapter] as const))(
    "%s: a história vem antes das perguntas",
    (_id, chapter) => {
      const steps = chapter.stages.flatMap((stage) => stage.steps);
      expect(steps[0]?.type).toBe("read");
      const reads = new Set(steps.filter((step) => step.type === "read").map((step) => step.id));
      const byId = new Map(steps.map((step) => [step.id, step]));
      // Every question depends, directly or through earlier questions, on something to read.
      const leansOnReading = (id: string, seen = new Set<string>()): boolean => {
        if (reads.has(id)) return true;
        if (seen.has(id)) return false;
        seen.add(id);
        return (byId.get(id)?.requires ?? []).some((needed) => leansOnReading(needed, seen));
      };
      for (const step of steps.filter((item) => item.type === "ask")) {
        expect(leansOnReading(step.id), `${step.id} não exige leitura`).toBe(true);
      }
    },
  );
});
