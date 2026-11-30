import { useState, useEffect, useCallback } from 'react';
import { peekPoses, loadPoses, isFresh } from '../services/poseApi';
import { errorMessage } from '../services/api';

/**
 * usePoses('card' | 'full')
 *
 * Returns { poses, loading, refreshing, error, retry }.
 * `loading` is true only when there is nothing to show yet; if a saved copy exists
 * it is shown immediately and `refreshing` covers the quiet background update.
 */
export function usePoses(view = 'card') {
  const [state, setState] = useState(() => {
    const hit = peekPoses(view);
    return { poses: hit?.data || [], loading: !hit, refreshing: false, error: null };
  });

  const run = useCallback(
    async (force = false) => {
      const hit = peekPoses(view);
      if (!force && isFresh(hit)) {
        setState({ poses: hit.data, loading: false, refreshing: false, error: null });
        return;
      }
      setState((s) => ({ ...s, loading: s.poses.length === 0, refreshing: s.poses.length > 0, error: null }));
      try {
        const poses = await loadPoses(view, { force });
        setState({ poses, loading: false, refreshing: false, error: null });
      } catch (err) {
        // Keep showing whatever we already have; only surface the error if there is nothing.
        setState((s) => ({
          poses: s.poses,
          loading: false,
          refreshing: false,
          error: s.poses.length ? null : errorMessage(err, 'We could not load the pose library.'),
        }));
      }
    },
    [view]
  );

  useEffect(() => {
    run();
  }, [run]);

  const retry = useCallback(() => run(true), [run]);
  return { ...state, retry };
}

export default usePoses;
