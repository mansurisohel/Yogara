import { useContext } from 'react';
import { NotificationContext } from '../context/NotificationContext';

const FALLBACK = Object.freeze({
  items: [], unread: 0, status: 'idle', offline: false, ringKey: 0, toasts: [],
  refresh: async () => {}, retry: async () => {}, markRead: async () => {}, markAllRead: async () => {},
  remove: async () => {}, clearAll: async () => {}, dismissToast: () => {},
});

/** Safe outside a provider (e.g. in tests): returns an inert, empty state. */
export function useNotifications() {
  return useContext(NotificationContext) || FALLBACK;
}
