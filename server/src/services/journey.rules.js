/**
 * Pure rules for the Yoga Journey: stage unlocking/progress, level ladder,
 * milestones. No database access — everything is derived from a stats snapshot,
 * so it is deterministic and unit-tested.
 */
import { LEVELS } from '../config/constants.js';

/** After unlocking the final stage, this many further sessions complete it. */
export const FINAL_STAGE_SESSIONS = 25;

const clamp01 = (n) => Math.max(0, Math.min(1, n));

/** Level, name and progress to the next level from raw XP. */
export function levelInfo(xp = 0) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.xpRequired) idx = i; });
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] || null;
  const percent = next ? Math.round(clamp01((xp - current.xpRequired) / (next.xpRequired - current.xpRequired)) * 100) : 100;
  return {
    level: current.level,
    name: current.name,
    xp,
    levelStartXp: current.xpRequired,
    nextLevel: next ? { level: next.level, name: next.name, xpRequired: next.xpRequired } : null,
    toNext: next ? Math.max(0, next.xpRequired - xp) : 0,
    percent,
  };
}

/**
 * XP and sessions that COUNT toward the journey: everything earned since the last "Restart journey".
 * @param {{ xp:number, sessions:number }} totals  lifetime totals
 * @param {{ xp?:number, sessions?:number }} [baseline]
 */
export function journeyStatsFrom(totals, baseline = {}) {
  return {
    xp: Math.max(0, (totals.xp || 0) - (baseline?.xp || 0)),
    sessions: Math.max(0, (totals.sessions || 0) - (baseline?.sessions || 0)),
  };
}

const meets = (loc, stats) =>
  stats.xp >= (loc.unlockCriteria?.xpRequired || 0) && stats.sessions >= (loc.unlockCriteria?.sessionsRequired || 0);

/**
 * @param {{ order:number, unlockCriteria?:{xpRequired?:number,sessionsRequired?:number} }[]} locations
 * @param {{ xp:number, sessions:number }} stats
 * @returns stages (same order) with status 'completed' | 'current' | 'locked' and progress info
 */
export function computeStages(locations, stats) {
  const sorted = [...locations].sort((a, b) => a.order - b.order);
  // A stage is unlocked only if it AND every stage before it are unlocked.
  let chain = true;
  const unlocked = sorted.map((loc, i) => {
    chain = chain && (i === 0 || meets(loc, stats));
    return chain;
  });
  const currentIdx = unlocked.lastIndexOf(true);

  return sorted.map((loc, i) => {
    const next = sorted[i + 1];
    const isLast = !next;
    const cur = loc.unlockCriteria || {};
    let status = 'locked';
    let progress = 0;
    let remaining = null;

    if (unlocked[i]) {
      const completedByNext = !isLast && unlocked[i + 1];
      const finalDone = isLast && stats.sessions >= (cur.sessionsRequired || 0) + FINAL_STAGE_SESSIONS;
      if (completedByNext || finalDone) {
        status = 'completed';
        progress = 100;
      } else {
        status = i === currentIdx ? 'current' : 'completed';
        if (isLast) {
          const done = stats.sessions - (cur.sessionsRequired || 0);
          progress = Math.round(clamp01(done / FINAL_STAGE_SESSIONS) * 100);
          remaining = { sessions: Math.max(0, FINAL_STAGE_SESSIONS - done), xp: 0 };
        } else {
          const nc = next.unlockCriteria || {};
          const xpSpan = Math.max(1, (nc.xpRequired || 0) - (cur.xpRequired || 0));
          const sSpan = Math.max(1, (nc.sessionsRequired || 0) - (cur.sessionsRequired || 0));
          const xpP = clamp01((stats.xp - (cur.xpRequired || 0)) / xpSpan);
          const sP = clamp01((stats.sessions - (cur.sessionsRequired || 0)) / sSpan);
          progress = Math.round(Math.min(xpP, sP) * 100); // you need BOTH, so the slower one governs
          remaining = {
            xp: Math.max(0, (nc.xpRequired || 0) - stats.xp),
            sessions: Math.max(0, (nc.sessionsRequired || 0) - stats.sessions),
          };
        }
      }
    } else {
      remaining = {
        xp: Math.max(0, (cur.xpRequired || 0) - stats.xp),
        sessions: Math.max(0, (cur.sessionsRequired || 0) - stats.sessions),
      };
    }
    return { ...loc, status, progress, remaining, requirements: { xp: cur.xpRequired || 0, sessions: cur.sessionsRequired || 0 } };
  });
}

/** Overall journey completion 0-100. */
export function journeyPercent(stages) {
  if (!stages.length) return 0;
  const sum = stages.reduce((a, s) => a + (s.status === 'completed' ? 100 : s.status === 'current' ? s.progress : 0), 0);
  return Math.round(sum / stages.length);
}

export const MILESTONES = [
  { id: 'sessions-1', metric: 'sessions', target: 1, title: 'First breath', description: 'Complete your first session', icon: 'sprout' },
  { id: 'sessions-5', metric: 'sessions', target: 5, title: 'Finding rhythm', description: 'Complete 5 sessions', icon: 'footprints' },
  { id: 'sessions-10', metric: 'sessions', target: 10, title: 'Double digits', description: 'Complete 10 sessions', icon: 'target' },
  { id: 'sessions-25', metric: 'sessions', target: 25, title: 'Dedicated practitioner', description: 'Complete 25 sessions', icon: 'award' },
  { id: 'sessions-50', metric: 'sessions', target: 50, title: 'Half a hundred', description: 'Complete 50 sessions', icon: 'trophy' },
  { id: 'sessions-100', metric: 'sessions', target: 100, title: 'Centurion', description: 'Complete 100 sessions', icon: 'crown' },
  { id: 'streak-3', metric: 'longestStreak', target: 3, title: 'Three in a row', description: 'Practise 3 days in a row', icon: 'flame' },
  { id: 'streak-7', metric: 'longestStreak', target: 7, title: 'One full week', description: 'Practise 7 days in a row', icon: 'flame' },
  { id: 'streak-30', metric: 'longestStreak', target: 30, title: 'A month of practice', description: 'Practise 30 days in a row', icon: 'flame' },
  { id: 'minutes-60', metric: 'minutes', target: 60, title: 'First hour', description: 'Practise for 60 minutes in total', icon: 'timer' },
  { id: 'minutes-300', metric: 'minutes', target: 300, title: 'Five hours of calm', description: 'Practise for 300 minutes in total', icon: 'timer' },
  { id: 'minutes-1000', metric: 'minutes', target: 1000, title: 'Over 1,000 minutes', description: 'Practise for 1,000 minutes in total', icon: 'timer' },
];

/** @param {{ sessions:number, longestStreak:number, minutes:number }} stats */
export function computeMilestones(stats) {
  return MILESTONES.map((m) => {
    const value = stats[m.metric] || 0;
    return { ...m, current: Math.min(value, m.target), achieved: value >= m.target };
  });
}

/**
 * Badge criteria by badge name. `null` means the badge is earned elsewhere
 * (e.g. needs camera pose analysis) and is never auto-awarded here.
 */
export const BADGE_RULES = {
  'First Step': (s) => s.sessions >= 1,
  Consistent: (s) => s.longestStreak >= 7,
  Dedicated: (s) => s.longestStreak >= 30,
  Explorer: (s) => s.unlockedLocations >= 2,
  Challenger: (s) => s.completedChallenges >= 1,
  Centurion: (s) => s.xp >= 100,
  'Breathing Master': (s) => s.breathingSessions >= 10,
  'Balance Artist': null,
};
