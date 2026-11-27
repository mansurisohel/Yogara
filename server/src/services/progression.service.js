import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { AppError } from '../middleware/errorHandler.js';
import { PROGRESSION_TIERS } from '../config/constants.js';
import { earnedLevel, resolveUnlocked, rankOf, isAllowed, clampDifficulty, buildProgression, tierByLevel } from './progression.rules.js';

/**
 * Sessions that count toward unlocking. Sessions saved before this rule existed
 * have no `counted` flag and are treated as qualifying, so nobody loses progress.
 */
export const countQualifying = (userId) =>
  UserSession.countDocuments({ user: userId, status: 'completed', counted: { $ne: false } });

/**
 * The user's unlocked level, persisted and monotonic.
 *  - New accounts are created with unlockedLevel 1 (see registerUser).
 *  - Accounts from before this feature have no stored value: they keep the level
 *    they had saved (profile `experience`, if they finished the assessment) or
 *    earned, whichever is higher. After that the normal rules apply.
 */
export async function getUnlockedLevel(user, qualifying) {
  const q = qualifying ?? (await countQualifying(user._id));
  const stored = user.progression?.unlockedLevel;
  const legacy = stored === undefined || stored === null;
  const grandfathered = legacy && (user.assessmentCompleted || q > 0) ? rankOf(user.experience) : 1;
  const next = resolveUnlocked(Math.max(stored || 1, grandfathered), earnedLevel(q));

  if (legacy || next !== stored) {
    await User.updateOne({ _id: user._id }, { $set: { 'progression.unlockedLevel': next, 'progression.updatedAt': new Date() } });
    if (user.progression) user.progression.unlockedLevel = next;
    else user.progression = { unlockedLevel: next };
  }
  return next;
}

export async function getProgression(user) {
  const qualifyingSessions = await countQualifying(user._id);
  const unlockedLevel = await getUnlockedLevel(user, qualifyingSessions);
  return buildProgression({ qualifyingSessions, unlockedLevel });
}

/** Throws a 403 LEVEL_LOCKED error when `difficulty` is above the user's unlocked level. */
export function assertAllowed(difficulty, unlockedLevel) {
  if (isAllowed(difficulty, unlockedLevel)) return;
  const tier = PROGRESSION_TIERS.find((t) => t.key === difficulty);
  const err = new AppError(
    `${tier?.label || 'That'} level is locked. Complete ${tier.sessionsRequired} sessions to unlock it.`,
    403,
    'LEVEL_LOCKED'
  );
  err.details = { requiredLevel: tier.level, sessionsRequired: tier.sessionsRequired };
  throw err;
}

export { clampDifficulty, tierByLevel };
