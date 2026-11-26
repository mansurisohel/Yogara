import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export const NotificationContext = createContext(null);

const POLL_MS = 45_000;
const MAX_DELAY_MS = 5 * 60_000;
const MAX_TOASTS = 3;

const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
};

/**
 * Notifications with "real-time" behaviour, without a socket server:
 *  - the unread count is polled every ~45 s while the tab is visible,
 *  - it is re-checked immediately when you return to the tab or reconnect,
 *  - when something new arrives the list is refreshed, the bell rings and a toast appears,
 *  - read / delete / clear are optimistic (instant) and roll back if the server refuses,
 *  - failures back off exponentially (45 s -> 5 min) and never interrupt the user.
 * Everything stops when the user signs out.
 */
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id || user?.id || null;

  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [offline, setOffline] = useState(false); // last background refresh failed
  const [ringKey, setRingKey] = useState(0); // bumps when something new arrives
  const [toasts, setToasts] = useState([]);

  const seen = useRef(new Set());
  const initialised = useRef(false);
  const unreadRef = useRef(0);
  const failures = useRef(0);
  const inFlight = useRef(null);

  useEffect(() => { unreadRef.current = unread; }, [unread]);

  const reset = useCallback(() => {
    seen.current = new Set();
    initialised.current = false;
    failures.current = 0;
    setItems([]); setUnread(0); setStatus('idle'); setOffline(false); setToasts([]);
  }, []);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const load = useCallback(async ({ announce = true } = {}) => {
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      try {
        const { data } = await api.get('/api/notifications', { params: { limit: 30, tz: timeZone() } });
        const list = Array.isArray(data?.data) ? data.data : [];
        if (initialised.current && announce) {
          const fresh = list.filter((n) => !seen.current.has(n._id) && !n.readAt);
          if (fresh.length) {
            setRingKey((k) => k + 1);
            setToasts((t) => [...fresh.slice(0, 2).map((n) => ({ ...n, id: n._id })), ...t].slice(0, MAX_TOASTS));
          }
        }
        list.forEach((n) => seen.current.add(n._id));
        initialised.current = true;
        failures.current = 0;
        setItems(list);
        setUnread(data?.unread ?? list.filter((n) => !n.readAt).length);
        setStatus('ready');
        setOffline(false);
      } catch {
        failures.current += 1;
        setOffline(true);
        setStatus((s) => (s === 'ready' ? 'ready' : 'error'));
      } finally {
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, []);

  const poll = useCallback(async () => {
    try {
      const { data } = await api.get('/api/notifications/unread-count', { params: { tz: timeZone() } });
      const n = data?.data?.unread ?? 0;
      failures.current = 0;
      setOffline(false);
      if (n > unreadRef.current) await load({ announce: true });
      else setUnread(n);
    } catch {
      failures.current += 1;
      setOffline(true);
    }
  }, [load]);

  // Lifecycle: initial load, then a self-rescheduling poll (so backoff can lengthen the delay).
  useEffect(() => {
    if (!userId) { reset(); return undefined; }
    let cancelled = false;
    let timer;

    setStatus('loading');
    load({ announce: false });

    const schedule = () => {
      const delay = Math.min(POLL_MS * 2 ** Math.min(failures.current, 3), MAX_DELAY_MS);
      timer = setTimeout(async () => {
        if (cancelled) return;
        if (!document.hidden) await poll();
        if (!cancelled) schedule();
      }, delay);
    };
    schedule();

    const wake = () => { if (!document.hidden && navigator.onLine !== false) poll(); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    window.addEventListener('focus', wake);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('focus', wake);
    };
  }, [userId, load, poll, reset]);

  /* ----------------------------- optimistic actions ---------------------------- */
  const markRead = useCallback(async (id) => {
    const target = items.find((n) => n._id === id);
    if (!target || target.readAt) return;
    setItems((l) => l.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)));
    setUnread((u) => Math.max(0, u - 1));
    try {
      await api.patch(`/api/notifications/${id}/read`);
    } catch {
      setItems((l) => l.map((n) => (n._id === id ? { ...n, readAt: null } : n)));
      setUnread((u) => u + 1);
    }
  }, [items]);

  const markAllRead = useCallback(async () => {
    const before = items;
    const prevUnread = unreadRef.current;
    const now = new Date().toISOString();
    setItems((l) => l.map((n) => (n.readAt ? n : { ...n, readAt: now })));
    setUnread(0);
    try {
      await api.post('/api/notifications/read-all');
    } catch {
      setItems(before);
      setUnread(prevUnread);
    }
  }, [items]);

  const remove = useCallback(async (id) => {
    const before = items;
    const prevUnread = unreadRef.current;
    const target = items.find((n) => n._id === id);
    setItems((l) => l.filter((n) => n._id !== id));
    if (target && !target.readAt) setUnread((u) => Math.max(0, u - 1));
    try {
      await api.delete(`/api/notifications/${id}`);
    } catch {
      setItems(before);
      setUnread(prevUnread);
    }
  }, [items]);

  const clearAll = useCallback(async () => {
    const before = items;
    const prevUnread = unreadRef.current;
    setItems([]);
    setUnread(0);
    try {
      await api.delete('/api/notifications');
    } catch {
      setItems(before);
      setUnread(prevUnread);
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items, unread, status, offline, ringKey, toasts,
      refresh: () => load({ announce: true }), retry: () => { setStatus('loading'); return load({ announce: false }); },
      markRead, markAllRead, remove, clearAll, dismissToast,
    }),
    [items, unread, status, offline, ringKey, toasts, load, markRead, markAllRead, remove, clearAll, dismissToast]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
