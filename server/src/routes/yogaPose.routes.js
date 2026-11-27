import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import YogaPose from '../models/YogaPose.js';

const router = Router();

// Public: Get all active poses
router.get('/', asyncHandler(async (req, res) => {
  const { difficulty, category, targetArea, search } = req.query;
  const filter = { isActive: true };

  if (difficulty) filter.difficulty = String(difficulty);
  if (category) filter.categories = String(category);
  if (targetArea) filter.targetAreas = String(targetArea);
  // Escape user input: an unescaped regex can throw (500) or be abused for ReDoS.
  if (search) filter.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

  const poses = await YogaPose.find(filter).sort({ name: 1 });
  res.json({ success: true, data: poses, count: poses.length });
}));

// Public: Get single pose
router.get('/:id', asyncHandler(async (req, res) => {
  const pose = await YogaPose.findById(req.params.id);
  if (!pose) {
    return res.status(404).json({ success: false, message: 'Pose not found' });
  }
  res.json({ success: true, data: pose });
}));

export default router;
