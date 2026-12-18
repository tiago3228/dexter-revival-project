import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { isSyncedKey, resolveConflict } from "@/lib/cloudSave";

describe("progresso compartilhado entre site e aplicativo", () => {
  it("sincroniza o progresso dos casos, mas não o volume do áudio", () => {
    expect(isSyncedKey("vivian-playable-investigation-v1")).toBe(true);
    expect(isSyncedKey("dexter-case-progress-blackpine-v1")).toBe(true);
    expect(isSyncedKey("dexter-music-volume")).toBe(false);
    expect(isSyncedKey("theme")).toBe(false);
  });

  it("preserva a investigação do site e soma os desafios concluídos no celular", () => {
    const local = JSON.stringify({ found: ["police-report"], completedQuickCases: ["a"] });
    const remote = JSON.stringify({ completedQuickCases: ["b"] });
    const merged = JSON.parse(
      resolveConflict("vivian-playable-investigation-v1", local, remote, true),
    ) as { found: string[]; completedQuickCases: string[] };
    expect(merged.found).toEqual(["police-report"]);
    expect([...merged.completedQuickCases].sort()).toEqual(["a", "b"]);
  });

  it("mantém o registro salvo mais recente de um capítulo", () => {
    const older = JSON.stringify({ version: 1, savedAt: 10, state: { step: 1 } });
    const newer = JSON.stringify({ version: 1, savedAt: 20, state: { step: 4 } });
    expect(resolveConflict("dexter-case-progress-threshold-v1", older, newer, false)).toBe(newer);
    expect(resolveConflict("dexter-case-progress-threshold-v1", newer, older, true)).toBe(newer);
  });
});
