import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

import { getChapter, listChapters } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";
import type { Chapter, ChapterSummary } from "./play";
import { adoptLegacyQuickCases } from "./progress";

type Status = "loading" | "ready" | "error" | "unavailable";
type Store = {
  status: Status;
  summaries: ChapterSummary[];
  chapters: Record<string, Chapter>;
  chapterStatus: Record<string, Status>;
};

// Chapters come from the game's own source; the last copy is kept so a chapter already opened plays offline.
const LIST_KEY = "chapters-v1";
const chapterKey = (id: string) => `chapter-v1:${id}`;

let store: Store = { status: "loading", summaries: [], chapters: {}, chapterStatus: {} };
const listeners = new Set<() => void>();
let started = false;

function set(next: Partial<Store>) {
  store = { ...store, ...next };
  listeners.forEach((listener) => listener());
}

export async function loadChapters(): Promise<void> {
  if (store.summaries.length === 0) {
    set({ status: "loading" });
    try {
      const raw = await AsyncStorage.getItem(LIST_KEY);
      const cached = raw ? (JSON.parse(raw) as ChapterSummary[]) : null;
      if (Array.isArray(cached) && cached.length > 0) set({ summaries: cached, status: "ready" });
    } catch {
      // No usable copy on this phone yet.
    }
  }
  if (!isBackendAvailable()) {
    if (store.summaries.length === 0) set({ status: "unavailable" });
    return;
  }
  try {
    const { chapters } = await listChapters();
    set({ summaries: chapters, status: "ready" });
    AsyncStorage.setItem(LIST_KEY, JSON.stringify(chapters)).catch(() => {});
  } catch {
    if (store.summaries.length === 0) set({ status: "error" });
  }
}

export async function loadChapter(id: string): Promise<void> {
  const setStatus = (status: Status) => set({ chapterStatus: { ...store.chapterStatus, [id]: status } });
  const keep = (chapter: Chapter) => {
    set({ chapters: { ...store.chapters, [id]: chapter } });
    setStatus("ready");
    if (id === "vivian") adoptLegacyQuickCases(chapter);
  };
  if (!store.chapters[id]) {
    setStatus("loading");
    try {
      const raw = await AsyncStorage.getItem(chapterKey(id));
      const cached = raw ? (JSON.parse(raw) as Chapter) : null;
      if (cached && Array.isArray(cached.stages)) keep(cached);
    } catch {
      // No usable copy on this phone yet.
    }
  }
  if (!isBackendAvailable()) {
    if (!store.chapters[id]) setStatus("unavailable");
    return;
  }
  try {
    const chapter = await getChapter({ id });
    keep(chapter);
    AsyncStorage.setItem(chapterKey(id), JSON.stringify(chapter)).catch(() => {});
  } catch {
    if (!store.chapters[id]) setStatus("error");
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useChapters(): Pick<Store, "status" | "summaries"> {
  if (!started) {
    started = true;
    void loadChapters();
  }
  return useSyncExternalStore(subscribe, () => store, () => store);
}

export function useChapter(id: string): { chapter: Chapter | undefined; status: Status } {
  const current = useSyncExternalStore(subscribe, () => store, () => store);
  useEffect(() => {
    void loadChapter(id);
  }, [id]);
  return { chapter: current.chapters[id], status: current.chapterStatus[id] ?? "loading" };
}
