import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { AppError } from '../middleware/errorHandler.js';
import { notify } from './notification.service.js';
import {
  LEVEL_TIERS, evaluateTiers, resolveUnlockedLevel, tierNumber, tierKey, clampLevelKey, lockedMessage,
} from './levelRules.js';

async function snapshot(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const sessions = await UserSession.countDocuments({ user: userId, status: 'completed' });
  return { user, stats: { sessions, xp: user.gamification?.xp || 0 } };
}

/** Persist a higher unlocked level. Monotonic: a lower value can never overwrite a higher one. */
async function persistUnlocked(userId, level) {
  await User.updateOne(
    { _id: userId, $or: [{ 'progression.unlockedLevel': { $exists: false } }, { 'progression.unlockedLevel': { $lt: level } }] },
    { $set: { 'progression.unlockedLevel': level } }
  );
}

/** Level state for a user: unlocked level, every tier with lock/progress, and the stats used. */
export async function getProgression(userId) {
  const { user, stats } = await snapshot(userId);
  const unlockedLevel = resolveUnlockedLevel({ stored: user.progression?.unlockedLevel, legacyExperience: user.experience, stats });
  if (unlockedLevel !== user.progression?.unlockedLevel) await persistUnlocked(userId, unlockedLevel);
  return {
    unlockedLevel,
    unlockedKey: tierKey(unlockedLevel),
    tiers: evaluateTiers(stats, unlockedLevel),
    stats,
    experience: user.experience || '',
  };
}

/**
 * Throws 403 LEVEL_LOCKED unless `levelKey` is unlocked for this user. THE gate every
 * endpoint uses; nothing the client sends can bypass it.
 */
export async function assertLevelAllowed(userId, levelKey) {
  const p = await getProgression(userId);
  if (tierNumber(levelKey) > p.unlockedLevel) {
    throw new AppError(lockedMessage(levelKey, p.stats), 403, 'LEVEL_LOCKED');
  }
  return p;
}

/** The highest level the user may practise at, capped by what they asked for. */
export async function allowedLevelKey(userId, requestedKey) {
  const p = await getProgression(userId);
  return clampLevelKey(requestedKey || p.experience || 'beginner', p.unlockedLevel);
}

/**
 * After a completed session: unlock any newly earned level and tell the user.
 * Returns the names of levels unlocked by this session.
 */
export async function syncProgressionAfterSession(userId) {
  const { user } = await snapshot(userId);
  // What they already had: the stored level, or (older accounts) the level they practised at.
  const had = resolveUnlockedLevel({
    stored: user.progression?.unlockedLevel, legacyExperience: user.experience, stats: { sessions: 0, xp: 0 },
  });
  const p = await getProgression(userId); // persists any newly earned level
  const newly = LEVEL_TIERS.filter((t) => t.level > had && t.level <= p.unlockedLevel);
  for (const t of newly) {
    await notify(userId, {
      key: `level-unlock:${t.level}`, type: 'level_up', title: `Level ${t.level} unlocked: ${t.name}`,
      body: `You can now build ${t.name.toLowerCase()} sessions.`, actionLabel: 'Build a session', actionUrl: '/dashboard',
    });
  }
  return newly.map((t) => t.name);
}

/** New accounts always begin at Level 1. */
export const INITIAL_UNLOCKED_LEVEL = 1;
