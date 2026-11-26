import { Router } from 'express';
import mongoose from 'mongoose';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as svc from '../services/notification.service.js';

const router = Router();
router.use(protect);

const tzOf = (req) => (typeof req.query.tz === 'string' ? req.query.tz : undefined);
const validId = (req, res) => {
  if (mongoose.isValidObjectId(req.params.id)) return true;
  res.status(404).json({ success: false, message: 'Notification not found', code: 'NOT_FOUND' });
  return false;
};

// Cheap endpoint the app polls for the bell badge.
router.get('/unread-count', asyncHandler(async (req, res) => {
  await svc.syncSmartNotifications(req.user, tzOf(req));
  res.json({ success: true, data: { unread: await svc.countUnread(req.user._id) } });
}));

router.get('/', asyncHandler(async (req, res) => {
  await svc.syncSmartNotifications(req.user, tzOf(req));
  const limit = parseInt(req.query.limit, 10) || 30;
  const [items, unread] = await Promise.all([
    svc.listNotifications(req.user._id, { limit, unreadOnly: req.query.unread === '1' }),
    svc.countUnread(req.user._id),
  ]);
  res.json({ success: true, data: items, unread });
}));

router.post('/read-all', asyncHandler(async (req, res) => {
  await svc.markAllRead(req.user._id);
  res.json({ success: true, data: { unread: 0 } });
}));

router.patch('/:id/read', asyncHandler(async (req, res) => {
  if (!validId(req, res)) return;
  await svc.markRead(req.user._id, req.params.id); // idempotent: already-read is fine
  res.json({ success: true, data: { unread: await svc.countUnread(req.user._id) } });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!validId(req, res)) return;
  await svc.removeOne(req.user._id, req.params.id);
  res.json({ success: true, data: { unread: await svc.countUnread(req.user._id) } });
}));

router.delete('/', asyncHandler(async (req, res) => {
  await svc.removeAll(req.user._id);
  res.json({ success: true, data: { unread: 0 } });
}));

export default router;
