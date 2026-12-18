import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { syncQuickCaseProgress } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";
import { getAccessToken } from "./supabase-auth";

// Finished quick cases live on this phone first; with an account they are added to the shared save.
const KEY = "quick-cases-completed-v1";

export type SyncState = "local" | "syncing" | "synced" | "failed";
type Snapshot = { completed: string[]; sync: SyncState };

let snapshot: Snapshot = { completed: [], sync: "local" };
const listeners = new Set<() => void>();

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

const loaded = AsyncStorage.getItem(KEY)
  .then((raw) => {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      set({ completed: parsed.filter((id): id is string => typeof id === "string") });
    }
  })
  .catch(() => {});

function persist(completed: string[]) {
  set({ completed });
  AsyncStorage.setItem(KEY, JSON.stringify(completed)).catch(() => {});
}

export async function syncProgress(): Promise<void> {
  await loaded;
  if (!isBackendAvailable() || !(await getAccessToken())) {
    set({ sync: "local" });
    return;
  }
  set({ sync: "syncing" });
  try {
    const result = await syncQuickCaseProgress({ completed: snapshot.completed });
    persist([...new Set([...snapshot.completed, ...result.completed])]);
    set({ sync: "synced" });
  } catch {
    set({ sync: "failed" });
  }
}

export function markCompleted(id: string) {
  if (!snapshot.completed.includes(id)) persist([...snapshot.completed, id]);
  void syncProgress();
}

export function useProgress(): Snapshot {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => snapshot,
  );
}
