import { supabase } from "@/integrations/supabase/client";

// Copies the investigator's saved progress between this browser and their account,
// so the site and the phone app continue the same investigation.
const META_KEY = "dexter-cloud-sync-meta-v1";
const VIVIAN_KEY = "vivian-playable-investigation-v1";
const MAX_VALUE_LENGTH = 400_000;

type KeyMeta = { remoteUpdatedAt: string; hash: string };
type SyncMeta = { userId: string; keys: Record<string, KeyMeta> };
export type SyncResult = { pulled: number; pushed: number };

export function isSyncedKey(key: string): boolean {
  return (
    /^(dexter-|vivian-|monroe-|minigame-)/.test(key) &&
    !/volume|audio-defaults|map-target|cloud-sync|reader-settings/.test(key)
  );
}

function hash(value: string): string {
  let h = 5381;
  for (let i = 0; i < value.length; i += 1) h = ((h << 5) + h + value.charCodeAt(i)) | 0;
  return `${value.length}:${h}`;
}

function parseObject(value: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function stringIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

// Decides which copy survives when both sides changed since the last sync.
export function resolveConflict(
  key: string,
  local: string,
  remote: string,
  firstSync: boolean,
): string {
  const localObj = parseObject(local);
  const remoteObj = parseObject(remote);
  if (key === VIVIAN_KEY && localObj && remoteObj) {
    // Quick cases finished on the phone are never lost to a save made on the site.
    const completed = [
      ...new Set([
        ...stringIds(remoteObj["completedQuickCases"]),
        ...stringIds(localObj["completedQuickCases"]),
      ]),
    ];
    return JSON.stringify({
      ...remoteObj,
      ...localObj,
      ...(completed.length > 0 ? { completedQuickCases: completed } : {}),
    });
  }
  const localAt = localObj?.["savedAt"];
  const remoteAt = remoteObj?.["savedAt"];
  if (typeof localAt === "number" && typeof remoteAt === "number") {
    return remoteAt > localAt ? remote : local;
  }
  return firstSync ? remote : local;
}

function readMeta(userId: string): { meta: SyncMeta; firstSync: boolean } {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(META_KEY) ?? "null") as SyncMeta | null;
    if (parsed && parsed.userId === userId && parsed.keys && typeof parsed.keys === "object") {
      return { meta: parsed, firstSync: false };
    }
  } catch {
    // Start over below.
  }
  return { meta: { userId, keys: {} }, firstSync: true };
}

let running: Promise<SyncResult> | null = null;

export function syncCloudSaves(userId: string): Promise<SyncResult> {
  running ??= runSync(userId).finally(() => {
    running = null;
  });
  return running;
}

async function runSync(userId: string): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("player_saves")
    .select("save_key, value, updated_at")
    .order("save_key");
  if (error) throw error;

  const { meta, firstSync } = readMeta(userId);
  const remote = new Map(data.map((row) => [row.save_key, row]));
  const localKeys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (key && isSyncedKey(key)) localKeys.push(key);
  }
  const keys = new Set([...localKeys, ...[...remote.keys()].filter(isSyncedKey)]);

  let pulled = 0;
  const toPush: { key: string; value: string }[] = [];
  const toDelete: string[] = [];

  for (const key of keys) {
    const local = window.localStorage.getItem(key);
    const row = remote.get(key);
    const known = meta.keys[key];

    if (local === null && row) {
      if (known && known.remoteUpdatedAt === row.updated_at) {
        // Cleared here after the last sync (a restarted case): clear it in the account too.
        toDelete.push(key);
      } else {
        window.localStorage.setItem(key, row.value);
        meta.keys[key] = { remoteUpdatedAt: row.updated_at, hash: hash(row.value) };
        pulled += 1;
      }
      continue;
    }
    if (local === null) continue;
    if (local.length > MAX_VALUE_LENGTH) continue;
    if (!row) {
      toPush.push({ key, value: local });
      continue;
    }
    if (local === row.value) {
      meta.keys[key] = { remoteUpdatedAt: row.updated_at, hash: hash(local) };
      continue;
    }
    const localChanged = !known || known.hash !== hash(local);
    const remoteChanged = !known || known.remoteUpdatedAt !== row.updated_at;
    if (remoteChanged && !localChanged) {
      window.localStorage.setItem(key, row.value);
      meta.keys[key] = { remoteUpdatedAt: row.updated_at, hash: hash(row.value) };
      pulled += 1;
    } else if (localChanged && !remoteChanged) {
      toPush.push({ key, value: local });
    } else {
      const winner = resolveConflict(key, local, row.value, firstSync);
      if (winner !== local) {
        window.localStorage.setItem(key, winner);
        pulled += 1;
      }
      if (winner !== row.value) toPush.push({ key, value: winner });
      else meta.keys[key] = { remoteUpdatedAt: row.updated_at, hash: hash(winner) };
    }
  }

  if (toPush.length > 0) {
    const now = new Date().toISOString();
    const { data: saved, error: pushError } = await supabase
      .from("player_saves")
      .upsert(
        toPush.map((item) => ({
          user_id: userId,
          save_key: item.key,
          value: item.value,
          updated_at: now,
        })),
        { onConflict: "user_id,save_key" },
      )
      .select("save_key, value, updated_at");
    if (pushError) throw pushError;
    for (const row of saved) {
      meta.keys[row.save_key] = { remoteUpdatedAt: row.updated_at, hash: hash(row.value) };
    }
  }
  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("player_saves")
      .delete()
      .in("save_key", toDelete);
    if (deleteError) throw deleteError;
    for (const key of toDelete) delete meta.keys[key];
  }

  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  if (pulled > 0) {
    window.dispatchEvent(new Event("vivian-investigation-progress"));
    window.dispatchEvent(new Event("dexter-cloud-sync"));
  }
  return { pulled, pushed: toPush.length };
}
