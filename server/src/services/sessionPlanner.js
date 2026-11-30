/**
 * Session planner — pure functions, no database.
 *
 * Given the pose library and a person's choices, builds an ordered sequence of
 * 7 to 9 DIFFERENT poses whose holds add up to EXACTLY the requested time.
 *
 * Hard rules (enforced here and re-checked by the caller):
 *   - never fewer than MIN_POSES (7) and never more than MAX_POSES (9) poses
 *     (only when the library itself has fewer eligible poses can a plan be shorter)
 *   - no pose appears twice: a pose practised on both sides is ONE entry with
 *     `side: 'both'` — the player splits its time evenly between right and left
 *   - sum of durations === minutes * 60
 *
 * Structure (each exercise is tagged with a `phase`):
 *   warmup   centring breath + a gentle mobilising pose
 *   main     the core practice, ordered standing → balance → floor → inversions
 *   rest     (20+ min) one Child's-pose reset in the middle of the main block
 *   cooldown a winding-down stretch (or two), then a final relaxation (Savasana)
 *
 * How the choices change the result
 *   duration   sets how many poses (7 / 8 / 9) and how long each is held
 *   level      pose pool (beginner = beginner poses only) and preference for harder poses
 *   intensity  pose emphasis and the warm-up/cool-down balance
 *   goal/mood  pose scoring
 */

/** Test hook: counts how often the last-resort duration correction was needed (should stay 0). */
export const plannerStats = { safetyCorrections: 0 };

export const MIN_POSES = 7;
export const MAX_POSES = 9;

export const PHASES = ['warmup', 'main', 'rest', 'cooldown'];
export const PHASE_LABELS = { warmup: 'Warm-up', main: 'Main practice', rest: 'Breathing reset', cooldown: 'Cooldown' };

const STEP = 5; // all durations are multiples of 5 seconds
const MIN_HOLD = 30; // nobody can settle into a pose in less than ~30 s (about 5 breaths); per side for two-sided poses
const MAX_BILATERAL = 2; // two-sided poses cost twice the time, so keep a session from being all of them

const round5 = (n) => Math.round(n / STEP) * STEP;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** 7 poses up to 10 min, 8 up to 20 min, 9 beyond — always inside [MIN_POSES, MAX_POSES]. */
export const poseCountFor = (minutes) => clamp(minutes <= 10 ? 7 : minutes <= 20 ? 8 : 9, MIN_POSES, MAX_POSES);

const LEVEL_ALLOWED = {
  beginner: ['beginner'],
  intermediate: ['beginner', 'intermediate'],
  advanced: ['beginner', 'intermediate', 'advanced'],
};
const INTENSITIES = ['gentle', 'moderate', 'intense'];
// Preference for poses of each difficulty, by the person's level.
const LEVEL_POSE_PREFERENCE = {
  beginner: { beginner: 1, intermediate: 1, advanced: 1 },
  intermediate: { beginner: 0.9, intermediate: 1.35, advanced: 1 },
  advanced: { beginner: 0.75, intermediate: 1.25, advanced: 1.8 },
};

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
 * Durations — per-pose weights and an exact fit
 * ------------------------------------------------------------------------ */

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
  if (count < 3) return 1;
  const pos = (index + 0.5) / count;
  if (pos < 0.25) return 0.92;
  if (pos >= 0.4 && pos <= 0.75) return 1.08;
  return 1;
}

/** Poses that best match the person's goals/mood (higher score) get a touch more time. */
function importanceFactor(percentile) {
  return percentile >= 0.67 ? 1.06 : percentile <= 0.33 ? 0.95 : 1;
}

/** Time share of each phase's poses (relative). */
const PHASE_WEIGHT = { warmup: 0.9, main: 1.12, rest: 0.8, cooldown: 1 };

