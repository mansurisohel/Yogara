/**
 * Tiny in-memory cache for the public pose library.
 *
 * The pose list is identical for every visitor, rarely changes, and is requested
 * by the library page, the landing page and every pose detail page. Serving a
 * pre-serialised copy for a short time removes a MongoDB round-trip and a JSON
 * serialisation from the hot path. Admin edits call `invalidatePoseCache()`.
 */
const TTL_MS = 60_000;
const MAX_ENTRIES = 50; // query strings are user-controlled: never let this grow without bound

const store = new Map();

export function getCachedPoses(key, now = Date.now()) {
  const hit = store.get(key);
  if (!hit) return null;
  if (now - hit.at > TTL_MS) {
    store.delete(key);
    return null;
  }
  return hit.json;
}

export function setCachedPoses(key, json, now = Date.now()) {
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
  store.set(key, { at: now, json });
}

export function invalidatePoseCache() {
  store.clear();
}

export const poseCacheSize = () => store.size;
