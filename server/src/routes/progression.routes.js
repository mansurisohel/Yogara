import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getProgression } from '../services/progression.service.js';

const router = Router();
router.use(protect);

// The user's practice levels: which are unlocked, what the next one needs, and progress toward it.
router.get('/', asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getProgression(req.user) });
}));

export default router;
