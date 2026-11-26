import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import { POSE_DIFFICULTIES, INTENSITY_LEVELS, SESSION_TYPES } from '../config/constants.js';
import UserSession from '../models/UserSession.js';
import YogaSession from '../models/YogaSession.js';
import Recommendation from '../models/Recommendation.js';
import { generateSession } from '../services/recommendation.service.js';
import { awardXP, updateStreak } from '../services/gamification.service.js';
import { processSessionCompleted } from '../services/achievements.service.js';
import { assertLevelAllowed } from '../services/progression.service.js';
import { YOGA_GOALS, ENVIRONMENTS } from '../config/constants.js';

const router = Router();
router.use(protect);

const generateSchema = z.object({
  mood: z.number().min(1).max(10).optional().default(5),
  stress: z.number().min(1).max(10).optional().default(5),
  energy: z.number().min(1).max(10).optional().default(5),
  focus: z.number().min(1).max(10).optional().default(5),
  goal: z.enum(YOGA_GOALS).optional().default('general_wellness'),
  time: z.number().int().min(5).max(60).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  // The three choices that shape the session. Omitted => saved profile => defaults.
  difficulty: z.enum(POSE_DIFFICULTIES).optional(),
  intensity: z.enum(INTENSITY_LEVELS).optional(),
  sessionType: z.enum(SESSION_TYPES).optional(),
});

// Generate a personalized session
router.post('/generate', validate(generateSchema), asyncHandler(async (req, res) => {
  const result = await generateSession({ user: req.user, ...req.body });
  res.json({ success: true, data: result });
}));

// Get recommended session for today (uses the saved profile preferences)
router.get('/recommended', asyncHandler(async (req, res) => {
  const result = await generateSession({
    user: req.user,
    mood: 5, stress: 5, energy: 5, focus: 5,
    goal: req.user.goals?.[0] || 'general_wellness',
  });
  res.json({ success: true, data: result });
}));

// Start a session
router.post('/:id/start', asyncHandler(async (req, res) => {
  const { moodBefore } = req.body;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Session not found', code: 'NOT_FOUND' });
  }
  // Only your own generated sessions (or shared templates) can be started, and only at an unlocked level.
  const session = await YogaSession.findById(req.params.id).select('generatedFor isTemplate difficulty isActive').lean();
  const mine = session?.generatedFor && String(session.generatedFor) === String(req.user._id);
  if (!session || session.isActive === false || (!mine && !session.isTemplate)) {
    return res.status(404).json({ success: false, message: 'Session not found', code: 'NOT_FOUND' });
  }
  await assertLevelAllowed(req.user._id, session.difficulty);

  const userSession = await UserSession.create({
    user: req.user._id,
    session: req.params.id,
    status: 'started',
    startedAt: new Date(),
    moodBefore,
  });

  // Update recommendation status if exists
  await Recommendation.findOneAndUpdate(
    { user: req.user._id, session: req.params.id, status: 'presented' },
    { status: 'started' }
  );

  res.json({ success: true, data: userSession });
}));

// Complete a session
router.post('/:id/complete', asyncHandler(async (req, res) => {
  const { moodAfter, posesCompleted, posesSkipped, rating, journalNote, usedCamera, averageAccuracy, tz } = req.body;

  const userSession = await UserSession.findById(req.params.id);
  if (!userSession || userSession.user.toString() !== req.user._id.toString()) {
    return res.status(404).json({ success: false, message: 'Session not found' });
  }

  // Prevent duplicate completions (page refresh, repeated API calls)
  if (userSession.status === 'completed') {
    const populated = await userSession.populate([
      { path: 'session' },
      { path: 'posesCompleted.pose', select: 'name imageUrl' },
    ]);
    return res.json({ success: true, data: populated, message: 'Session was already completed' });
  }

  userSession.status = 'completed';
  userSession.completedAt = new Date();
  userSession.actualDuration = Math.round((Date.now() - userSession.startedAt) / 1000);
  userSession.moodAfter = moodAfter;
  userSession.posesCompleted = posesCompleted || [];
  userSession.posesSkipped = posesSkipped || [];
  userSession.rating = rating;
  userSession.journalNote = journalNote || '';
  userSession.usedCamera = usedCamera || false;
  userSession.averageAccuracy = averageAccuracy || 0;

  // Snapshot "before" so level-ups and milestone crossings can be detected afterwards.
  const previousLevel = req.user.gamification?.level || 1;
  const previousSessions = req.user.gamification?.totalSessions || 0;

  // Award XP
  const xp = await awardXP(req.user._id, userSession);
  userSession.xpEarned = xp;

  await userSession.save();

  // Update streak (by the user's local calendar day)
  await updateStreak(req.user._id, tz);

  // Level-ups, milestones, journey unlocks, badges -> notifications. Never throws.
  const achievements = await processSessionCompleted(req.user._id, { previousLevel, previousSessions });

  // Update recommendation status
  await Recommendation.findOneAndUpdate(
    { user: req.user._id, session: userSession.session, status: 'started' },
    { status: 'completed', rating }
  );

  const populated = await userSession.populate([
    { path: 'session' },
    { path: 'posesCompleted.pose', select: 'name imageUrl' },
  ]);

  res.json({ success: true, data: populated, achievements });
}));

// Get session history (+ lifetime summary so totals don't depend on the page size)
router.get('/history', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  // A session started more than 6 hours ago and never finished was abandoned; without this it would
  // read "In progress" in the Time Capsule forever.
  await UserSession.updateMany(
    { user: req.user._id, status: 'started', startedAt: { $lt: new Date(Date.now() - 6 * 3600 * 1000) } },
    { $set: { status: 'abandoned' } }
  );

  const filter = { user: req.user._id };
  if (['started', 'completed', 'abandoned'].includes(req.query.status)) filter.status = req.query.status;

  const [sessions, total, [agg]] = await Promise.all([
    UserSession.find(filter)
      .populate('session', 'title type difficulty estimatedDuration')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    UserSession.countDocuments(filter),
    UserSession.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          seconds: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$actualDuration', 0] } },
          ratingSum: { $sum: { $cond: [{ $gt: ['$rating', 0] }, '$rating', 0] } },
          ratingCount: { $sum: { $cond: [{ $gt: ['$rating', 0] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const summary = {
    completed: agg?.completed || 0,
    minutes: Math.round((agg?.seconds || 0) / 60),
    avgRating: agg?.ratingCount ? Math.round((agg.ratingSum / agg.ratingCount) * 10) / 10 : null,
  };

  res.json({
    success: true,
    data: sessions,
    summary,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}));

// Fetch a generated session by id — lets the player survive a page refresh.
// (Registered last so it can't shadow /history or /recommended.)
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Session not found', code: 'NOT_FOUND' });
  }
  const session = await YogaSession.findById(req.params.id).populate('exercises.pose');
  const mine = session?.generatedFor && session.generatedFor.equals(req.user._id);
  if (!session || (!mine && !session.isTemplate)) {
    return res.status(404).json({ success: false, message: 'Session not found', code: 'NOT_FOUND' });
  }
  res.json({ success: true, data: session });
}));

export default router;
