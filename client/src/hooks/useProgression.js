import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

/** Loads the user's practice levels (which are unlocked, what's next). The server is the source of truth. */
export function useProgression() {
  const [progression, setProgression] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/api/progression');
      setProgression(data.data);
    } catch {
      setProgression(null); // the UI falls back to "everything but Beginner is locked"
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  return { progression, loading, refresh };
}

export { isLevelUnlocked, clampLevel } from '../utils/progression';
