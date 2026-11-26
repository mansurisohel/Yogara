import { Router } from 'express';
import mongoose from 'mongoose';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import JourneyLocation from '../models/JourneyLocation.js';
import UserSession from '../models/UserSession.js';
import Badge from '../models/Badge.js';
import { LEVELS } from '../config/constants.js';
import { collectStats, syncJourney, resetJourney } from '../services/achievements.service.js';
import { computeStages, computeMilestones, journeyPercent, levelInfo, BADGE_RULES } from '../services/journey.rules.js';
import { dayKey, addDays, weekStart, isValidTimeZone } from '../utils/dates.js';
import { getProgression } from '../services/progression.service.js';

const router = Router();
router.use(protect);

const toLegacyStatus = (s) => (s === 'current' ? 'unlocked' : s);

// Locations with the user's progress. Statuses are DERIVED from XP/sessions (and
// persisted), so stages unlock on their own — there is nothing to "claim".
router.get('/', asyncHandler(async (req, res) => {
  const stats = await collectStats(req.user._id);
  const { stages } = await syncJourney(req.user._id, stats);
  res.json({
    success: true,
    data: stages.map((st) => ({ ...st, userProgress: { status: toLegacyStatus(st.status), progress: st.progress } })),
  });
}));

/** Everything the Journey page needs, in one request. */
router.get('/overview', asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const stats = await collectStats(userId);
  const tz = isValidTimeZone(req.query.tz) ? req.query.tz : isValidTimeZone(stats.user.timezone) ? stats.user.timezone : 'UTC';
  const { stages } = await syncJourney(userId, stats);

  const todayKey = dayKey(new Date(), tz);
  const START_DAYS = 84; // 12 weeks
  const since = new Date(Date.now() - (START_DAYS + 7) * 86400000);

  const [practiceLevels, dayRows, allDays, recent, badges] = await Promise.all([
    getProgression(userId),
    UserSession.aggregate([
      { $match: { user: userId, status: 'completed', completedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: tz } }, sessions: { $sum: 1 }, seconds: { $sum: '$actualDuration' } } },
    ]),
    UserSession.aggregate([
      { $match: { user: userId, status: 'completed' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: tz } } } },
      { $count: 'n' },
    ]),
    UserSession.find({ user: userId, status: 'completed' })
      .sort({ completedAt: -1 }).limit(8)
      .populate('session', 'title type difficulty')
      .select('session completedAt actualDuration xpEarned rating')
      .lean(),
    Badge.find().sort({ createdAt: 1 }).lean(),
  ]);

  const byDay = new Map(dayRows.map((r) => [r._id, r]));
  const days = Array.from({ length: START_DAYS }, (_, i) => {
    const date = addDays(todayKey, i - (START_DAYS - 1));
    const r = byDay.get(date);
    return { date, sessions: r?.sessions || 0, minutes: Math.round((r?.seconds || 0) / 60) };
  });

  // Last 8 weeks (Mon-Sun), oldest first.
  const thisWeek = weekStart(todayKey);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(thisWeek, (i - 7) * 7);
    const inWeek = Array.from({ length: 7 }, (_, d) => byDay.get(addDays(start, d))).filter(Boolean);
    return {
      start,
      sessions: inWeek.reduce((a, r) => a + r.sessions, 0),
      minutes: Math.round(inWeek.reduce((a, r) => a + r.seconds, 0) / 60),
    };
  });

  const owned = new Map((stats.user.gamification?.badges || []).map((id) => [String(id), true]));
  const lvl = levelInfo(stats.xp);
  const current = stages.find((s) => s.status === 'current') || stages[stages.length - 1] || null;

  res.json({
    success: true,
    data: {
      stats: {
        xp: stats.xp,
        level: lvl,
        streak: stats.streak,
        longestStreak: stats.longestStreak,
        sessions: stats.sessions,
        minutes: stats.minutes,
        activeDays: allDays[0]?.n || 0,
        practisedToday: days.at(-1)?.sessions > 0,
        streakAtRisk: stats.streak > 0 && !(days.at(-1)?.sessions > 0),
      },
      practiceLevels: { unlockedLevel: practiceLevels.unlockedLevel, tiers: practiceLevels.tiers },
      journey: { percent: journeyPercent(stages), currentId: current?._id || null, stages },
      milestones: computeMilestones({ sessions: stats.sessions, longestStreak: stats.longestStreak, minutes: stats.minutes }),
      badges: badges.map((b) => ({
        _id: b._id, name: b.name, description: b.description, icon: b.icon, category: b.category,
        earned: owned.has(String(b._id)), automatic: BADGE_RULES[b.name] !== null,
      })),
      levels: LEVELS.map((l) => ({ level: l.level, name: l.name, xpRequired: l.xpRequired, reached: stats.xp >= l.xpRequired })),
      activity: { days, weeks },
      recent: recent.map((r) => ({
        _id: r._id,
        title: r.session?.title || 'Yoga session',
        type: r.session?.type || '',
        minutes: Math.max(1, Math.round((r.actualDuration || 0) / 60)),
        xp: r.xpEarned || 0,
        rating: r.rating || 0,
        completedAt: r.completedAt,
      })),
    },
  });
}));

// Start the journey again from Rishikesh. Needs an explicit { confirm: true }.
router.post('/reset', asyncHandler(async (req, res) => {
  if (req.body?.confirm !== true) {
    return res.status(400).json({ success: false, message: 'Confirm to restart your journey.', code: 'CONFIRM_REQUIRED' });
  }
  await resetJourney(req.user._id);
  res.json({ success: true, message: 'Your journey has been restarted.' });
}));

// Single location (full educational content), only for unlocked stages.
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Location not found', code: 'NOT_FOUND' });
  }
  const location = await JourneyLocation.findById(req.params.id).lean();
  if (!location) return res.status(404).json({ success: false, message: 'Location not found', code: 'NOT_FOUND' });

  const stats = await collectStats(req.user._id);
  const all = await JourneyLocation.find({ isActive: true }).lean();
  const stage = computeStages(all, { xp: stats.journeyXp, sessions: stats.journeySessions }).find((s) => String(s._id) === String(location._id));
  res.json({ success: true, data: { ...stage, userProgress: { status: toLegacyStatus(stage?.status || 'locked') } } });
}));

// Kept for backwards compatibility: unlocking is automatic now, so this just reports the state.
router.post('/:id/unlock', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Location not found', code: 'NOT_FOUND' });
  }
  const stats = await collectStats(req.user._id);
  const { stages } = await syncJourney(req.user._id, stats);
  const stage = stages.find((s) => String(s._id) === req.params.id);
  if (!stage) return res.status(404).json({ success: false, message: 'Location not found', code: 'NOT_FOUND' });
  if (stage.status === 'locked') {
    const need = [];
    if (stage.remaining?.xp) need.push(`${stage.remaining.xp} more XP`);
    if (stage.remaining?.sessions) need.push(`${stage.remaining.sessions} more sessions`);
    return res.status(403).json({ success: false, message: `Keep practising — you need ${need.join(' and ')}.`, code: 'LOCKED' });
  }
  res.json({ success: true, message: 'Location unlocked' });
}));

export default router;
