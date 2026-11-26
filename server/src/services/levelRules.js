/**
 * Practice levels (difficulty tiers) — pure rules, no database.
 *
 *   Level 1  Beginner      always unlocked; every account starts here
 *   Level 2  Intermediate  10 completed sessions AND 300 XP
 *   Level 3  Advanced      30 completed sessions AND 1,000 XP
 *
 * Both requirements must be met (XP alone could be farmed with bonuses; sessions
 * alone could be rushed with 5-minute sessions). Levels unlock in order and, once
 * unlocked, stay unlocked. The unlocked level is stored on the server, so the
 * client can neither grant nor revoke it.
 */

export const LEVEL_TIERS = [
  { level: 1, key: 'beginner', name: 'Beginner', requirements: { sessions: 0, xp: 0 } },
  { level: 2, key: 'intermediate', name: 'Intermediate', requirements: { sessions: 10, xp: 300 } },
  { level: 3, key: 'advanced', name: 'Advanced', requirements: { sessions: 30, xp: 1000 } },
];

export const MAX_LEVEL = LEVEL_TIERS.length;

/** 'intermediate' -> 2. Unknown / empty -> 1. */
export const tierNumber = (key) => LEVEL_TIERS.find((t) => t.key === key)?.level ?? 1;
export const tierKey = (level) => LEVEL_TIERS.find((t) => t.level === level)?.key ?? 'beginner';

const meets = (tier, stats) => stats.sessions >= tier.requirements.sessions && stats.xp >= tier.requirements.xp;

/** Highest level whose requirements (and every earlier level's) are met by `stats`. */
export function earnedLevel(stats) {
  let level = 1;
  for (const tier of LEVEL_TIERS) {
    if (tier.level === 1) continue;
    if (!meets(tier, stats)) break;
    level = tier.level;
  }
  return level;
}

/**
 * The level this user may use right now.
 *
 *  - `stored` (user.progression.unlockedLevel) is the persisted value. New accounts
 *    are created with 1. It only ever goes up.
 *  - Accounts from before progression existed have no stored value. They keep the
 *    level they were already practising at (their saved `experience`), so nobody
 *    loses access to what they had; from then on progress decides.
 */
export function resolveUnlockedLevel({ stored, legacyExperience, stats }) {
  const earned = earnedLevel(stats);
  const hasStored = Number.isInteger(stored) && stored >= 1;
  const floor = hasStored ? stored : tierNumber(legacyExperience);
  return Math.min(MAX_LEVEL, Math.max(floor, earned));
}

const pct = (current, target) => (target <= 0 ? 100 : Math.min(100, Math.round((current / target) * 100)));

/**
 * Every tier with its lock state and how far along the requirements are.
 * `current` marks the highest unlocked tier.
 */
export function evaluateTiers(stats, unlockedLevel) {
  return LEVEL_TIERS.map((tier) => {
    const unlocked = tier.level <= unlockedLevel;
    const { sessions: needS, xp: needX } = tier.requirements;
    const sessions = { current: Math.min(stats.sessions, needS), target: needS, percent: pct(stats.sessions, needS) };
    const xp = { current: Math.min(stats.xp, needX), target: needX, percent: pct(stats.xp, needX) };
    return {
      ...tier,
      unlocked,
      current: tier.level === unlockedLevel,
      progress: unlocked ? { sessions, xp, percent: 100 } : { sessions, xp, percent: Math.min(sessions.percent, xp.percent) },
      remaining: unlocked ? { sessions: 0, xp: 0 } : { sessions: Math.max(0, needS - stats.sessions), xp: Math.max(0, needX - stats.xp) },
      // A level is only reachable once the one before it is unlocked.
      nextUp: !unlocked && tier.level === unlockedLevel + 1,
    };
  });
}

/** The level a request may use: the requested one if unlocked, otherwise the highest unlocked. */
export function clampLevelKey(requestedKey, unlockedLevel) {
  return tierKey(Math.min(tierNumber(requestedKey), unlockedLevel));
}

/** Human explanation of what a locked level needs ("10 more sessions and 120 more XP"). */
export function lockedMessage(requestedKey, stats) {
  const tier = LEVEL_TIERS.find((t) => t.key === requestedKey);
  if (!tier) return 'That level is not available.';
  const needS = Math.max(0, tier.requirements.sessions - stats.sessions);
  const needX = Math.max(0, tier.requirements.xp - stats.xp);
  const parts = [];
  if (needS) parts.push(`${needS} more completed ${needS === 1 ? 'session' : 'sessions'}`);
  if (needX) parts.push(`${needX} more XP`);
  return `${tier.name} (Level ${tier.level}) is locked. Complete ${parts.join(' and ') || 'the earlier levels first'} to unlock it.`;
}