/**
 * Give every item a duration so that sum(duration * sides) === budget exactly.
 * Items: { hold (relative weight), min, max, sides }.  `sides` is 2 for poses
 * done on both sides: the stored duration is PER SIDE (so left and right are
 * always equal) and moves in steps of 5 s per side, i.e. 10 s overall.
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
  let guard = 50_000;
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

/** Length of the closing relaxation: ~10% of the session, never absurdly short or long. */
export const relaxationLength = (minutes) => clamp(round5(minutes * 6), 30, 300);

/* ------------------------------------------------------------------------ *
 * Cues
 * ------------------------------------------------------------------------ */
const swapSides = (text) =>
  text.replace(/\b(right|left)\b/gi, (m) => {
    const out = m.toLowerCase() === 'right' ? 'left' : 'right';
    return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
  });

const sentence = (t) => (t && !/[.!?]$/.test(t) ? `${t}.` : t);

/** Whole-minute / second wording for a hold, used in the cues of long holds. */
function breathsFor(seconds) {
  return Math.max(5, Math.round(seconds / 6 / 5) * 5); // ~6 s per slow breath
}

function cueFor(pose, { bilateral, level, perSide }) {
  const first = pose.instructions?.[0] || '';
  const breath = level === 'beginner' && pose.breathingGuidance ? ` ${pose.breathingGuidance}` : '';
  const parts = [sentence(first) + breath];
  if (bilateral) parts.push(`Hold ${Math.round(perSide)} seconds on the right, then switch and repeat on the left.`);
  else if (perSide >= 150) parts.push(`Stay for about ${breathsFor(perSide)} slow breaths, softening a little more with each exhale.`);
  const text = parts.join(' ').replace(/\s+/g, ' ').trim();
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
 * How the poses are split between the phases for a given total.
 * Always sums to `count` (7..9). Warm-up and cooldown stay short on purpose: the
 * point of a 7-9 pose session is a focused main practice with a proper wind-down.
 */
export function phaseLayout(count, { calm = false } = {}) {
  const warmup = 2;
  let cooldown = count >= 9 ? 3 : 2;
  if (calm && count >= 8 && cooldown < 3) cooldown = 3;
  const main = count - warmup - cooldown; // 3..4 (calm 7-pose sessions keep 3)
  return { warmup, main, cooldown };
}

/**
 * @param {object} input
 * @param {object[]} input.poses  Plain pose objects ({ _id, name, categories, difficulty, ... }).
 * @param {number}   input.minutes 5..60
 * @param {'beginner'|'intermediate'|'advanced'} [input.level]
 * @param {'gentle'|'moderate'|'intense'} [input.intensity]
 * @returns {{ exercises: object[], phases: object[], totalSeconds: number, sessionType: string, level: string, intensity: string, poseCount: number }}
 */
export function planSession(input) {
  const minutes = clamp(Math.round(input.minutes || 15), 5, 60);
  const level = LEVEL_ALLOWED[input.level] ? input.level : 'beginner';
  const intensity = INTENSITIES.includes(input.intensity) ? input.intensity : 'moderate';
  const ctx = { ...input, level, intensity, minutes };
  const sessionType = determineSessionType(ctx);
  ctx.sessionType = sessionType;
  const total = minutes * 60;

  const calm =
    ['relaxation', 'meditation', 'breathing'].includes(sessionType) || ['relaxation', 'mindfulness'].includes(ctx.goal) || intensity === 'gentle';

  const pool = filterPool(input.poses || [], level, input.environment);
  const empty = { exercises: [], phases: [], totalSeconds: 0, sessionType, level, intensity, poseCount: 0 };
  if (!pool.length) return empty;

  const scores = new Map(pool.map((p) => [idOf(p), scorePose(p, ctx)]));
  const scoreOf = (p) => scores.get(idOf(p)) ?? 1;
  const sortedScores = [...scores.values()].sort((a, b) => a - b);
  const percentileOf = (p) => sortedScores.filter((v) => v <= scoreOf(p)).length / sortedScores.length;

  // The target is 7-9; a library with fewer eligible poses simply yields a shorter plan
  // (a pose is never repeated just to reach the count).
  const wanted = poseCountFor(minutes);
  const count = Math.min(wanted, MAX_POSES, pool.length);
  const layout = phaseLayout(count, { calm });
  if (count < wanted) {
    // Tiny library: shrink the main block first, then the cooldown.
    layout.main = Math.max(1, count - layout.warmup - layout.cooldown);
    layout.cooldown = Math.max(1, count - layout.warmup - layout.main);
    layout.warmup = count - layout.main - layout.cooldown;
  }

  const used = new Set();
  const take = (p) => { used.add(idOf(p)); return p; };
  const free = (p) => !used.has(idOf(p));

  const breathing = pool.find(isBreathing);
  const savasana = pool.find(isSavasana);
  const meditation = pool.find(isMeditation);
  const childs = pool.find((p) => REST_ORDER.includes(slugOf(p)));

  /* ---------------- Closing relaxation (chosen first so nothing else takes it) ---------------- */
  const final = take(savasana || meditation || breathing || pool.find((p) => isRestorative(p)) || [...pool].sort((a, b) => scoreOf(a) - scoreOf(b))[0]);

  /* ---------------- Rest pose: one Child's-pose reset on longer sessions ---------------- */
  const wantRest = minutes >= 20 && layout.main >= 4 && childs && free(childs);
  const restPose = wantRest ? take(childs) : null;

  /* ---------------- Warm-up ---------------- */
  const warmCandidates = (strict) =>
    pool.filter(
      (p) => free(p) && !isBreathing(p) && !isRestorative(p) && !isMeditation(p) && !isBilateral(p) && p.difficulty === 'beginner' &&
        !has(p, 'balance', 'arm_balance') && (!strict || WARMUP_ORDER.includes(slugOf(p)))
    );
  const warmPoses = [];
  if (breathing && free(breathing) && layout.warmup >= 2) warmPoses.push(take(breathing));
  const strictWarm = warmCandidates(true);
  const warmPool = strictWarm.length >= layout.warmup - warmPoses.length ? strictWarm : warmCandidates(false);
  for (const p of pickOrdered(warmPool, WARMUP_ORDER, layout.warmup - warmPoses.length, scoreOf)) warmPoses.push(take(p));
  // Not enough gentle mobilisers (very small pools): fall back to the best-scoring free poses.
  while (warmPoses.length < layout.warmup) {
    const next = [...pool].filter(free).sort((a, b) => scoreOf(b) - scoreOf(a))[0];
    if (!next) break;
    warmPoses.push(take(next));
  }

  /* ---------------- Cooldown (stretches; the closing relaxation is added last) ---------------- */
  const stretchCount = Math.max(0, layout.cooldown - 1);
  const coolAll = pool.filter(
    (p) => free(p) && !isBreathing(p) && !isMeditation(p) && !isBilateral(p) &&
      has(p, 'restorative', 'supine', 'forward_bend', 'seated') && !has(p, 'standing', 'arm_balance', 'balance')
  );
  const coolPoses = [];
  // A calm session ends with a seated stillness before Savasana when the library has one to spare.
  if (calm && stretchCount >= 2 && meditation && free(meditation)) coolPoses.push(take(meditation));
  for (const p of pickOrdered(coolAll.filter(free), COOLDOWN_ORDER, stretchCount - coolPoses.length, scoreOf)) coolPoses.push(take(p));
  coolPoses.sort((a, b) => (isMeditation(a) ? 1 : 0) - (isMeditation(b) ? 1 : 0)); // meditation last, just before Savasana

  /* ---------------- Main practice ---------------- */
  const mainSlots = layout.main - (restPose ? 1 : 0);
  const reserved = new Set([...WARMUP_ORDER, ...(calm ? [] : COOLDOWN_ORDER)]);
  const base = pool.filter((p) => free(p) && !isBreathing(p) && !isMeditation(p) && !isSavasana(p) && (calm || !isRestorative(p)));
  const fresh = base.filter((p) => !reserved.has(slugOf(p)));
  // Prefer poses that aren't "owned" by the warm-up/cool-down, but never run short of choices.
  const mainPool = fresh.length >= mainSlots ? fresh : base;
  const candidates = mainPool.map((p) => ({ pose: p, sides: isBilateral(p) ? 2 : 1, score: scoreOf(p), stage: flowRank(p) }));

  const chosen = [];
  const stageCount = {};
  let bilateralCount = 0;
  const bilateralCap = minutes <= 5 ? 1 : MAX_BILATERAL;
  const left = new Set(candidates);
  while (chosen.length < mainSlots && left.size) {
    let best = null;
    for (const c of left) {
      if (c.sides === 2 && bilateralCount >= bilateralCap) continue;
      const adj = c.score * Math.pow(0.8, stageCount[c.stage] || 0); // spread across standing / floor / twists …
      if (!best || adj > best.adj) best = { c, adj };
    }
    if (!best) break;
    left.delete(best.c);
    chosen.push(best.c);
    bilateralCount += best.c.sides === 2 ? 1 : 0;
    stageCount[best.c.stage] = (stageCount[best.c.stage] || 0) + 1;
  }
  // Could not fill (bilateral cap on a small pool): lift the cap rather than miss the count.
  while (chosen.length < mainSlots && left.size) {
    const best = [...left].sort((a, b) => b.score - a.score)[0];
    left.delete(best);
    chosen.push(best);
  }
  chosen.forEach((c) => used.add(idOf(c.pose)));

  // Order: standing -> balance -> core -> back -> hips -> twists -> folds -> floor -> inversions.
  const mainOrdered = chosen.sort(
    (a, b) => a.stage - b.stage || (has(a.pose, 'balance') ? 1 : 0) - (has(b.pose, 'balance') ? 1 : 0) ||
      DIFF_ORDER[a.pose.difficulty] - DIFF_ORDER[b.pose.difficulty] || b.score - a.score
  );

  /* ---------------- Assemble the sequence ---------------- */
  const seq = [];
  warmPoses.forEach((p, i) => seq.push({
    pose: p, phase: 'warmup', pos: i, of: warmPoses.length,
    ...(isBreathing(p) ? { cue: 'Settle in. Breathe slowly through the nose and let your shoulders soften.' } : {}),
  }));
  const restAt = Math.ceil(mainOrdered.length / 2); // after the middle of the main block
  mainOrdered.forEach((c, i) => {
    if (restPose && i === restAt) seq.push({ pose: restPose, phase: 'rest', pos: 0, of: 1, cue: 'Rest here. Let your breath settle before continuing.' });
    seq.push({ pose: c.pose, phase: 'main', pos: i, of: mainOrdered.length, score: c.score });
  });
  if (restPose && restAt >= mainOrdered.length) seq.push({ pose: restPose, phase: 'rest', pos: 0, of: 1, cue: 'Rest here. Let your breath settle before continuing.' });
  coolPoses.forEach((p, i) => seq.push({
    pose: p, phase: 'cooldown', pos: i, of: coolPoses.length,
    ...(isMeditation(p) ? { cue: 'Let your mind settle. Follow the breath without trying to change it.' } : {}),
  }));
  const finalItem = { pose: final, phase: 'cooldown', pos: coolPoses.length, of: coolPoses.length + 1, isFinal: true };
  seq.push(finalItem);

  /* ---------------- Durations: Savasana ~10%, the rest shared by weight, exact to the second ---------------- */
  const F = Math.min(relaxationLength(minutes), total - MIN_HOLD * (seq.length - 1)); // never starve the other poses
  finalItem.duration = F;
  const timed = seq.filter((s) => !s.isFinal);
  const items = timed.map((s) => {
    const sides = isBilateral(s.pose) && s.phase === 'main' ? 2 : 1;
    let w = typeFactor(s.pose) * difficultyFactor(s.pose, level) * PHASE_WEIGHT[s.phase];
    if (s.phase === 'main') w *= positionFactor(s.pos, s.of) * importanceFactor(percentileOf(s.pose));
    return { hold: clamp(w, 0.7, 1.6), min: MIN_HOLD, max: total, sides };
  });
  let d = fitDurations(items, total - F);
  if (!d) {
    // Only possible if the minimum holds alone exceed the time (tiny session, very long list): shrink Savasana first.
    plannerStats.safetyCorrections++;
    d = items.map((i) => i.min);
    const rest = total - d.reduce((a, v, k) => a + v * items[k].sides, 0);
    finalItem.duration = Math.max(MIN_HOLD, rest);
  }

  const exercises = [];
  const phaseIdx = {};
  const pushEx = (s, perSide, sides) => {
    const duration = perSide * sides;
    const i = (phaseIdx[s.phase] = (phaseIdx[s.phase] ?? -1) + 1);
    exercises.push({
      pose: s.pose._id ?? s.pose.id,
      duration,
      order: exercises.length,
      phase: s.phase,
      side: sides === 2 ? 'both' : '',
      round: 1,
      instructions: s.cue || s.isFinal
        ? (s.cue || 'Release all effort. Let the floor hold you and breathe naturally.')
        : cueFor(s.pose, { bilateral: sides === 2, level, perSide }),
      transition: transitionFor(s.phase, i),
    });
  };
  timed.forEach((s, i) => pushEx(s, d[i], items[i].sides));
  // Insert the final relaxation at the end (timed items were built in sequence order, final last).
  pushEx(finalItem, finalItem.duration, 1);

  /* ---------------- Final safety: land exactly on the target ---------------- */
  const sum = exercises.reduce((a, e) => a + e.duration, 0);
  if (sum !== total) {
    plannerStats.safetyCorrections++;
    const last = exercises[exercises.length - 1];
    last.duration = Math.max(MIN_HOLD, last.duration + (total - sum));
  }
  // Hard cap, belt and braces: this can only trigger if the rules above are broken by a future edit.
  if (exercises.length > MAX_POSES) exercises.length = MAX_POSES;
  exercises.forEach((e, i) => { e.order = i; });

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
    poseCount: exercises.length,
  };
}

