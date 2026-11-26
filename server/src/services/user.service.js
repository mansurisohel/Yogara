import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertLevelAllowed, allowedLevelKey } from './progression.service.js';

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).populate('gamification.badges');
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const PROFILE_FIELDS = ['name', 'ageRange', 'experience', 'goals', 'preferredTime', 'preferredDuration', 'environment'];
const PREFERENCE_FIELDS = ['intensity', 'sessionType', 'darkMode', 'streakReminders'];

/**
 * Only an explicit allow-list is ever written. (Previously the request body was
 * $set verbatim, so a client could overwrite `gamification.xp`, `email`, etc.)
 */
export const updateUserProfile = async (userId, updates = {}) => {
  // Choosing a practice level you haven't unlocked is refused here, whatever the UI showed.
  if (updates.experience) await assertLevelAllowed(userId, updates.experience);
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
  // The answer is self-reported. It is saved as the level the user asked for, but capped at
  // what they have unlocked, so a new account always begins at Level 1 (Beginner).
  const experience = await allowedLevelKey(userId, assessmentData.experience);
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        experience,
        goals: assessmentData.goals,
        preferredDuration: assessmentData.preferredDuration,
        preferredTime: assessmentData.preferredTime,
        environment: assessmentData.environment,
        'preferences.sessionType': assessmentData.sessionType,
        'preferences.intensity': assessmentData.intensity,
        assessmentCompleted: true,
        onboardingData: {
          completedAt: new Date(),
          responses: assessmentData,
        },
      },
    },
    { new: true, runValidators: true }
  );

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
  const UserJourneyProgress = (await import('../models/UserJourneyProgress.js')).default;
  const Notification = (await import('../models/Notification.js')).default;

  // Delete practice-related data
  await Promise.all([
    UserSession.deleteMany({ user: userId }),
    Recommendation.deleteMany({ user: userId }),
    MoodLog.deleteMany({ user: userId }),
    JournalEntry.deleteMany({ user: userId }),
    UserJourneyProgress.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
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
        'gamification.badges': [],
        // A fresh start means starting at Level 1 again.
        'progression.unlockedLevel': 1,
        experience: 'beginner',
      },
    },
    { new: true }
  );

  if (!user) throw new AppError('User not found', 404);
  await User.updateOne({ _id: userId }, { $unset: { journeyBaseline: 1 } }); // XP is 0 again, so the baseline is moot
  return user;
};
