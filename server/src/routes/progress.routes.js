import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import UserSession from '../models/UserSession.js';
import MoodLog from '../models/MoodLog.js';
import { dayKey, addDays, effectiveStreak, isValidTimeZone, weekStart } from '../utils/dates.js';

const router = Router();
router.use(protect);

// Get overall progress
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const totalSessions = await UserSession.countDocuments({ user: userId, status: 'completed' });
  const totalMinutes = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$actualDuration' } } },
  ]);

  const recentSessions = await UserSession.find({ user: userId, status: 'completed' })
    .populate('session', 'title type difficulty')
    .sort({ completedAt: -1 })
    .limit(5);

  const averageAccuracy = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed', averageAccuracy: { $gt: 0 } } },
    { $group: { _id: null, avg: { $avg: '$averageAccuracy' } } },
  ]);

  // Real per-day activity for the current Mon-Sun week, in the user's own timezone.
  const tz = isValidTimeZone(req.query.tz) ? req.query.tz : req.user.timezone;
  const zone = isValidTimeZone(tz) ? tz : 'UTC';
  const todayKey = dayKey(new Date(), zone);
  const monday = weekStart(todayKey);
  const rows = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed', completedAt: { $gte: new Date(Date.now() - 10 * 86400000) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: zone } }, sessions: { $sum: 1 }, seconds: { $sum: '$actualDuration' } } },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const r = byDay.get(date);
    return { date, sessions: r?.sessions || 0, minutes: Math.round((r?.seconds || 0) / 60), isToday: date === todayKey, isFuture: date > todayKey };
  });

  res.json({
    success: true,
    data: {
      week,
      totalSessions,
      totalMinutes: Math.round((totalMinutes[0]?.total || 0) / 60),
      averageAccuracy: Math.round(averageAccuracy[0]?.avg || 0),
      streak: effectiveStreak(req.user.gamification, new Date(), zone),
      longestStreak: req.user.gamification?.longestStreak || 0,
      xp: req.user.gamification?.xp || 0,
      level: req.user.gamification?.level || 1,
      recentSessions,
    },
  });
}));

// Get detailed analytics
router.get('/analytics', asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = parseInt(req.query.days) || 30;
  const since = new Date();
  since.setDate(since.getDate() - days);

  // Sessions per day
  const sessionsPerDay = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed', completedAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, count: { $sum: 1 }, minutes: { $sum: { $divide: ['$actualDuration', 60] } } } },
    { $sort: { _id: 1 } },
  ]);

  // Mood trends
  const moodTrends = await MoodLog.aggregate([
    { $match: { user: userId, createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, avgMood: { $avg: '$mood' }, avgStress: { $avg: '$stress' }, avgEnergy: { $avg: '$energy' }, avgFocus: { $avg: '$focus' } } },
    { $sort: { _id: 1 } },
  ]);

  // Session type distribution
  const typeDistribution = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed' } },
    { $lookup: { from: 'yogasessions', localField: 'session', foreignField: '_id', as: 'sessionData' } },
    { $unwind: '$sessionData' },
    { $group: { _id: '$sessionData.type', count: { $sum: 1 } } },
  ]);

  // Accuracy over time
  const accuracyTrend = await UserSession.aggregate([
    { $match: { user: userId, status: 'completed', averageAccuracy: { $gt: 0 }, completedAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, avgAccuracy: { $avg: '$averageAccuracy' } } },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    success: true,
    data: {
      sessionsPerDay,
      moodTrends,
      typeDistribution,
      accuracyTrend,
    },
  });
}));

export default router;
