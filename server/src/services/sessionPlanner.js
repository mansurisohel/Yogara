/**
 * Session planner — pure functions, no database.
 *
 * Given the pose library and a person's choices, builds an ordered sequence
 * whose durations add up to EXACTLY the requested time.
 *
 * Structure (each exercise is tagged with a `phase`):
 *   warmup   centring breath + a few gentle, mobilising poses
 *   main     the core practice, ordered standing → balance → floor → inversions
 *   rest     short breathing / Child's-pose resets between main blocks (>= 15 min)
 *   cooldown winding-down stretches, then a final relaxation (Savasana)
 *
 * How the three user choices change the result
 *   duration   sets the phase budgets; the sum of all holds equals the total.
 *   level      pose pool (beginner = beginner poses only), preference for harder
 *              poses at higher levels, hold lengths, and the maximum hold.
 *   intensity  hold lengths, pose emphasis, and the warm-up/cooldown share.
 *
 * The player does not add time between poses, so transition time is folded
 * into each hold rather than subtracted separately. That is what makes the
 * total exact.
 */

/** Test hook: counts how often the last-resort duration correction was needed (should stay 0). */
export const plannerStats = { safetyCorrections: 0, widenedCaps: 0, widenedBy: {} };

export const PHASES = ['warmup', 'main', 'rest', 'cooldown'];
export const PHASE_LABELS = { warmup: 'Warm-up', main: 'Main practice', rest: 'Breathing reset', cooldown: 'Cooldown' };

const STEP = 5; // all durations are multiples of 5 seconds
const MIN_HOLD = 30; // nobody can settle into a pose in less than ~30 s (about 5 breaths)

const round5 = (n) => Math.round(n / STEP) * STEP;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const LEVEL_ALLOWED = {
  beginner: ['beginner'],
  intermediate: ['beginner', 'intermediate'],
  advanced: ['beginner', 'intermediate', 'advanced'],
};
// Target hold (seconds) for a typical active pose at ~10 minutes: ~5-7 slow breaths.
const BASE_HOLD = { beginner: 45, intermediate: 52, advanced: 60 };
const INTENSITY_HOLD = { gentle: 0.9, moderate: 1, intense: 1.1 };
// Preference for poses of each difficulty, by the person's level.
const LEVEL_POSE_PREFERENCE = {
  beginner: { beginner: 1, intermediate: 1, advanced: 1 },
  intermediate: { beginner: 0.9, intermediate: 1.35, advanced: 1 },
  advanced: { beginner: 0.75, intermediate: 1.25, advanced: 1.8 },
};

/**
 * Fractions of the total, by session length: [warmup, main, cooldown].
 * Short sessions give the warm-up and cooldown more room because they have only a few, longer steps.
 */
const PHASE_SPLIT = [
  [20, [0.2, 0.5, 0.3]],
  [30, [0.17, 0.55, 0.28]],
  [45, [0.14, 0.6, 0.26]],
  [Infinity, [0.12, 0.62, 0.26]],
];

/**
 * How many timed steps (rows in the session) each length gets, per phase.
 *   - Up to 20 minutes: 6-8 steps in total. Fewer, properly held poses beat a rushed parade of them.
 *   - Longer sessions grow gradually so no single hold turns into an endurance test.
 * A pose practised on both sides is two steps (right, then left). The breathing resets only appear
 * in 45+ minute sessions and count as steps too.
 */
const STRUCTURE = [
  [5, { warmup: 1, main: 3, cooldown: 2, rests: 0 }], //  6 steps
  [10, { warmup: 2, main: 4, cooldown: 2, rests: 0 }], //  8
  [15, { warmup: 2, main: 4, cooldown: 2, rests: 0 }], //  8
  [20, { warmup: 2, main: 4, cooldown: 2, rests: 0 }], //  8
  [30, { warmup: 3, main: 8, cooldown: 3, rests: 0 }], // 14
  [45, { warmup: 3, main: 12, cooldown: 3, rests: 2 }], // 20
  [Infinity, { warmup: 4, main: 16, cooldown: 4, rests: 2 }], // 26
];

export function structureFor(minutes) {
  const row = STRUCTURE.find(([limit]) => minutes <= limit)[1];
  return { ...row, total: row.warmup + row.main + row.cooldown + row.rests };
}

/* ------------------------------------------------------------------------ *
 * Pose helpers
 * ------------------------------------------------------------------------ */
