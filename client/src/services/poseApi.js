import api from './api';

/**
 * Shared, cached access to the (public, rarely-changing) pose library.
 *
 * Before this, the library page, the landing page and every pose detail page each
 * downloaded the whole list again. Now:
 *   - one request is shared by everyone asking at the same moment (in-flight de-dupe),
 *   - the result is kept in memory for the session and mirrored in sessionStorage, so a
 *     reload or return visit paints instantly from the saved copy,
 *   - a copy older than the TTL is still shown immediately and refreshed in the background
 *     (stale-while-revalidate), so a slow connection never blocks on a spinner twice.
 *
 * `view` is 'card' (small: what cards and filters need) or 'full' (every field).
 */
const TTL_MS = 5 * 60 * 1000;
const STORAGE_PREFIX = 'yogara_poses_v1:';

const memory = new Map(); // view -> { at, data }
const inflight = new Map(); // view -> Promise

const storage = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

function readStored(view) {
  try {
    const raw = storage()?.getItem(STORAGE_PREFIX + view);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && Array.isArray(parsed.data) && typeof parsed.at === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

function writeStored(view, entry) {
  try {
    storage()?.setItem(STORAGE_PREFIX + view, JSON.stringify(entry));
  } catch {
    /* storage full or unavailable: the in-memory copy still works */
  }
}

/** The best copy we already have (memory, then sessionStorage), or null. Never touches the network. */
export function peekPoses(view = 'card') {
  const hit = memory.get(view) || readStored(view);
  if (hit && !memory.has(view)) memory.set(view, hit);
  return hit || null;
}

export const isFresh = (entry, now = Date.now()) => !!entry && now - entry.at < TTL_MS;

/** Fetch the poses (shared with any other caller). Resolves with the array; rejects on network error. */
export function loadPoses(view = 'card', { force = false } = {}) {
  const cached = peekPoses(view);
  if (!force && isFresh(cached)) return Promise.resolve(cached.data);
  if (inflight.has(view)) return inflight.get(view);

  const request = api
    .get('/api/yoga/poses', { params: view === 'card' ? { view: 'card' } : undefined })
    .then(({ data }) => {
      const list = Array.isArray(data?.data) ? data.data : [];
      const entry = { at: Date.now(), data: list };
      memory.set(view, entry);
      writeStored(view, entry);
      return list;
    })
    .finally(() => inflight.delete(view));
  inflight.set(view, request);
  return request;
}

/** Forget cached copies (e.g. after an admin edit). */
export function invalidatePoses() {
  memory.clear();
  inflight.clear();
  try {
    const s = storage();
    if (s) Object.keys(s).filter((k) => k.startsWith(STORAGE_PREFIX)).forEach((k) => s.removeItem(k));
  } catch {
    /* ignore */
  }
}
