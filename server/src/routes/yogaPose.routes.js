import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import mongoose from 'mongoose';
import YogaPose from '../models/YogaPose.js';
import { dedupePoses } from '../services/poseIdentity.js';
import { OFFICIAL_POSE_NAMES } from '../seed/catalog.js';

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

  const found = await YogaPose.find(filter).sort({ name: 1 });
  // Whatever is in the database, the library lists each pose once. (Filtering happens first so a
  // filter can't hide the kept entry and reveal a duplicate instead; so dedupe over ALL active poses.)
  const unique = dedupePoses(await YogaPose.find({ isActive: true }).sort({ name: 1 }), { officialNames: OFFICIAL_POSE_NAMES });
  const keep = new Set(unique.map((p) => String(p._id)));
  const kept = found.filter((p) => keep.has(String(p._id)));

  // Poses merged into another keep their old ids here, so a pose saved before the merge is still "saved".
  const merged = await YogaPose.find({ duplicateOf: { $exists: true } }).select('_id duplicateOf').lean();
  const mergedIds = new Map();
  for (const m of merged) {
    const k = String(m.duplicateOf);
    if (!mergedIds.has(k)) mergedIds.set(k, []);
    mergedIds.get(k).push(String(m._id));
  }
  const poses = kept.map((p) => ({ ...p.toJSON(), mergedIds: mergedIds.get(String(p._id)) || [] }));
  res.json({ success: true, data: poses, count: poses.length });
}));

// Public: Get single pose
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Pose not found', code: 'NOT_FOUND' });
  }
  let pose = await YogaPose.findById(req.params.id);
  // A bookmark or link to a duplicate that was merged away opens the pose it was merged into.
  if (pose?.duplicateOf) pose = (await YogaPose.findById(pose.duplicateOf)) || pose;
  if (!pose) {
    return res.status(404).json({ success: false, message: 'Pose not found', code: 'NOT_FOUND' });
  }
  res.json({ success: true, data: pose });
}));

export default router;
