import { Router } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import YogaPose from '../models/YogaPose.js';
import { getCachedPoses, setCachedPoses } from '../services/poseCache.js';

const router = Router();

/**
 * Fields the library / cards need. The full document also carries instructions, mistakes,
 * contraindications and CV reference rules, which make the list several times larger.
 * Ask for them with `?view=card`; the default stays the full document so existing callers keep working.
 */
const CARD_FIELDS = 'name sanskritName slug difficulty description categories targetAreas defaultDuration imageUrl bilateral';

// The library is public and identical for everyone: let browsers and CDNs reuse it briefly,
// and serve a stale copy while a fresh one is fetched in the background.
const CACHE_CONTROL = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';

const asString = (v) => (typeof v === 'string' ? v : Array.isArray(v) ? String(v[0]) : v == null ? '' : String(v));

// Public: Get all active poses
router.get('/', asyncHandler(async (req, res) => {
  const difficulty = asString(req.query.difficulty);
  const category = asString(req.query.category);
  const targetArea = asString(req.query.targetArea);
  const search = asString(req.query.search);
  const card = asString(req.query.view) === 'card';

  const key = JSON.stringify([difficulty, category, targetArea, search, card]);
  res.set('Cache-Control', CACHE_CONTROL);

  let json = getCachedPoses(key);
  if (!json) {
    const filter = { isActive: true };
    if (difficulty) filter.difficulty = difficulty;
    if (category) filter.categories = category;
    if (targetArea) filter.targetAreas = targetArea;
    // Escape user input: an unescaped regex can throw (500) or be abused for ReDoS.
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

    let query = YogaPose.find(filter).sort({ name: 1 });
    if (card) query = query.select(CARD_FIELDS);
    const poses = await query.lean();
    json = JSON.stringify({ success: true, data: poses, count: poses.length });
    setCachedPoses(key, json);
  }
  res.type('application/json').send(json);
}));

// Public: Get single pose (by id)
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Pose not found' });
  }
  const pose = await YogaPose.findById(req.params.id).lean();
  if (!pose) {
    return res.status(404).json({ success: false, message: 'Pose not found' });
  }
  res.set('Cache-Control', CACHE_CONTROL);
  res.json({ success: true, data: pose });
}));

export default router;
