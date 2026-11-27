export const YOGA_EXPERIENCE = ['beginner', 'intermediate', 'advanced'];

export const YOGA_GOALS = [
  'flexibility',
  'mobility',
  'balance',
  'relaxation',
  'general_wellness',
  'mindfulness',
  'strength',
  'consistency',
];

export const ENVIRONMENTS = ['home', 'office', 'hotel', 'outdoor', 'studio', 'gym'];

export const PRACTICE_TIMES = ['morning', 'afternoon', 'evening', 'night', 'flexible'];

export const SESSION_TYPES = ['breathing', 'mobility', 'strength', 'flexibility', 'meditation', 'mixed', 'relaxation'];

export const INTENSITY_LEVELS = ['gentle', 'moderate', 'intense'];

export const POSE_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

export const POSE_CATEGORIES = [
  'standing',
  'seated',
  'supine',
  'prone',
  'balance',
  'inversion',
  'twist',
  'backbend',
  'forward_bend',
  'hip_opener',
  'arm_balance',
  'restorative',
  'breathing',
  'meditation',
];

export const TARGET_AREAS = [
  'full_body',
  'upper_body',
  'lower_body',
  'core',
  'back',
  'shoulders',
  'hips',
  'legs',
  'arms',
  'neck',
  'spine',
  'chest',
  'ankles',
  'wrists',
];

export const MOOD_RANGE = { min: 1, max: 10 };
export const STRESS_RANGE = { min: 1, max: 10 };
export const ENERGY_RANGE = { min: 1, max: 10 };
export const FOCUS_RANGE = { min: 1, max: 10 };

export const SESSION_DURATIONS = [5, 10, 15, 20, 30, 45, 60];

export const USER_ROLES = ['user', 'admin'];

export const XP_VALUES = {
  SESSION_COMPLETE: 50,
  SESSION_WITH_CAMERA: 20,
  STREAK_BONUS: 10,
  CHALLENGE_COMPLETE: 100,
  JOURNAL_ENTRY: 5,
  MOOD_LOG: 5,
  FIRST_SESSION: 25,
};

export const LEVELS = [
  { level: 1, name: 'Seedling', xpRequired: 0 },
  { level: 2, name: 'Sprout', xpRequired: 100 },
  { level: 3, name: 'Sapling', xpRequired: 300 },
  { level: 4, name: 'Bloom', xpRequired: 600 },
  { level: 5, name: 'Blossom', xpRequired: 1000 },
  { level: 6, name: 'Tree', xpRequired: 1500 },
  { level: 7, name: 'Grove', xpRequired: 2200 },
  { level: 8, name: 'Forest', xpRequired: 3000 },
  { level: 9, name: 'Mountain', xpRequired: 4000 },
  { level: 10, name: 'Summit', xpRequired: 5500 },
  { level: 11, name: 'Sky', xpRequired: 7500 },
  { level: 12, name: 'Cosmos', xpRequired: 10000 },
];

/**
 * Practice levels. A user starts at Level 1 and unlocks the next level by
 * completing enough QUALIFYING sessions (see MIN_COMPLETION_RATIO). The server
 * is the only authority: the client just displays what /api/progression says.
 */
export const PROGRESSION_TIERS = [
  { level: 1, key: 'beginner', label: 'Beginner', sessionsRequired: 0 },
  { level: 2, key: 'intermediate', label: 'Intermediate', sessionsRequired: 5 },
  { level: 3, key: 'advanced', label: 'Advanced', sessionsRequired: 15 },
];

/** A session only counts (XP, streak, unlocks) if the user spent at least this share of its planned time. */
export const MIN_COMPLETION_RATIO = 0.5;