/**
 * Last line of defence before a plan is saved. Returns a list of problems (empty = fine):
 * more than MAX_POSES poses, a repeated pose, or a total that isn't the requested time.
 * (Fewer than MIN_POSES is legitimate only when the library has too few eligible poses,
 * which the planner already handles, so it is not flagged here.)
 */
export function validatePlan(plan, minutes) {
  const ids = (plan.exercises || []).map((e) => String(e.pose));
  const problems = [];
  if (ids.length > MAX_POSES) problems.push(`${ids.length} poses (max ${MAX_POSES})`);
  if (new Set(ids).size !== ids.length) problems.push('a pose is repeated');
  const sum = (plan.exercises || []).reduce((a, e) => a + e.duration, 0);
  if (sum !== minutes * 60) problems.push(`duration ${sum}s instead of ${minutes * 60}s`);
  return problems;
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
  const head = `A ${ctx.minutes}-minute ${plan.level} session of ${plan.poseCount} poses at ${plan.intensity} intensity: ${phaseText}.`;
  const why = parts.length ? ` Chosen because ${parts.join(', ')}.` : '';
  const tail =
    ctx.stress >= 7
      ? ' We leaned on calming breathwork and gentle movement to ease your stress.'
      : ctx.energy >= 7
      ? ' We included more active poses to channel your energy.'
      : '';
  return `${head}${why}${tail}`;
}

