import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'welcome', 'reminder', 'streak', 'milestone', 'level_up', 'badge', 'journey', 'challenge', 'tip', 'system',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, default: 'system' },
    title: { type: String, required: true, maxlength: 140 },
    body: { type: String, default: '', maxlength: 400 },
    actionLabel: { type: String, default: '', maxlength: 40 },
    actionUrl: { type: String, default: '', maxlength: 200 }, // in-app path, e.g. /dashboard
    /**
     * Idempotency key, unique per user. The same event (e.g. "reached a 7-day
     * streak on 2026-10-07") can be reported any number of times and still produces
     * exactly one notification.
     */
    key: { type: String, required: true },
    readAt: { type: Date, default: null },
    // Notifications are disposable: MongoDB removes them 60 days after creation.
    createdAt: { type: Date, default: Date.now, index: { expires: '60d' } },
  },
  { versionKey: false }
);

notificationSchema.index({ user: 1, key: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

export default mongoose.model('Notification', notificationSchema);
