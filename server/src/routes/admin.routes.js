import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../models/User.js';
import YogaPose from '../models/YogaPose.js';
import YogaSession from '../models/YogaSession.js';
import Challenge from '../models/Challenge.js';
import JourneyLocation from '../models/JourneyLocation.js';
import UserSession from '../models/UserSession.js';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { canonicalKey } from '../services/poseIdentity.js';
import { POSE_DIFFICULTIES, POSE_CATEGORIES, TARGET_AREAS } from '../config/constants.js';

const router = Router();
router.use(protect, authorize('admin'));

// Dashboard stats
router.get('/stats', asyncHandler(async (req, res) => {
  const [userCount, poseCount, sessionCount, completedSessions] = await Promise.all([
    User.countDocuments(),
    YogaPose.countDocuments(),
    YogaSession.countDocuments(),
    UserSession.countDocuments({ status: 'completed' }),
  ]);

  res.json({
    success: true,
    data: { userCount, poseCount, sessionCount, completedSessions },
  });
}));

// User management
router.get('/users', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const users = await User.find().select('-refreshTokens').sort({ createdAt: -1 }).skip(skip).limit(limit);
  const total = await User.countDocuments();

  res.json({ success: true, data: users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.put('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = req.body;
  const ALLOWED_ROLES = ['user', 'admin'];

  // Validate role value
  if (!role || !ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Invalid role. Allowed values: ${ALLOWED_ROLES.join(', ')}`,
    });
  }

  // Prevent an admin from demoting themselves
  if (req.params.id === req.user._id.toString() && role !== 'admin') {
    return res.status(400).json({
      success: false,
      message: 'You cannot remove your own admin access. Ask another admin to make this change.',
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: user });
}));

// Pose management
/** Only these fields can be written to a pose (the body used to go straight into the database). */
const poseBody = z.object({
  name: z.string().trim().min(1).max(80),
  sanskritName: z.string().trim().max(80).optional(),
  difficulty: z.enum(POSE_DIFFICULTIES),
  description: z.string().trim().min(1).max(2000),
  instructions: z.array(z.string().trim().min(1)).max(20).optional(),
  breathingGuidance: z.string().trim().max(500).optional(),
  defaultDuration: z.number().int().min(10).max(300).optional(),
  categories: z.array(z.enum(POSE_CATEGORIES)).max(6).optional(),
  targetAreas: z.array(z.enum(TARGET_AREAS)).max(8).optional(),
  benefits: z.array(z.string().trim().min(1)).max(10).optional(),
  commonMistakes: z.array(z.string().trim().min(1)).max(10).optional(),
  contraindications: z.array(z.string().trim().min(1)).max(10).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  videoUrl: z.string().trim().max(500).optional(),
  bilateral: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

/**
 * Refuse a pose that is already in the library under another spelling ("Seated Cat-Cow" when
 * "Cat-Cow Stretch" exists, "Happy Baby Pose (60 seconds)" when "Happy Baby Pose" exists).
 */
async function assertNotDuplicatePose(name, excludeId) {
  if (!name) return;
  const key = canonicalKey(name);
  const others = await YogaPose.find({ isActive: true, ...(excludeId && { _id: { $ne: excludeId } }) }).select('name').lean();
  const clash = others.find((p) => canonicalKey(p) === key);
  if (clash) throw new AppError(`This pose is already in the library as "${clash.name}".`, 409, 'DUPLICATE_POSE');
}

router.post('/poses', validate(poseBody), asyncHandler(async (req, res) => {
  await assertNotDuplicatePose(req.body.name);
  const pose = await YogaPose.create(req.body);
  res.status(201).json({ success: true, data: pose });
}));

router.put('/poses/:id', validate(poseBody.partial()), asyncHandler(async (req, res) => {
  await assertNotDuplicatePose(req.body.name, req.params.id);
  const pose = await YogaPose.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!pose) return res.status(404).json({ success: false, message: 'Pose not found' });
  res.json({ success: true, data: pose });
}));


router.delete('/poses/:id', asyncHandler(async (req, res) => {
  await YogaPose.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'Pose deactivated' });
}));

// Session template management
router.post('/sessions', asyncHandler(async (req, res) => {
  const session = await YogaSession.create({ ...req.body, isTemplate: true });
  res.status(201).json({ success: true, data: session });
}));

router.put('/sessions/:id', asyncHandler(async (req, res) => {
  const session = await YogaSession.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
  res.json({ success: true, data: session });
}));

// Challenge management
router.post('/challenges', asyncHandler(async (req, res) => {
  const challenge = await Challenge.create(req.body);
  res.status(201).json({ success: true, data: challenge });
}));

router.put('/challenges/:id', asyncHandler(async (req, res) => {
  const challenge = await Challenge.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!challenge) return res.status(404).json({ success: false, message: 'Challenge not found' });
  res.json({ success: true, data: challenge });
}));

// Journey management
router.post('/journey', asyncHandler(async (req, res) => {
  const location = await JourneyLocation.create(req.body);
  res.status(201).json({ success: true, data: location });
}));

router.put('/journey/:id', asyncHandler(async (req, res) => {
  const location = await JourneyLocation.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!location) return res.status(404).json({ success: false, message: 'Location not found' });
  res.json({ success: true, data: location });
}));

export default router;
