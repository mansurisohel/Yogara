import { useState, useEffect, useCallback, useRef } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuth } from './useAuth';

/**
 * The user's practice-level state from the SERVER (never computed or trusted on the client):
 * { unlockedLevel, unlockedKey, tiers[], stats }.
 * Loads on mount, refreshes when you come back to the tab (a session finished elsewhere),
 * and exposes `reload` for after a session is completed.
 */
export function useProgression() {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const [data, setData] = useState(user?.progression?.tiers ? { ...user.progression } : null);
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState(null);
  const loadedAt = useRef(0);

  const reload = useCallback(async () => {
    try {
      const { data: res } = await api.get('/api/users/me/progression');
      setData(res.data);
      setError(null);
      loadedAt.current = Date.now();
    } catch (err) {
      setError(errorMessage(err, 'We could not load your levels.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && Date.now() - loadedAt.current > 60_000) reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  return { progression: data, loading, error, reload };
}

/** Keys of levels that are still locked, e.g. ['intermediate', 'advanced']. */
export const lockedKeys = (progression) => (progression?.tiers || []).filter((t) => !t.unlocked).map((t) => t.key);

/** 'intermediate' -> 'beginner' if intermediate is locked. Never returns a locked level. */
export function usableLevel(progression, wanted) {
  const tiers = progression?.tiers;
  if (!tiers) return 'beginner';
  const hit = tiers.find((t) => t.key === wanted);
  if (hit?.unlocked) return wanted;
  return [...tiers].reverse().find((t) => t.unlocked)?.key || 'beginner';
}
