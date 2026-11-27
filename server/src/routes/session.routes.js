import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import { POSE_DIFFICULTIES, INTENSITY_LEVELS, SESSION_TYPES, MIN_COMPLETION_RATIO } from '../config/constants.js';
import UserSession from '../models/UserSession.js';
import YogaSession from '../models/YogaSession.js';
import Recommendation from '../models/Recommendation.js';
import { generateSession } from '../services/recommendation.service.js';
import { awardXP, updateStreak } from '../services/gamification.service.js';
import { processSessionCompleted } from '../services/achievements.service.js';
import { getUnlockedLevel, getProgression, assertAllowed } from '../services/progression.service.js';
import { notify } from '../services/notification.service.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
router.use(protect);

const generateSchema = z.object({
  mood: z.number().min(1).max(10).optional().default(5),
  stress: z.number().min(1).max(10).optional().default(5),
  energy: z.number().min(1).max(10).optional().default(5),
  focus: z.number().min(1).max(10).optional().default(5),
  goal: z.string().optional().default('general_wellness'),
  time: z.number().int().min(5).max(60).optional(),
  environment: z.string().optional(),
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

const poseEntry = z.object({
  pose: z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid pose id'),
  accuracy: z.number().min(0).max(100).optional(),
  feedback: z.array(z.string().max(300)).max(20).optional(),
  completed: z.boolean().optional(),
  duration: z.number().min(0).max(7200).optional(),
});
const mood = z.object({
  mood: z.number().min(1).max(10).optional(), stress: z.number().min(1).max(10).optional(),
  energy: z.number().min(1).max(10).optional(), focus: z.number().min(1).max(10).optional(),
}).partial();

const startSchema = z.object({ moodBefore: mood.nullish() });
const completeSchema = z.object({
  moodAfter: mood.nullish(),
  posesCompleted: z.array(poseEntry).max(200).nullish(),
  posesSkipped: z.array(poseEntry).max(200).nullish(),
  rating: z.number().min(0).max(5).nullish(),
  journalNote: z.string().max(2000).nullish(),
  usedCamera: z.boolean().nullish(),
  averageAccuracy: z.number().min(0).max(100).nullish(),
  tz: z.string().max(64).nullish(),
});

const OPEN_ATTEMPT_WINDOW_MS = 30 * 60 * 1000; // a refresh within 30 min resumes the same attempt

// Start a session
router.post('/:id/start', validate(startSchema), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const notFound = () => new AppError('Session not found', 404, 'NOT_FOUND');
  if (!mongoose.isValidObjectId(id)) throw notFound();

  // Only your own generated sessions (or shared templates) can be started.
  const session = await YogaSession.findById(id).select('generatedFor isTemplate difficulty');
  const mine = session?.generatedFor && session.generatedFor.equals(req.user._id);
  if (!session || (!mine && !session.isTemplate)) throw notFound();

  // Even a session that already exists can't be started above the user's unlocked level.
  assertAllowed(session.difficulty, await getUnlockedLevel(req.user));

  // A page refresh re-registers the start: resume the open attempt instead of piling up duplicates.
  const open = await UserSession.findOne({
    user: req.user._id, session: id, status: 'started', startedAt: { $gte: new Date(Date.now() - OPEN_ATTEMPT_WINDOW_MS) },
  }).sort({ startedAt: -1 });
  if (open) return res.json({ success: true, data: open, resumed: true });

  const userSession = await UserSession.create({
    user: req.user._id,
    session: id,
    status: 'started',
    startedAt: new Date(),
    moodBefore: req.body.moodBefore || undefined,
  });

  await Recommendation.findOneAndUpdate(
    { user: req.user._id, session: id, status: 'presented' },
    { status: 'started' }
  );

  res.json({ success: true, data: userSession });
}));

// Complete a session. `:id` is the UserSession id returned by /start.
router.post('/:id/complete', validate(completeSchema), asyncHandler(async (req, res) => {
  const { moodAfter, posesCompleted, posesSkipped, rating, journalNote, usedCamera, averageAccuracy, tz } = req.body;

  const userSession = mongoose.isValidObjectId(req.params.id) ? await UserSession.findById(req.params.id) : null;
  if (!userSession || userSession.user.toString() !== req.user._id.toString()) {
    return res.status(404).json({ success: false, message: 'Session not found', code: 'NOT_FOUND' });
  }

  const populateOpts = [{ path: 'session' }, { path: 'posesCompleted.pose', select: 'name imageUrl' }];

  // Prevent duplicate completions (page refresh, repeated API calls)
  if (userSession.status === 'completed') {
    const populated = await userSession.populate(populateOpts);
    return res.json({ success: true, data: populated, message: 'Session was already completed' });
  }

  // Server-side timing: XP, streaks and level unlocks only count if the user spent a fair share of
  // the planned time. The clock is the server's (startedAt -> now), so it can't be faked by the client.
  const yoga = await YogaSession.findById(userSession.session).select('exercises.duration estimatedDuration');
  const plannedSeconds = (yoga?.exercises || []).reduce((sum, e) => sum + (e.duration || 0), 0) || (yoga?.estimatedDuration || 0) * 60;
  const elapsed = Math.max(0, Math.round((Date.now() - userSession.startedAt) / 1000));
  const qualifies = plannedSeconds === 0 || elapsed >= plannedSeconds * MIN_COMPLETION_RATIO;

  userSession.status = 'completed';
  userSession.completedAt = new Date();
  userSession.actualDuration = elapsed;
  userSession.moodAfter = moodAfter || undefined;
  userSession.posesCompleted = posesCompleted || [];
  userSession.posesSkipped = posesSkipped || [];
  userSession.rating = rating || undefined;
  userSession.journalNote = journalNote || '';
  userSession.usedCamera = usedCamera || false;
  userSession.averageAccuracy = averageAccuracy || 0;
  userSession.counted = qualifies;

  let achievements = { earned: [], unlocked: [] };
  let levelsUnlocked = [];

  if (qualifies) {
    const unlockedBefore = await getUnlockedLevel(req.user);
    // Snapshot "before" so level-ups and milestone crossings can be detected afterwards.
    const previousLevel = req.user.gamification?.level || 1;
    const previousSessions = req.user.gamification?.totalSessions || 0;

    userSession.xpEarned = await awardXP(req.user._id, userSession);
    await userSession.save();
    await updateStreak(req.user._id, tz);
    achievements = await processSessionCompleted(req.user._id, { previousLevel, previousSessions });

    // Did this session cross a practice-level threshold?
    const progression = await getProgression(req.user);
    levelsUnlocked = progression.tiers.filter((t) => t.level > unlockedBefore && t.unlocked).map(({ level, key, label }) => ({ level, key, label }));
    for (const t of levelsUnlocked) {
      await notify(req.user._id, {
        key: `practice-level:${t.level}`, type: 'milestone', title: `Level ${t.level} unlocked: ${t.label}`,
        body: `${t.label} sessions are now available when you generate a session.`, actionLabel: 'Start practising', actionUrl: '/dashboard',
      }).catch(() => {});
    }
  } else {
    userSession.xpEarned = 0;
    await userSession.save();
  }

  await Recommendation.findOneAndUpdate(
    { user: req.user._id, session: userSession.session, status: 'started' },
    { status: 'completed', rating: rating || undefined }
  );

  const populated = await userSession.populate(populateOpts);
  res.json({ success: true, data: populated, achievements, levelsUnlocked, qualified: qualifies, minimumRatio: MIN_COMPLETION_RATIO });
}));

// Get session history (+ lifetime summary so totals don't depend on the page size)
router.get('/history', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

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
