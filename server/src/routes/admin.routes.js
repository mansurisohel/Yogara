import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../models/User.js';
import YogaPose from '../models/YogaPose.js';
import { invalidatePoseCache } from '../services/poseCache.js';
import YogaSession from '../models/YogaSession.js';
import Challenge from '../models/Challenge.js';
import JourneyLocation from '../models/JourneyLocation.js';
import UserSession from '../models/UserSession.js';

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
router.post('/poses', asyncHandler(async (req, res) => {
  const pose = await YogaPose.create(req.body);
  invalidatePoseCache();
  res.status(201).json({ success: true, data: pose });
}));

router.put('/poses/:id', asyncHandler(async (req, res) => {
  const pose = await YogaPose.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!pose) return res.status(404).json({ success: false, message: 'Pose not found' });
  invalidatePoseCache();
  res.json({ success: true, data: pose });
}));

router.delete('/poses/:id', asyncHandler(async (req, res) => {
  await YogaPose.findByIdAndUpdate(req.params.id, { isActive: false });
  invalidatePoseCache();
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