const has = (pose, ...cats) => (pose.categories || []).some((c) => cats.includes(c));
const idOf = (p) => String(p._id ?? p.id ?? p.slug ?? p.name);
export const slugOf = (p) =>
  p.slug || String(p.name || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const FALLBACK_BILATERAL = new Set([
  'tree-pose', 'warrior-i', 'warrior-ii', 'warrior-iii', 'triangle-pose', 'half-moon-pose',
  'extended-side-angle', 'low-lunge', 'pigeon-pose', 'seated-spinal-twist',
]);
export const isBilateral = (p) => (typeof p.bilateral === 'boolean' ? p.bilateral : FALLBACK_BILATERAL.has(slugOf(p)));

const isBreathing = (p) => has(p, 'breathing');
const isSavasana = (p) => has(p, 'supine') && has(p, 'restorative') && has(p, 'meditation');
const isMeditation = (p) => has(p, 'meditation') && !has(p, 'supine') && !isBreathing(p);
const isRestorative = (p) => has(p, 'restorative');

// Preferred order for the gentle phases (domain knowledge, matched by slug).
const WARMUP_ORDER = ['cat-cow-stretch', 'puppy-pose', 'downward-facing-dog', 'standing-forward-bend', 'mountain-pose'];
const COOLDOWN_ORDER = ['seated-spinal-twist', 'seated-forward-bend', 'happy-baby-pose', 'reclined-bound-angle', 'legs-up-the-wall'];
const REST_ORDER = ['childs-pose'];

/** Standing → balance → core → backbends → hips → twists → folds → floor → inversions. */
const FLOW = [
  (p) => has(p, 'standing'),
  (p) => has(p, 'balance'),
  (p) => has(p, 'arm_balance', 'prone'),
  (p) => has(p, 'backbend'),
  (p) => has(p, 'hip_opener'),
  (p) => has(p, 'twist'),
  (p) => has(p, 'forward_bend', 'seated'),
  (p) => has(p, 'supine'),
  (p) => has(p, 'inversion'),
];
const flowRank = (p) => {
  const i = FLOW.findIndex((t) => t(p));
  return i === -1 ? FLOW.length : i;
};
const DIFF_ORDER = { beginner: 0, intermediate: 1, advanced: 2 };

/* ------------------------------------------------------------------------ *
 * Environment filtering
 * ------------------------------------------------------------------------ */
const ENV_DENY = {
  office: ['supine', 'prone', 'inversion', 'arm_balance', 'hip_opener'],
  hotel: ['inversion', 'arm_balance'],
};

function filterPool(poses, level, environment) {
  const allowed = LEVEL_ALLOWED[level] || LEVEL_ALLOWED.beginner;
  const byLevel = poses.filter((p) => allowed.includes(p.difficulty));
  const deny = ENV_DENY[environment];
  if (!deny) return byLevel;
  const byEnv = byLevel.filter((p) => !has(p, ...deny));
  // A tiny pool would make a poor session; relax the environment rule instead.
  return byEnv.length >= 5 ? byEnv : byLevel;
}

/* ------------------------------------------------------------------------ *
 * Scoring (mood + goal + preferences + history)
 * ------------------------------------------------------------------------ */
const SESSION_TYPE_BOOST = {
  breathing: { categories: ['breathing', 'meditation', 'seated', 'restorative'], weight: 1.8 },
  mobility: { categories: ['twist', 'hip_opener', 'backbend', 'forward_bend'], weight: 1.6 },
  strength: { categories: ['standing', 'arm_balance', 'balance', 'backbend'], weight: 1.8 },
  flexibility: { categories: ['forward_bend', 'hip_opener', 'twist'], weight: 1.8 },
  meditation: { categories: ['meditation', 'breathing', 'seated', 'restorative'], weight: 2 },
  relaxation: { categories: ['restorative', 'supine', 'forward_bend', 'breathing'], weight: 2 },
};
const GOAL_BOOST = {
  flexibility: { areas: ['hips', 'legs', 'spine', 'shoulders'], categories: ['forward_bend', 'hip_opener'], weight: 1.8 },
  mobility: { areas: ['spine', 'shoulders', 'hips', 'ankles', 'wrists'], categories: ['twist', 'hip_opener'], weight: 1.6 },
  balance: { categories: ['balance', 'standing'], weight: 2 },
  relaxation: { categories: ['restorative', 'breathing', 'meditation', 'supine'], weight: 2 },
  general_wellness: { categories: ['standing', 'seated', 'breathing'], weight: 1.2 },
  mindfulness: { categories: ['meditation', 'breathing', 'seated'], weight: 2 },
  strength: { categories: ['standing', 'arm_balance', 'balance', 'backbend'], weight: 1.8 },
  consistency: { categories: [], weight: 1 },
};

export function scorePose(pose, ctx) {
  let s = 1;
  const { stress = 5, energy = 5, focus = 5 } = ctx;

  if (stress >= 7 && has(pose, 'breathing', 'restorative', 'meditation', 'seated')) s *= 2;
  if (energy <= 3 && has(pose, 'restorative', 'seated', 'supine', 'breathing')) s *= 1.8;
  if (energy >= 7 && has(pose, 'standing', 'balance', 'backbend', 'arm_balance')) s *= 1.5;
  if (focus <= 3 && has(pose, 'breathing', 'meditation', 'balance')) s *= 1.5;

  const goal = GOAL_BOOST[ctx.goal];
  if (goal) {
    if (goal.categories?.length && has(pose, ...goal.categories)) s *= goal.weight;
    if (goal.areas?.some((a) => (pose.targetAreas || []).includes(a))) s *= 1.3;
  }

  // Long average holds (about 90 s+) suit slow, floor-based poses; hold a standing pose that long
  // and it stops being practice. Prefer poses that are naturally held for a couple of minutes.
  if (ctx.avgHold >= 90) {
    if (has(pose, 'forward_bend', 'hip_opener', 'supine', 'seated', 'restorative', 'twist')) s *= 1.8;
    if (has(pose, 'standing', 'balance', 'arm_balance', 'inversion')) s *= 0.5;
  }

  const typeBoost = SESSION_TYPE_BOOST[ctx.sessionType];
  if (typeBoost && has(pose, ...typeBoost.categories)) s *= typeBoost.weight;

  s *= (LEVEL_POSE_PREFERENCE[ctx.level] || LEVEL_POSE_PREFERENCE.beginner)[pose.difficulty] ?? 1;

  if (ctx.intensity === 'gentle') {
    if (has(pose, 'restorative', 'seated', 'supine', 'forward_bend')) s *= 1.4;
    if (has(pose, 'arm_balance') || (has(pose, 'inversion') && !isRestorative(pose))) s *= 0.5;
    if (has(pose, 'balance')) s *= 0.8;
  } else if (ctx.intensity === 'intense') {
    if (has(pose, 'standing', 'arm_balance', 'balance', 'backbend')) s *= 1.4;
    if (isRestorative(pose)) s *= 0.7;
  }

  const id = idOf(pose);
  if (ctx.recentPoseIds?.includes(id)) s *= 0.5;
  if (ctx.highRatedPoseIds?.includes(id)) s *= 1.3;

  // Small jitter so two sessions with identical inputs aren't identical.
  return s * (1 + ((ctx.random ? ctx.random() : Math.random()) - 0.5) * 0.2);
}

/* ------------------------------------------------------------------------ *
 * Durations — a target hold, per-pose weights, and an exact fit
 * ------------------------------------------------------------------------ */

/**
 * Average time per step for this session length: the total divided by its step count
 * (see STRUCTURE). It is the anchor the individual holds are scaled around.
 */
export function targetHold(minutes) {
  return clamp(round5((minutes * 60) / structureFor(minutes).total), 30, 300);
}

const isGentleKind = (p) => has(p, 'restorative', 'meditation', 'breathing');

/** How long this KIND of pose is held relative to a typical one. */
function typeFactor(p) {
  if (has(p, 'restorative')) return 1.5;
  if (has(p, 'meditation', 'breathing')) return 1.3;
  if (has(p, 'arm_balance')) return 0.75;
  if (has(p, 'balance')) return 0.85;
  if (has(p, 'inversion')) return 0.9;
  if (has(p, 'hip_opener')) return 1.2;
  if (has(p, 'forward_bend')) return 1.15;
  if (has(p, 'seated', 'supine')) return 1.1;
  return 1; // standing, backbends, twists
}

/** Poses harder than the practitioner's level are held a little less; easier ones a little more. */
function difficultyFactor(p, level) {
  const gap = (DIFF_ORDER[p.difficulty] ?? 0) - (DIFF_ORDER[level] ?? 0);
  return gap > 0 ? 0.9 : gap < 0 ? 1.05 : 1;
}

/** Ramp up at the start of the main block, peak in the middle, then settle. */
function positionFactor(index, count) {
  if (count < 4) return 1;
  const pos = (index + 0.5) / count;
  if (pos < 0.2) return 0.92;
  if (pos >= 0.4 && pos <= 0.75) return 1.08;
  return 1;
}

/** Poses that best match the person's goals/mood (higher score) get a touch more time. */
function importanceFactor(percentile) {
  return percentile >= 0.67 ? 1.06 : percentile <= 0.33 ? 0.95 : 1;
}

/** Longest a pose may be held, as a multiple of the target hold. */
/** Longest sensible hold for this KIND of pose, in seconds (standing/balance poses tire; floor poses don't). */
function maxHoldFor(p) {
  if (isGentleKind(p)) return 240; // restorative, meditation, breathing
  if (has(p, 'balance', 'arm_balance')) return 90;
  if (has(p, 'standing', 'inversion', 'backbend')) return 120;
  return 180; // forward bends, hip openers, twists, seated and lying-down poses
}
const minHoldFor = (H) => Math.max(MIN_HOLD, round5(H * 0.55));

/**
 * Give every item a duration so that sum(duration * sides) === budget exactly.
 * Items: { hold (relative weight), min, max, sides }.  `sides` is 2 for poses
 * done on both sides: they share ONE duration (so left and right are always
 * equal) and move in steps of 10 s instead of 5 s.
 * Returns an array of per-item durations, or null if the budget can't be met.
 */
export function fitDurations(items, budget) {
  if (!items.length) return budget === 0 ? [] : null;
  const mult = (i) => i.sides || 1;
  const minSum = items.reduce((a, i) => a + i.min * mult(i), 0);
  const maxSum = items.reduce((a, i) => a + i.max * mult(i), 0);
  if (budget < minSum || budget > maxSum) return null;

  const weightSum = items.reduce((a, i) => a + i.hold * mult(i), 0);
  const scale = budget / weightSum;
  const d = items.map((i) => clamp(round5(i.hold * scale), i.min, i.max));

  let diff = budget - d.reduce((a, v, k) => a + v * mult(items[k]), 0);
  const order = items.map((_, k) => k).sort((a, b) => items[b].hold - items[a].hold);
  const dir = diff > 0 ? 1 : -1;
  let guard = 20_000;
  while (diff !== 0 && guard-- > 0) {
    let moved = false;
    for (const k of order) {
      if (diff === 0) break;
      const cost = STEP * mult(items[k]);
      if (Math.abs(diff) < cost) continue;
      const next = d[k] + dir * STEP;
      if (next >= items[k].min && next <= items[k].max) {
        d[k] = next;
        diff -= dir * cost;
        moved = true;
      }
    }
    if (!moved) return null;
  }
  return d;
}

/* ------------------------------------------------------------------------ *
 * Phase budgets
 * ------------------------------------------------------------------------ */
const round10 = (n) => Math.round(n / 10) * 10;

export function phaseBudgets(minutes, { intensity, calm }) {
  const total = minutes * 60;
  const [w0, , c0] = PHASE_SPLIT.find(([limit]) => minutes <= limit)[1];
  let w = w0, c = c0;
  // Short sessions have only 2-4 steps per phase, so a big shift would stretch those few steps;
  // the same adjustments apply in full only once there is room for them.
  const k = minutes <= 20 ? 0.35 : 1;
  if (intensity === 'gentle') { w += 0.02 * k; c += 0.03 * k; }
  if (intensity === 'intense') { w += 0.01 * k; c -= 0.02 * k; }
  if (calm) { w += 0.02 * k; c += 0.05 * k; }
  // Multiples of 10 so the main block can always be split into equal left/right halves.
  const warmup = Math.max(60, round10(total * w));
  const cooldown = Math.max(90, round10(total * c));
  return { warmup, main: total - warmup - cooldown, cooldown, total };
}

/** Length of the closing relaxation: ~15% of the session, never absurdly short or long. */
export const relaxationLength = (minutes) => clamp(round5(minutes * 9), 30, 360);

/* ------------------------------------------------------------------------ *
 * Cues
 * ------------------------------------------------------------------------ */
const swapSides = (text) =>
  text.replace(/\b(right|left)\b/gi, (m) => {
    const out = m.toLowerCase() === 'right' ? 'left' : 'right';
    return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
  });

function cueFor(pose, { side, level }) {
  let first = pose.instructions?.[0] || '';
  if (side === 'left') first = swapSides(first);
  const breath = level === 'beginner' && pose.breathingGuidance ? ` ${pose.breathingGuidance}` : '';
  const text = `${first}${first && !/[.!?]$/.test(first) ? '.' : ''}${breath}`.trim();
  return text || 'Breathe steadily and hold with ease.';
}

const TRANSITIONS = {
  warmup: ['Gently flow to the next warm-up pose.', 'Move mindfully as you keep warming up.', 'Take a breath and ease into the next position.'],
  main: ['Move mindfully to the next pose.', 'Transition with awareness to your next position.', 'Take a breath and flow to the next pose.', 'Release and move to the next position.'],
  rest: ['Come back to your breath.'],
  cooldown: ['Slowly release and move to the next resting pose.', 'Ease into the next calming position.', 'Let the body soften as you wind down.'],
};
const transitionFor = (phase, index) => (index === 0 ? '' : TRANSITIONS[phase][index % TRANSITIONS[phase].length]);

/* ------------------------------------------------------------------------ *
 * Choosing sessions' type
 * ------------------------------------------------------------------------ */
export function determineSessionType(ctx) {
  if (ctx.sessionType && ctx.sessionType !== 'mixed' && ctx.sessionType !== 'auto') return ctx.sessionType;
  if (ctx.stress >= 7 && ctx.energy <= 4) return 'relaxation';
  if (ctx.goal === 'mindfulness' || ctx.goal === 'relaxation') return 'meditation';
  if (ctx.goal === 'flexibility') return 'flexibility';
  if (ctx.goal === 'strength' && ctx.energy >= 5) return 'strength';
  if (ctx.goal === 'mobility') return 'mobility';
  if (ctx.environment === 'office') return 'breathing';
  return 'mixed';
}

/* ------------------------------------------------------------------------ *
 * The planner
 * ------------------------------------------------------------------------ */
function pickOrdered(candidates, order, count, scoreOf) {
  const orderIdx = (p) => {
    const i = order.indexOf(slugOf(p));
    return i === -1 ? order.length : i;
  };
  const chosen = [...candidates]
    .sort((a, b) => orderIdx(a) - orderIdx(b) || scoreOf(b) - scoreOf(a))
    .slice(0, count);
  return chosen.sort((a, b) => orderIdx(a) - orderIdx(b));
}

/**
 * @param {object} input
 * @param {object[]} input.poses  Plain pose objects ({ _id, name, categories, difficulty, defaultDuration, ... }).
 * @param {number}   input.minutes
 * @param {'beginner'|'intermediate'|'advanced'} [input.level]
 * @param {'gentle'|'moderate'|'intense'} [input.intensity]
 * @returns {{ exercises: object[], phases: object[], totalSeconds: number, sessionType: string, level: string, intensity: string }}
 */

/* ------------------------------------------------------------------------ *
 * The planner
 * ------------------------------------------------------------------------ */

/**
 * @param {object} input
 * @param {object[]} input.poses  Plain pose objects ({ _id, name, categories, difficulty, defaultDuration, ... }).
 * @param {number}   input.minutes
 * @param {'beginner'|'intermediate'|'advanced'} [input.level]
 * @param {'gentle'|'moderate'|'intense'} [input.intensity]
 * @returns {{ exercises: object[], phases: object[], totalSeconds: number, sessionType: string, level: string, intensity: string, targetHold: number }}
 */
export function planSession(input) {
  const minutes = clamp(Math.round(input.minutes || 15), 5, 60);
  const level = LEVEL_ALLOWED[input.level] ? input.level : 'beginner';
  const intensity = INTENSITY_HOLD[input.intensity] ? input.intensity : 'moderate';
  const ctx = { ...input, level, intensity, minutes };
  const sessionType = determineSessionType(ctx);
  ctx.sessionType = sessionType;
  const rows = structureFor(minutes);
  const H = targetHold(minutes);
  ctx.avgHold = H;
  const minH = minHoldFor(H);

  const calm =
    ['relaxation', 'meditation', 'breathing'].includes(sessionType) || ['relaxation', 'mindfulness'].includes(ctx.goal) || intensity === 'gentle';

  const pool = filterPool(input.poses || [], level, input.environment);
  if (!pool.length) {
    return { exercises: [], phases: [], totalSeconds: 0, sessionType, level, intensity, targetHold: H };
  }

  const scores = new Map(pool.map((p) => [idOf(p), scorePose(p, ctx)]));
  const scoreOf = (p) => scores.get(idOf(p)) ?? 1;
  const sortedScores = [...scores.values()].sort((a, b) => a - b);
  const percentileOf = (p) => sortedScores.filter((v) => v <= scoreOf(p)).length / sortedScores.length;

  const used = new Set();
  const exercises = [];
  const push = (pose, duration, phase, extra = {}) => {
    const side = extra.side || '';
    exercises.push({
      pose: pose._id ?? pose.id,
      duration,
      order: exercises.length,
      phase,
      side,
      round: extra.round || 1,
      instructions: extra.cue || cueFor(pose, { side, level }),
      transition: transitionFor(phase, exercises.filter((e) => e.phase === phase).length),
    });
  };

  /** Fit a phase; if the caps make it impossible, widen them once rather than miss the target. */
  const fitPhase = (items, budget, label = '?') => {
    let d = fitDurations(items, budget);
    if (!d) {
      plannerStats.widenedCaps++;
      plannerStats.widenedBy[label] = (plannerStats.widenedBy[label] || 0) + 1;
      d = fitDurations(items.map((i) => ({ ...i, min: MIN_HOLD, max: i.max * 2 })), budget);
    }
    return d;
  };

  const budgets = phaseBudgets(minutes, { intensity, calm });
  const breathing = pool.find(isBreathing) || input.poses.find(isBreathing);
  const savasana = pool.find(isSavasana);
  const meditation = pool.find(isMeditation);
  const finalPose = savasana || meditation || breathing || pool[pool.length - 1];

  // Wind-down candidates, and the few the cooldown needs: set them aside so the main practice
  // can't use them up (that is how the same pose ended up in both main and cooldown).
  const isCoolCandidate = (p) =>
    idOf(p) !== idOf(finalPose) && !isBreathing(p) && !isMeditation(p) && !isBilateral(p) &&
    has(p, 'restorative', 'supine', 'forward_bend', 'seated') && !has(p, 'standing', 'arm_balance', 'balance');
  const reservedCool = new Set(
    pickOrdered(pool.filter(isCoolCandidate), COOLDOWN_ORDER, Math.max(1, rows.cooldown - 1), scoreOf).map(idOf)
  );

  /* ---------------- Warm-up: centring breath + gentle mobilisers ---------------- */
  {
    let W = budgets.warmup;
    const count = rows.warmup; // the opening breath counts as one of them
    const warmCandidates = (strict) =>
      pool.filter(
        (p) => !isBreathing(p) && !isRestorative(p) && !isMeditation(p) && !isBilateral(p) && p.difficulty === 'beginner' &&
          !has(p, 'balance', 'arm_balance') && (!strict || WARMUP_ORDER.includes(slugOf(p)))
      );
    const strict = warmCandidates(true);
    const poses = pickOrdered(strict.length >= count - 1 ? strict : warmCandidates(false), WARMUP_ORDER, breathing ? count - 1 : count, scoreOf);

    const items = [];
    if (breathing) items.push({ pose: breathing, hold: H * 1.05, min: MIN_HOLD, max: 240, cue: 'Settle in. Breathe slowly through the nose and let your shoulders soften.' });
    for (const p of poses) items.push({ pose: p, hold: H * 0.95 * difficultyFactor(p, level), min: MIN_HOLD, max: maxHoldFor(p) });
    if (!items.length) items.push({ pose: pool[0], hold: H, min: MIN_HOLD, max: W });
    // Too few mobilisers for the time? Hand the surplus to the main practice instead of
    // stretching the warm-up poses far beyond a sensible hold.
    const warmCapacity = items.reduce((a, i) => a + i.max, 0);
    const warmBudget = Math.min(W, warmCapacity);
    budgets.main += W - warmBudget;
    let d = fitPhase(items, warmBudget, 'warmup');
    if (!d) { d = items.map((i) => i.min); d[0] += warmBudget - d.reduce((a, b) => a + b, 0); }
    items.forEach((it, i) => { push(it.pose, d[i], 'warmup', { cue: it.cue }); used.add(idOf(it.pose)); });
  }

  /* ---------------- Main practice (+ breathing resets) ---------------- */
  {
    const M = budgets.main;
    const nRest = rows.rests;
    const restPose = pool.find((p) => REST_ORDER.includes(slugOf(p))) || breathing;
    const restHold = restPose ? clamp(round10(H * 0.6), 30, 90) : 0;
    let rests = restPose ? nRest : 0;
    if (M - rests * restHold < 3 * minH) rests = 0;
    const poseBudget = M - rests * restHold;

    // Keep the warm-up poses and the few poses the cooldown needs out of the main block, so one
    // pose is never repeated across phases. Everything else (including long-hold floor poses) is fair game.
    const reserved = new Set(WARMUP_ORDER);
    const base = pool.filter((p) => !isBreathing(p) && !isMeditation(p) && !isSavasana(p) && (calm || !isRestorative(p)));
    const unused = base.filter((p) => !used.has(idOf(p)) && !reservedCool.has(idOf(p)));
    const fresh = unused.filter((p) => !reserved.has(slugOf(p)));
    const mainPool = fresh.length >= 4 ? fresh : unused.length >= 3 ? unused : base;
    const candidates = (mainPool.length ? mainPool : pool.filter((p) => !isBreathing(p))).map((p) => ({
      pose: p, sides: isBilateral(p) ? 2 : 1, score: scoreOf(p), stage: flowRank(p),
    }));

    // How many timed steps fit at the target hold (a two-sided pose is two steps).
    // The step count comes from the session length (STRUCTURE), not from dividing time by a hold.
    const targetSteps = Math.max(2, Math.min(rows.main, Math.floor(poseBudget / minH)));
    // Capacity-aware: each step should be able to HOLD its share of the time. Standing and balance
    // poses top out at 90-120 s, so when the share is longer than that, strongly prefer poses that
    // can take it (a soft preference: with a small pose library we still fill every step).
    const share = poseBudget / targetSteps;
    const allCandidates = [...candidates];
    candidates.forEach((c) => { if (maxHoldFor(c.pose) < share * 1.05) c.score *= 0.3; });

    const rounds = [];
    const stageCount = {};
    let steps = 0;
    const fillRound = (source, allowRepeat) => {
      const round = [];
      const left = new Set(source);
      for (;;) {
        const remaining = targetSteps - steps;
        if (remaining <= 0) break;
        const fits = [...left].filter((c) => c.sides <= remaining);
        // One step short and only two-sided poses remain. Sessions of up to 20 minutes must stay
        // within their step count, so reach for a one-sided pose from the wider pool instead;
        // longer sessions may run one step over rather than leave a gap.
        let options = fits;
        if (!fits.length && remaining === 1) {
          if (minutes <= 20) {
            const taken = new Set(rounds.flat().map((c) => idOf(c.pose)));
            options = allCandidates.filter((c) => c.sides === 1 && !taken.has(idOf(c.pose)) && !round.includes(c));
          } else {
            options = [...left];
          }
        }
        if (!options.length) break;
        let best = null;
        for (const c of options) {
          const adj = c.score * (allowRepeat ? 1 : Math.pow(0.85, stageCount[c.stage] || 0));
          if (!best || adj > best.adj) best = { c, adj };
        }
        left.delete(best.c);
        round.push(best.c);
        steps += best.c.sides;
        stageCount[best.c.stage] = (stageCount[best.c.stage] || 0) + 1;
      }
      return round;
    };
    rounds.push(fillRound(candidates, false));
    if (!rounds[0].length) { rounds[0].push([...candidates].sort((a, b) => b.score - a.score)[0]); steps = rounds[0][0].sides; }
    // Library smaller than the time needs: repeat the best poses for another round (never shrink the holds).
    // Short sessions (up to 20 min) never repeat a pose: with a small pool they simply have a step or
    // two fewer, and the time is spread over the poses they do have.
    while (minutes > 20 && steps < targetSteps && rounds.length < 4) {
      const best = [...rounds[0]].sort((a, b) => b.score - a.score);
      const extra = fillRound(best, true);
      if (!extra.length) break;
      rounds.push(extra);
    }

    // Order each round standing -> floor -> inversions, and expand two-sided poses.
    const ordered = [];
    rounds.forEach((r, ri) => {
      const sorted = [...r].sort(
        (a, b) => a.stage - b.stage || (has(a.pose, 'balance') ? 1 : 0) - (has(b.pose, 'balance') ? 1 : 0) ||
          DIFF_ORDER[a.pose.difficulty] - DIFF_ORDER[b.pose.difficulty] || b.score - a.score
      );
      for (const c of sorted) ordered.push({ ...c, round: ri + 1 });
    });

    // Weight = pose type x difficulty-vs-level x position in the sequence x importance.
    let units = ordered.map((c, i) => {
      const w = clamp(
        typeFactor(c.pose) * difficultyFactor(c.pose, level) * positionFactor(i, ordered.length) * importanceFactor(percentileOf(c.pose)),
        0.7, 1.5
      );
      return { ...c, hold: H * w, min: minH, max: maxHoldFor(c.pose), sides: c.sides };
    });

    // If the minimum holds alone exceed the budget, drop the least important poses.
    const minTotal = () => units.reduce((a, u) => a + u.min * u.sides, 0);
    while (units.length > 2 && minTotal() > poseBudget) {
      const idx = units.reduce((lo, u, i) => (u.score < units[lo].score ? i : lo), 0);
      units.splice(idx, 1);
    }

    const d = fitPhase(units, poseBudget, 'main');
    const durations = d || units.map((u) => u.hold);

    // Insert resets at even time intervals, never between the two sides of a pose.
    const cuts = [];
    for (let r = 1; r <= rests; r++) cuts.push((poseBudget * r) / (rests + 1));
    let elapsed = 0, nextCut = 0;
    units.forEach((u, i) => {
      const sides = u.sides === 2 ? ['right', 'left'] : [''];
      for (const side of sides) {
        push(u.pose, durations[i], 'main', { side, round: u.round });
        elapsed += durations[i];
      }
      used.add(idOf(u.pose));
      if (nextCut < cuts.length && elapsed >= cuts[nextCut] && i < units.length - 1) {
        push(restPose, restHold, 'rest', { cue: restPose === breathing ? 'Pause. Breathe in for 4, out for 6.' : 'Rest here. Let your breath settle before continuing.' });
        nextCut++;
      }
    });
    const placed = exercises.filter((e) => e.phase === 'rest').length;
    if (placed < rests) {
      const lastMain = [...exercises].reverse().find((e) => e.phase === 'main');
      if (lastMain) lastMain.duration += (rests - placed) * restHold;
    }
  }

  /* ---------------- Cooldown: wind-down stretches, then final relaxation ---------------- */
  {
    const C = budgets.cooldown;
    const final = finalPose;
    const F = Math.min(relaxationLength(minutes), C - minH > 0 ? C - minH : C);
    const coolAll = pool.filter(isCoolCandidate);
    const coolFresh = coolAll.filter((p) => !used.has(idOf(p)));
    const coolPool = coolFresh.length >= 2 ? coolFresh : coolAll;

    // A closing meditation only in longer, calmer sessions (it is one of the cooldown steps).
    const closer = calm && rows.cooldown >= 4 && (meditation || breathing) && idOf(meditation || breathing) !== idOf(final);
    const closerHold = closer ? clamp(round5(H * 1.3), 30, 180) : 0;
    const wanted = Math.max(1, rows.cooldown - 1 - (closer ? 1 : 0));
    const items = [];
    for (const p of pickOrdered(coolPool, COOLDOWN_ORDER, wanted, scoreOf)) {
      items.push({ pose: p, hold: H * typeFactor(p) * 0.95, min: minH, max: maxHoldFor(p) });
    }
    if (closer) items.push({ pose: meditation || breathing, hold: closerHold, min: MIN_HOLD, max: 240, cue: 'Let your mind settle. Follow the breath without trying to change it.' });

    // Never ask the stretches for less than their minimum or more than their maximum:
    // trim from the end if the budget is tight; the final relaxation absorbs any surplus.
    while (items.length > 1 && items.reduce((a, i) => a + i.min, 0) > C - F) items.pop();
    const capacity = items.reduce((a, i) => a + i.max, 0);
    const restBudget = Math.min(C - F, capacity);

    const finalItem = { pose: final, cue: 'Release all effort. Let the floor hold you and breathe naturally.' };
    let d = items.length ? fitPhase(items, restBudget, 'cooldown') : [];
    if (items.length && !d) d = items.map((i) => i.min);
    const restSum = d.reduce((a, b) => a + b, 0);
    finalItem.final = C - restSum; // fixed ~10% share plus any surplus
    items.forEach((it, i) => push(it.pose, d[i], 'cooldown', { cue: it.cue }));
    push(finalItem.pose, finalItem.final, 'cooldown', { cue: finalItem.cue });
  }

  /* ---------------- Final safety: land exactly on the target ---------------- */
  const total = exercises.reduce((a, e) => a + e.duration, 0);
  if (total !== minutes * 60) {
    plannerStats.safetyCorrections++;
    const last = exercises[exercises.length - 1];
    last.duration = Math.max(MIN_HOLD, last.duration + (minutes * 60 - total));
  }

  const phases = PHASES.map((key) => {
    const list = exercises.filter((e) => e.phase === key);
    return { key, label: PHASE_LABELS[key], seconds: list.reduce((a, e) => a + e.duration, 0), count: list.length };
  }).filter((p) => p.count > 0);

  return {
    exercises,
    phases,
    totalSeconds: exercises.reduce((a, e) => a + e.duration, 0),
    sessionType,
    level,
    intensity,
    targetHold: H,
  };
}

/** Plain-language explanation shown on the session intro screen. */
export function buildReasoning(ctx, plan) {
  const mins = (s) => `${Math.max(1, Math.round(s / 60))} min`;
  const parts = [];
  if (ctx.stress >= 7) parts.push('you reported high stress');
  else if (ctx.stress <= 3) parts.push('your stress is low');
  if (ctx.energy <= 3) parts.push('your energy is low');
  else if (ctx.energy >= 7) parts.push('you have plenty of energy');
  if (ctx.focus <= 3) parts.push('your focus needs a boost');
  if (ctx.environment && ctx.environment !== 'home') parts.push(`you're practising at ${ctx.environment === 'office' ? 'the office' : ctx.environment}`);
  const goalNames = {
    flexibility: 'improving flexibility', mobility: 'better mobility', balance: 'building balance', relaxation: 'relaxation',
    general_wellness: 'general wellness', mindfulness: 'mindfulness', strength: 'building strength', consistency: 'staying consistent',
  };
  if (ctx.goal) parts.push(`your focus is ${goalNames[ctx.goal] || ctx.goal}`);

  const phaseText = plan.phases.map((p) => `${mins(p.seconds)} ${p.label.toLowerCase()}`).join(', ');
  const head = `A ${ctx.minutes}-minute ${plan.level} session at ${plan.intensity} intensity: ${phaseText}.`;
  const why = parts.length ? ` Chosen because ${parts.join(', ')}.` : '';
  const tail =
    ctx.stress >= 7
      ? ' We leaned on calming breathwork and gentle movement to ease your stress.'
      : ctx.energy >= 7
      ? ' We included more active poses to channel your energy.'
      : '';
  return `${head}${why}${tail}`;
}

