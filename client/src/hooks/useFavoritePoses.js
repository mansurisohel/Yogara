import { useCallback, useSyncExternalStore } from 'react';

/**
 * Saved poses, persisted in localStorage so they survive refreshes and work on
 * the public Library page too. Every component using the hook stays in sync
 * (same tab via a custom event, other tabs via the `storage` event).
 */
const KEY = 'yogara_favorite_poses';
const EVENT = 'yogara:favorites-changed';
const EMPTY = Object.freeze([]);

let cache = { raw: null, list: EMPTY };

function read() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache.list;
  }
  if (raw === cache.raw) return cache.list; // stable reference for useSyncExternalStore
  let list = EMPTY;
  try {
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed)) list = parsed.filter((v) => typeof v === 'string');
  } catch {
    /* corrupt value — treat as empty */
  }
  cache = { raw, list };
  return list;
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    cache = { raw: JSON.stringify(list), list }; // keep working in-memory
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback) {
  window.addEventListener(EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export function useFavoritePoses() {
  const favorites = useSyncExternalStore(subscribe, read, () => EMPTY);

  const isFavorite = useCallback((id) => favorites.includes(String(id)), [favorites]);
  const toggleFavorite = useCallback((id) => {
    const key = String(id);
    const current = read();
    write(current.includes(key) ? current.filter((v) => v !== key) : [...current, key]);
  }, []);

  return { favorites, isFavorite, toggleFavorite };
}
