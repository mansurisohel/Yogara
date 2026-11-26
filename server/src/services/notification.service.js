import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { isValidTimeZone } from '../utils/dates.js';
import { planSmartNotifications } from './notification.rules.js';

/**
 * Create a notification exactly once per (user, key). Returns true if it was new.
 * Never throws: a failed notification must never break the action that caused it.
 */
export async function notify(userId, { key, type = 'system', title, body = '', actionLabel = '', actionUrl = '' }) {
  try {
    const res = await Notification.updateOne(
      { user: userId, key },
      { $setOnInsert: { user: userId, key, type, title, body, actionLabel, actionUrl, createdAt: new Date() } },
      { upsert: true }
    );
    return res.upsertedCount > 0;
  } catch (err) {
    if (err?.code !== 11000) console.error('notify failed:', err.message);
    return false;
  }
}

// Throttle the time-based rules: the unread badge is polled often, the rules only need ~5-minute resolution.
const lastSync = new Map();
const SYNC_EVERY_MS = 5 * 60_000;

export async function syncSmartNotifications(user, tzHint) {
  const id = String(user._id);
  const now = Date.now();
  if (now - (lastSync.get(id) || 0) < SYNC_EVERY_MS) return;
  lastSync.set(id, now);
  if (lastSync.size > 5000) lastSync.clear();

  const tz = isValidTimeZone(tzHint) ? tzHint : user.timezone;
  if (isValidTimeZone(tzHint) && tzHint !== user.timezone) {
    User.updateOne({ _id: user._id }, { $set: { timezone: tzHint } }).catch(() => {});
  }
  for (const n of planSmartNotifications({ now: new Date(), tz, user })) await notify(user._id, n);
}

export const countUnread = (userId) => Notification.countDocuments({ user: userId, readAt: null });

export async function listNotifications(userId, { limit = 30, unreadOnly = false } = {}) {
  const filter = { user: userId, ...(unreadOnly && { readAt: null }) };
  return Notification.find(filter).sort({ createdAt: -1 }).limit(Math.min(Math.max(limit, 1), 100)).lean();
}

export const markRead = (userId, id) =>
  Notification.findOneAndUpdate({ _id: id, user: userId, readAt: null }, { $set: { readAt: new Date() } }, { new: true }).lean();

export const markAllRead = (userId) =>
  Notification.updateMany({ user: userId, readAt: null }, { $set: { readAt: new Date() } });

export const removeOne = (userId, id) => Notification.deleteOne({ _id: id, user: userId });
export const removeAll = (userId) => Notification.deleteMany({ user: userId });
