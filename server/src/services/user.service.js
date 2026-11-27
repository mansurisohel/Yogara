import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { getUnlockedLevel, assertAllowed, clampDifficulty } from './progression.service.js';

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).populate('gamification.badges');
  if (!user) throw new AppError('User not found', 404);
  await getUnlockedLevel(user); // migrates older accounts once and keeps `progression` in the response
  return user;
};

const PROFILE_FIELDS = ['name', 'ageRange', 'experience', 'goals', 'preferredTime', 'preferredDuration', 'environment'];
const PREFERENCE_FIELDS = ['intensity', 'sessionType', 'darkMode', 'streakReminders'];

/**
 * Only an explicit allow-list is ever written. (Previously the request body was
 * $set verbatim, so a client could overwrite `gamification.xp`, `email`, etc.)
 */
export const updateUserProfile = async (userId, updates = {}) => {
  // A level can't be saved as a preference before it's been unlocked.
  if (updates.experience) {
    const current = await User.findById(userId);
    if (!current) throw new AppError('User not found', 404);
    assertAllowed(updates.experience, await getUnlockedLevel(current));
  }

  const $set = {};
  for (const key of PROFILE_FIELDS) {
    if (updates[key] !== undefined) $set[key] = updates[key];
  }
  for (const key of PREFERENCE_FIELDS) {
    if (updates.preferences?.[key] !== undefined) $set[`preferences.${key}`] = updates.preferences[key];
  }

  const user = await User.findByIdAndUpdate(
    userId,
    Object.keys($set).length ? { $set } : {},
    { new: true, runValidators: true }
  ).populate('gamification.badges');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

export const saveAssessment = async (userId, assessmentData) => {
  const current = await User.findById(userId);
  if (!current) throw new AppError('User not found', 404);

  // The answer is kept as the user's self-report, but it never unlocks anything:
  // the level actually used is capped at what they have earned (Level 1 for new users).
  const unlocked = await getUnlockedLevel(current);
  const $set = {
    assessmentCompleted: true,
    onboardingData: { completedAt: new Date(), responses: assessmentData },
  };
  if (assessmentData.experience) $set.experience = clampDifficulty(assessmentData.experience, unlocked);
  for (const key of ['goals', 'preferredDuration', 'preferredTime', 'environment']) {
    if (assessmentData[key] !== undefined) $set[key] = assessmentData[key];
  }
  if (assessmentData.sessionType) $set['preferences.sessionType'] = assessmentData.sessionType;
  if (assessmentData.intensity) $set['preferences.intensity'] = assessmentData.intensity;

  const user = await User.findByIdAndUpdate(userId, { $set }, { new: true, runValidators: true });
  if (!user) throw new AppError('User not found', 404);
  return user;
};

/**
 * Clear the user's practice history — sessions, recommendations, mood logs, etc.
 * Does NOT delete the user account, profile, or gamification badges.
 * Resets streak and XP to give a true "fresh start".
 */
export const clearHistory = async (userId) => {
  // Import models here to avoid circular dependency issues
  const UserSession = (await import('../models/UserSession.js')).default;
  const Recommendation = (await import('../models/Recommendation.js')).default;
  const MoodLog = (await import('../models/MoodLog.js')).default;
  const JournalEntry = (await import('../models/JournalEntry.js')).default;

  // Delete practice-related data
  await Promise.all([
    UserSession.deleteMany({ user: userId }),
    Recommendation.deleteMany({ user: userId }),
    MoodLog.deleteMany({ user: userId }),
    JournalEntry.deleteMany({ user: userId }),
  ]);

  // Reset gamification stats (keep the account and preferences intact)
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        'gamification.xp': 0,
        'gamification.level': 1,
        'gamification.streak': 0,
        'gamification.longestStreak': 0,
        'gamification.totalSessions': 0,
        'gamification.totalMinutes': 0,
        'gamification.lastPracticeDate': null,
        // A fresh start also starts again at Level 1.
        'progression.unlockedLevel': 1,
        'progression.updatedAt': new Date(),
        experience: 'beginner',
      },
    },
    { new: true }
  );

  if (!user) throw new AppError('User not found', 404);
  return user;
};
