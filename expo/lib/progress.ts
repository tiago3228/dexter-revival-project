import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMemo, useSyncExternalStore } from "react";

import { syncChapterProgress } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";
import type { Chapter } from "./play";
import { getAccessToken } from "./supabase-auth";

// What was read and answered lives on this phone first; with an account it is also kept there.
const KEY = "chapter-progress-v1";
const LEGACY_QUICK_CASES_KEY = "quick-cases-completed-v1";

export type SyncState = "local" | "syncing" | "synced" | "failed";
type ChapterProgress = { done: string[]; picks: Record<string, string> };
type Snapshot = { chapters: Record<string, ChapterProgress>; last: string | null; sync: SyncState };

let snapshot: Snapshot = { chapters: {}, last: null, sync: "local" };
let legacyQuickCases: string[] = [];
const listeners = new Set<() => void>();

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

function persist(next: Partial<Snapshot>) {
  set(next);
  AsyncStorage.setItem(KEY, JSON.stringify({ chapters: snapshot.chapters, last: snapshot.last })).catch(() => {});
}

const loaded = Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(LEGACY_QUICK_CASES_KEY)])
  .then(([raw, legacy]) => {
    const parsed = raw ? (JSON.parse(raw) as Partial<Snapshot>) : null;
    if (parsed?.chapters && typeof parsed.chapters === "object") {
      set({ chapters: parsed.chapters, last: typeof parsed.last === "string" ? parsed.last : null });
    }
    const old: unknown = legacy ? JSON.parse(legacy) : [];
    if (Array.isArray(old)) legacyQuickCases = old.filter((id): id is string => typeof id === "string");
  })
  .catch(() => {});

const empty: ChapterProgress = { done: [], picks: {} };

function merge(chapterId: string, done: readonly string[], picks: Record<string, string> = {}) {
  const current = snapshot.chapters[chapterId] ?? empty;
  const nextDone = [...new Set([...current.done, ...done])];
  if (nextDone.length === current.done.length && Object.keys(picks).length === 0) return false;
  persist({
    chapters: { ...snapshot.chapters, [chapterId]: { done: nextDone, picks: { ...current.picks, ...picks } } },
  });
  return true;
}

/** Quick cases finished in the first version of the app stay finished inside the Vivian chapter. */
export function adoptLegacyQuickCases(vivian: Chapter) {
  void loaded.then(() => {
    if (legacyQuickCases.length === 0) return;
    const ids = vivian.stages
      .flatMap((stage) => stage.steps)
      .map((step) => step.id)
      .filter((id) => legacyQuickCases.some((caseId) => id === `qc:${caseId}` || id.startsWith(`qc:${caseId}:`)));
    merge("vivian", ids);
  });
}

export async function syncProgress(): Promise<void> {
  await loaded;
  if (!isBackendAvailable() || !(await getAccessToken())) {
    set({ sync: "local" });
    return;
  }
  set({ sync: "syncing" });
  try {
    const result = await syncChapterProgress({
      chapters: Object.entries(snapshot.chapters).map(([id, value]) => ({
        id,
        done: value.done,
        picks: Object.entries(value.picks).map(([step, option]) => ({ step, option })),
      })),
    });
    for (const entry of result.chapters) {
      merge(entry.id, entry.done, Object.fromEntries(entry.picks.map((pick) => [pick.step, pick.option])));
    }
    set({ sync: "synced" });
  } catch {
    set({ sync: "failed" });
  }
}

export function markDone(chapterId: string, stepId: string, pick?: string) {
  if (merge(chapterId, [stepId], pick ? { [stepId]: pick } : {})) void syncProgress();
}

export function openedChapter(chapterId: string) {
  if (snapshot.last !== chapterId) persist({ last: chapterId });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useProgress(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

export function useChapterProgress(chapterId: string): { done: Set<string>; picks: Record<string, string> } {
  const { chapters } = useProgress();
  const entry = chapters[chapterId] ?? empty;
  return useMemo(() => ({ done: new Set(entry.done), picks: entry.picks }), [entry]);
}
