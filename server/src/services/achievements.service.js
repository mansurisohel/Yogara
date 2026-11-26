import User from '../models/User.js';
import Badge from '../models/Badge.js';
import UserSession from '../models/UserSession.js';
import UserChallenge from '../models/UserChallenge.js';
import JourneyLocation from '../models/JourneyLocation.js';
import UserJourneyProgress from '../models/UserJourneyProgress.js';
import { notify } from './notification.service.js';
import { computeStages, BADGE_RULES, levelInfo, journeyStatsFrom } from './journey.rules.js';
import { effectiveStreak } from '../utils/dates.js';
import { syncProgressionAfterSession } from './progression.service.js';

const SESSION_MILESTONES = [1, 5, 10, 25, 50, 100, 250];
const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

/** Everything the rules need, in one snapshot. */
export async function collectStats(userId) {
  const user = await User.findById(userId).lean();
  const [sessions, breathingAgg, completedChallenges, unlockedLocations] = await Promise.all([
    UserSession.countDocuments({ user: userId, status: 'completed' }),
    UserSession.aggregate([
      { $match: { user: user._id, status: 'completed' } },
      { $lookup: { from: 'yogasessions', localField: 'session', foreignField: '_id', as: 's' } },
      { $unwind: '$s' },
      { $match: { 's.type': 'breathing' } },
      { $count: 'n' },
    ]),
    UserChallenge.countDocuments({ user: userId, status: 'completed' }),
    UserJourneyProgress.countDocuments({ user: userId, status: { $in: ['unlocked', 'completed'] } }),
  ]);
  const g = user.gamification || {};
  const journey = journeyStatsFrom({ xp: g.xp || 0, sessions }, user.journeyBaseline);
  return {
    user,
    sessions,
    xp: g.xp || 0,
    // The journey counts only what was earned since the last "Restart journey" (0 baseline by default).
    journeyXp: journey.xp,
    journeySessions: journey.sessions,
    minutes: g.totalMinutes || 0,
    longestStreak: g.longestStreak || 0,
    streak: effectiveStreak(g, new Date(), user.timezone),
    breathingSessions: breathingAgg[0]?.n || 0,
    completedChallenges,
    unlockedLocations,
  };
}

/** Persist journey progress for the current stats; returns newly unlocked locations. */
export async function syncJourney(userId, stats) {
  const locations = await JourneyLocation.find({ isActive: true }).sort({ order: 1 }).lean();
  const stages = computeStages(locations, { xp: stats.journeyXp, sessions: stats.journeySessions });

  // A stage that is locked must not have a stored "unlocked/completed" row (left over from an older
  // version, a restart, or changed criteria): the stored state always agrees with the derived one.
  const lockedIds = stages.filter((s) => s.status === 'locked').map((s) => s._id);
  if (lockedIds.length) await UserJourneyProgress.deleteMany({ user: userId, location: { $in: lockedIds } });

  const existing = await UserJourneyProgress.find({ user: userId }).lean();
  const byLoc = new Map(existing.map((p) => [String(p.location), p]));
  const newlyUnlocked = [];

  for (const st of stages) {
    if (st.status === 'locked') continue;
    const prev = byLoc.get(String(st._id));
    const wantCompleted = st.status === 'completed';
    if (!prev) {
      await UserJourneyProgress.updateOne(
        { user: userId, location: st._id },
        { $setOnInsert: { status: wantCompleted ? 'completed' : 'unlocked', unlockedAt: new Date(), ...(wantCompleted && { completedAt: new Date() }) } },
        { upsert: true }
      );
      if (st.order > 1) newlyUnlocked.push(st);
    } else if (wantCompleted && prev.status !== 'completed') {
      await UserJourneyProgress.updateOne({ _id: prev._id }, { $set: { status: 'completed', completedAt: new Date() } });
    }
  }
  return { stages, newlyUnlocked };
}

/**
 * "Restart journey": the road begins again at Rishikesh. XP, sessions, rank, badges and history
 * are untouched; only the journey's starting point moves to where the user is now, so each
 * destination has to be earned again, in order.
 */
