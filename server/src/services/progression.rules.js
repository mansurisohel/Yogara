/**
 * Pure rules for practice-level progression (no database access).
 * Level 1 (beginner) is always unlocked; higher levels need enough qualifying sessions.
 */
import { PROGRESSION_TIERS } from '../config/constants.js';

export const tierByKey = (key) => PROGRESSION_TIERS.find((t) => t.key === key) || null;
export const tierByLevel = (level) => PROGRESSION_TIERS.find((t) => t.level === level) || PROGRESSION_TIERS[0];

/** 1-3 for a known difficulty key, otherwise 1 (unknown / empty is treated as beginner). */
export const rankOf = (key) => tierByKey(key)?.level || 1;

/** Highest level a user has EARNED from their qualifying session count. */
export function earnedLevel(qualifyingSessions = 0) {
  let level = 1;
  for (const t of PROGRESSION_TIERS) if (qualifyingSessions >= t.sessionsRequired) level = t.level;
  return level;
}

/** Levels never go down: whatever was stored or earned, the higher one wins. */
export const resolveUnlocked = (stored, earned) =>
  Math.min(PROGRESSION_TIERS.length, Math.max(1, Number(stored) || 1, Number(earned) || 1));

/** Is the requested difficulty available to someone who has unlocked `unlockedLevel`? */
export const isAllowed = (difficulty, unlockedLevel) => rankOf(difficulty) <= unlockedLevel;

/** The highest allowed difficulty key not above `wanted` (used for defaults, never for rejecting). */
export function clampDifficulty(wanted, unlockedLevel) {
  const rank = Math.min(rankOf(wanted), unlockedLevel);
  return tierByLevel(rank).key;
}

/** Everything the UI needs: each tier with lock state, requirement and progress. */
export function buildProgression({ qualifyingSessions = 0, unlockedLevel = 1 }) {
  const tiers = PROGRESSION_TIERS.map((t) => {
    const unlocked = t.level <= unlockedLevel;
    const remaining = unlocked ? 0 : Math.max(0, t.sessionsRequired - qualifyingSessions);
    return {
      level: t.level,
      key: t.key,
      label: t.label,
      unlocked,
      sessionsRequired: t.sessionsRequired,
      remainingSessions: remaining,
      percent: unlocked ? 100 : Math.min(99, Math.round((qualifyingSessions / t.sessionsRequired) * 100)),
    };
  });
  const next = tiers.find((t) => !t.unlocked) || null;
  const current = tiers[unlockedLevel - 1] || tiers[0];
  return { unlockedLevel, currentLevel: current.level, currentKey: current.key, qualifyingSessions, tiers, next };
}
