import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { listCaseFiles, listQuickCases, type ListCaseFilesOutput, type ListQuickCasesOutput } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";

export type QuickCase = ListQuickCasesOutput["cases"][number];
export type CaseFile = ListCaseFilesOutput["files"][number];

type Archive = {
  status: "loading" | "ready" | "error" | "unavailable";
  cases: QuickCase[];
  files: CaseFile[];
  siteUrl: string | null;
};

// The dossiers come from the same source as the website; the last copy is kept for offline play.
const CACHE_KEY = "archive-cache-v1";
let archive: Archive = { status: "loading", cases: [], files: [], siteUrl: null };
const listeners = new Set<() => void>();
let started = false;

function set(next: Partial<Archive>) {
  archive = { ...archive, ...next };
  listeners.forEach((listener) => listener());
}

export async function loadArchive(): Promise<void> {
  if (archive.cases.length === 0) {
    set({ status: "loading" });
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      const cached = raw ? (JSON.parse(raw) as Pick<Archive, "cases" | "files" | "siteUrl">) : null;
      if (cached && Array.isArray(cached.cases) && cached.cases.length > 0) {
        set({ ...cached, status: "ready" });
      }
    } catch {
      // No usable copy on this phone yet.
    }
  }
  if (!isBackendAvailable()) {
    if (archive.cases.length === 0) set({ status: "unavailable" });
    return;
  }
  try {
    const [quick, files] = await Promise.all([listQuickCases(), listCaseFiles()]);
    const fresh = { cases: quick.cases, files: files.files, siteUrl: files.siteUrl };
    set({ ...fresh, status: "ready" });
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
  } catch {
    if (archive.cases.length === 0) set({ status: "error" });
  }
}

export function useArchive(): Archive {
  if (!started) {
    started = true;
    void loadArchive();
  }
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => archive,
    () => archive,
  );
}

// Where the investigator stopped inside a dossier, kept while the app stays open.
export const drafts: Record<string, number> = {};
