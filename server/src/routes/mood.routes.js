import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { z } from 'zod';
import MoodLog from '../models/MoodLog.js';

const router = Router();
router.use(protect);

const moodLogSchema = z.object({
  mood: z.number().int().min(1).max(10),
  stress: z.number().int().min(1).max(10),
  energy: z.number().int().min(1).max(10),
  focus: z.number().int().min(1).max(10),
  context: z.enum(['pre_session', 'post_session', 'standalone', 'check_in']).optional().default('standalone'),
  relatedSession: z.string().optional(),
  note: z.string().max(500).optional().default(''),
});

// Log mood
router.post('/', validate(moodLogSchema), asyncHandler(async (req, res) => {
  const { mood, stress, energy, focus, context, relatedSession, note } = req.body;

  const moodLog = await MoodLog.create({
    user: req.user._id,
    mood, stress, energy, focus,
    context,
    relatedSession: relatedSession || undefined,
    note,
  });

  res.status(201).json({ success: true, data: moodLog });
}));

// Get mood history
router.get('/history', asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await MoodLog.find({
    user: req.user._id,
    createdAt: { $gte: since },
  }).sort({ createdAt: -1 });

  res.json({ success: true, data: logs });
}));

export default router;
