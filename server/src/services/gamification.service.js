import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { XP_VALUES, LEVELS } from '../config/constants.js';
import { dayKey, dayDiff, isValidTimeZone } from '../utils/dates.js';

/**
 * Award XP for completing a session.
 */
export async function awardXP(userId, userSession) {
  let xp = XP_VALUES.SESSION_COMPLETE;

  // Bonus for camera usage
  if (userSession.usedCamera) {
    xp += XP_VALUES.SESSION_WITH_CAMERA;
  }

  // Streak bonus
  const user = await User.findById(userId);
  if (user.gamification?.streak > 0) {
    xp += XP_VALUES.STREAK_BONUS * Math.min(user.gamification.streak, 7);
  }

  // First session bonus
  if (user.gamification?.totalSessions === 0) {
    xp += XP_VALUES.FIRST_SESSION;
  }

  // Update user XP
  const newXP = (user.gamification?.xp || 0) + xp;
  const newLevel = calculateLevel(newXP);

  await User.findByIdAndUpdate(userId, {
    $inc: {
      'gamification.xp': xp,
      'gamification.totalSessions': 1,
      'gamification.totalMinutes': Math.round(userSession.actualDuration / 60),
    },
    $set: {
      'gamification.level': newLevel,
    },
  });

  return xp;
}

/**
 * Update the user's practice streak using their LOCAL calendar day.
 * Returns the new streak and whether it just grew.
 */
export async function updateStreak(userId, tz) {
  const user = await User.findById(userId);
  const lastPractice = user.gamification?.lastPracticeDate;
  const now = new Date();
  const zone = isValidTimeZone(tz) ? tz : user.timezone;

  let streak = user.gamification?.streak || 0;
  if (lastPractice) {
    const diff = dayDiff(dayKey(new Date(lastPractice), zone), dayKey(now, zone));
    if (diff === 1) streak += 1;
    else if (diff > 1 || streak < 1) streak = 1; // missed a day (or first ever)
    // diff === 0: already practised today, streak unchanged
  } else {
    streak = 1;
  }

  const longestStreak = Math.max(streak, user.gamification?.longestStreak || 0);

  await User.findByIdAndUpdate(userId, {
    $set: {
      'gamification.streak': streak,
      'gamification.longestStreak': longestStreak,
      'gamification.lastPracticeDate': now,
      ...(isValidTimeZone(tz) && { timezone: tz }),
    },
  });

  return streak;
}

export function calculateLevel(xp) {
  let level = 1;
  for (const l of LEVELS) {
    if (xp >= l.xpRequired) {
      level = l.level;
    }
  }
  return level;
}