export async function resetJourney(userId) {
  const stats = await collectStats(userId);
  await User.updateOne({ _id: userId }, { $set: { journeyBaseline: { xp: stats.xp, sessions: stats.sessions, resetAt: new Date() } } });
  await UserJourneyProgress.deleteMany({ user: userId });
  return { xp: stats.xp, sessions: stats.sessions };
}

async function awardBadges(userId, stats) {
  const badges = await Badge.find().lean();
  const owned = new Set((stats.user.gamification?.badges || []).map(String));
  const earned = [];
  for (const badge of badges) {
    const rule = BADGE_RULES[badge.name];
    if (!rule || owned.has(String(badge._id)) || !rule(stats)) continue;
    const res = await User.updateOne(
      { _id: userId, 'gamification.badges': { $ne: badge._id } },
      { $addToSet: { 'gamification.badges': badge._id } }
    );
    if (res.modifiedCount > 0) earned.push(badge);
  }
  return earned;
}

/**
 * Run after a session is completed: level-up, session & streak milestones, journey
 * unlocks and badges — each one a notification, each at most once.
 * Failures are logged and swallowed; completing a session must never fail because of this.
 */
export async function processSessionCompleted(userId, { previousLevel = 1, previousSessions = 0 } = {}) {
  try {
    const stats = await collectStats(userId);
    const { user } = stats;
    const lastKey = user.gamification?.lastPracticeDate ? new Date(user.gamification.lastPracticeDate).toISOString().slice(0, 10) : 'x';

    const lvl = levelInfo(stats.xp);
    if (lvl.level > previousLevel) {
      await notify(userId, {
        key: `level:${lvl.level}`, type: 'level_up', title: `You reached Rank ${lvl.level}: ${lvl.name}`,
        body: lvl.nextLevel ? `${lvl.toNext} XP to ${lvl.nextLevel.name}.` : 'You have reached the highest level.',
        actionLabel: 'See your journey', actionUrl: '/journey',
      });
    }

    for (const n of SESSION_MILESTONES) {
      if (previousSessions < n && stats.sessions >= n) {
        await notify(userId, {
          key: `sessions:${n}`, type: 'milestone',
          title: n === 1 ? 'First session complete' : `${n} sessions completed`,
          body: n === 1 ? 'The journey has begun. Well done for showing up.' : "That's real consistency. Keep going.",
          actionLabel: 'View milestones', actionUrl: '/journey',
        });
      }
    }

    const streak = stats.streak;
    if (STREAK_MILESTONES.includes(streak)) {
      await notify(userId, {
        key: `streak:${streak}:${lastKey}`, type: 'streak', title: `${streak}-day streak`,
        body: `${streak} days in a row. Your consistency is paying off.`, actionLabel: 'View progress', actionUrl: '/progress',
      });
    }

    const { newlyUnlocked, stages } = await syncJourney(userId, stats);
    for (const loc of newlyUnlocked) {
      await notify(userId, {
        key: `journey:${loc._id}`, type: 'journey', title: `${loc.name} unlocked`,
        body: `Your journey continues in ${loc.region}.`, actionLabel: 'Explore', actionUrl: '/journey',
      });
    }

    const unlockedNow = stages.filter((s) => s.status !== 'locked').length;
    const earned = await awardBadges(userId, { ...stats, unlockedLocations: Math.max(stats.unlockedLocations, unlockedNow) });
    for (const b of earned) {
      await notify(userId, {
        key: `badge:${b._id}`, type: 'badge', title: `Badge earned: ${b.name}`, body: b.description,
        actionLabel: 'View badges', actionUrl: '/journey',
      });
    }
    const levelsUnlocked = await syncProgressionAfterSession(userId);
    return { earned: earned.map((b) => b.name), unlocked: newlyUnlocked.map((l) => l.name), levelsUnlocked };
  } catch (err) {
    console.error('processSessionCompleted failed:', err);
    return { earned: [], unlocked: [], levelsUnlocked: [] };
  }
}
