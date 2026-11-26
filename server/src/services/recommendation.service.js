import YogaPose from '../models/YogaPose.js';
import YogaSession from '../models/YogaSession.js';
import UserSession from '../models/UserSession.js';
import Recommendation from '../models/Recommendation.js';
import { AppError } from '../middleware/errorHandler.js';
import { planSession, buildReasoning } from './sessionPlanner.js';
import { dedupePoses } from './poseIdentity.js';
import { OFFICIAL_POSE_NAMES } from '../seed/catalog.js';
import { assertLevelAllowed, allowedLevelKey } from './progression.service.js';
import { dropStaleUniqueIndexes } from '../config/indexes.js';
import { createWithIndexRepair } from '../utils/retryOnStaleIndex.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const TYPE_LABEL = {
  mixed: 'Balanced', breathing: 'Breathwork', mobility: 'Mobility', strength: 'Strength',
  flexibility: 'Flexibility', meditation: 'Mindfulness', relaxation: 'Relaxation',
};

/**
 * Generated sessions are per-user and never need to be unique, so a duplicate-key error here can
 * only come from a stale unique index left in the database by an older schema (e.g. a removed
 * `slug` field: every new document has slug = null, so the 2nd insert collides). See
 * utils/retryOnStaleIndex.js: repair those indexes, retry once, and surface the real error otherwise.
 */
const createRepairing = (create) => createWithIndexRepair(create, dropStaleUniqueIndexes, (m) => console.error(m));

/**
 * Builds a personalised session and stores it.
 *
 * `time`, `difficulty`, `intensity` and `sessionType` are the user's own
 * choices; when omitted they fall back to the saved profile, then to defaults.
 * The planning itself lives in sessionPlanner.js (pure + unit-tested).
 */
export async function generateSession({
  user, mood, stress, energy, focus, goal, time, environment, difficulty, intensity, sessionType,
}) {
  // An explicitly requested level must be unlocked (403 otherwise). With no request, use the
  // saved level capped at what is unlocked, so a locked level can never slip in by default.
  if (difficulty) await assertLevelAllowed(user._id, difficulty);
  const level = difficulty || (await allowedLevelKey(user._id, user.experience));
  const chosenIntensity = intensity || user.preferences?.intensity || 'moderate';
  const chosenType = sessionType || user.preferences?.sessionType || 'mixed';
  const minutes = time || user.preferredDuration || 15;
  const env = environment || user.environment || 'home';

  const [recent, highRated, poses] = await Promise.all([
    UserSession.find({ user: user._id, status: 'completed' })
      .select('posesCompleted.pose').sort({ completedAt: -1 }).limit(5).lean(),
    UserSession.find({ user: user._id, status: 'completed', rating: { $gte: 4 } })
      .select('posesCompleted.pose').sort({ completedAt: -1 }).limit(10).lean(),
    YogaPose.find({ isActive: true }).lean(),
  ]);

  if (!poses.length) {
    throw new AppError(
      'The pose library is empty, so a session cannot be built. Run "npm run seed" in the server folder (or restart the server with AUTO_SEED enabled).',
      503,
      'POSE_LIBRARY_EMPTY'
    );
  }

  const ids = (sessions) =>
    sessions.flatMap((s) => (s.posesCompleted || []).map((p) => p.pose?.toString())).filter(Boolean);

  // One entry per real pose: near-duplicates in the database must not be chosen twice in a session.
  const uniquePoses = dedupePoses(poses, { officialNames: OFFICIAL_POSE_NAMES });

  const ctx = {
    mood, stress, energy, focus, goal, environment: env, minutes,
    level, intensity: chosenIntensity, sessionType: chosenType,
    recentPoseIds: ids(recent), highRatedPoseIds: ids(highRated),
  };

  const plan = planSession({ ...ctx, poses: uniquePoses });
  if (!plan.exercises.length) {
    throw new AppError('We could not build a session from the current pose library.', 503, 'PLAN_EMPTY');
  }
  const reasoning = buildReasoning(ctx, plan);

  const sessionDoc = {
    title: `${TYPE_LABEL[plan.sessionType] || cap(plan.sessionType)} Flow — ${minutes} min`,
    description: reasoning,
    type: plan.sessionType,
    difficulty: plan.level,
    estimatedDuration: minutes,
    environments: [env],
    goals: [goal],
    exercises: plan.exercises,
    isGenerated: true,
    generatedFor: user._id,
    reasoning,
  };
  const session = await createRepairing(() => YogaSession.create(sessionDoc));

  const hour = new Date().getHours();
  const recommendation = await createRepairing(() => Recommendation.create({
    user: user._id,
    session: session._id,
    reasoning,
    inputs: {
      mood, stress, energy, focus, goal, time: minutes, environment: env,
      experience: user.experience || '', difficulty: plan.level, intensity: plan.intensity, sessionType: plan.sessionType,
    },
    status: 'presented',
    prediction: { completionProbability: 0.7, source: 'rule' },
    timeOfDay: hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening',
  }));

  const populated = await session.populate('exercises.pose');

  return {
    session: populated,
    reasoning,
    plan: { totalSeconds: plan.totalSeconds, phases: plan.phases },
    recommendation: recommendation._id,
  };
}
