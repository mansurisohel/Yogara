/**
 * Pure helpers for reasoning about a user's refresh-token sessions.
 * No database or JWT access, so every rule here is unit-tested directly.
 */

/** How long a just-rotated token still works (covers simultaneous tab refreshes). */
export const REFRESH_GRACE_MS = 60_000;

/** Max concurrently signed-in devices per account; oldest are dropped first. */
export const MAX_SESSIONS = 10;

/**
 * Classify a presented token's hash against the stored sessions.
 *   'valid'   – current token, normal refresh
 *   'grace'   – already rotated, but within the grace window
 *   'reused'  – rotated earlier and the grace window has passed (possible theft)
 *   'unknown' – not in the list (logged out, revoked, or never issued)
 *   'expired' – the stored expiry has passed
 */
export function classifySession(sessions, tokenHash, now = Date.now()) {
  const entry = (sessions || []).find((s) => s.tokenHash === tokenHash);
  if (!entry) return { status: 'unknown', entry: null };
  if (new Date(entry.expiresAt).getTime() <= now) return { status: 'expired', entry };
  if (entry.rotatedAt) {
    const age = now - new Date(entry.rotatedAt).getTime();
    return { status: age <= REFRESH_GRACE_MS ? 'grace' : 'reused', entry };
  }
  return { status: 'valid', entry };
}

/** Sessions that are still worth keeping (unexpired and not stale-rotated). */
export function pruneSessions(sessions, now = Date.now()) {
  return (sessions || []).filter((s) => {
    if (new Date(s.expiresAt).getTime() <= now) return false;
    if (s.rotatedAt && now - new Date(s.rotatedAt).getTime() > REFRESH_GRACE_MS) return false;
    return true;
  });
}
