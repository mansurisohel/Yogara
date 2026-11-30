import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planSession, fitDurations, plannerStats, relaxationLength, phaseLayout, poseCountFor, validatePlan, MIN_POSES, MAX_POSES,
} from '../src/services/sessionPlanner.js';
import { POSES, mulberry32 } from './helpers/poses.js';

const byId = new Map(POSES.map((p) => [p._id, p]));
const slugOf = (e) => byId.get(e.pose).slug;
const DURATIONS = [5, 10, 15, 20, 30, 45, 60];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const INTENSITIES = ['gentle', 'moderate', 'intense'];
const ENVS = ['home', 'office', 'hotel', 'studio'];
const GOALS = ['general_wellness', 'flexibility', 'mobility', 'balance', 'relaxation', 'mindfulness', 'strength', 'consistency'];
const PHASE_ORDER = { warmup: 0, main: 1, rest: 1, cooldown: 2 };

function plan(over = {}, seed = 1) {
  return planSession({
    poses: POSES, minutes: 15, level: 'beginner', intensity: 'moderate', goal: 'general_wellness',
    environment: 'home', mood: 5, stress: 5, energy: 5, focus: 5, random: mulberry32(seed), ...over,
  });
}

/** Every combination the app can send: the generator must hold its rules for ALL of them. */
function forEveryCombination(fn) {
  let n = 0;
  for (const minutes of DURATIONS) for (const level of LEVELS) for (const intensity of INTENSITIES)
    for (const environment of ENVS) for (const goal of GOALS) fn(plan({ minutes, level, intensity, environment, goal }, n++), { minutes, level, intensity, environment, goal });
  return n;
}

test('library has the expected size (guards the fixtures)', () => assert.equal(POSES.length, 31));

/* ------------------------- The pose-count rules ------------------------- */

test('EVERY session has between 7 and 9 poses — never more than 9', () => {
  const n = forEveryCombination((r, c) => {
    const k = r.exercises.length;
    assert.ok(k >= MIN_POSES && k <= MAX_POSES, `${JSON.stringify(c)}: ${k} poses`);
    assert.equal(r.poseCount, k);
  });
  assert.ok(n > 1500);
});

test('the pose count comes from the duration: 7 (<=10 min), 8 (<=20), 9 (longer)', () => {
  for (const [m, want] of [[5, 7], [10, 7], [15, 8], [20, 8], [30, 9], [45, 9], [60, 9]]) {
    assert.equal(poseCountFor(m), want);
    assert.equal(plan({ minutes: m }).exercises.length, want, `${m} min`);
  }
  for (let m = 5; m <= 60; m++) assert.ok(poseCountFor(m) >= 7 && poseCountFor(m) <= 9);
});

test('no pose appears twice in one session (two-sided poses are ONE entry)', () => {
  forEveryCombination((r, c) => {
    const ids = r.exercises.map((e) => e.pose);
    assert.equal(new Set(ids).size, ids.length, `duplicate pose in ${JSON.stringify(c)}: ${r.exercises.map(slugOf)}`);
  });
});

test('phase layouts always add up to a count inside 7..9', () => {
  for (let count = 7; count <= 9; count++) for (const calm of [true, false]) {
    const l = phaseLayout(count, { calm });
    assert.equal(l.warmup + l.main + l.cooldown, count);
    assert.ok(l.warmup >= 2 && l.main >= 3 && l.cooldown >= 2, JSON.stringify(l));
  }
});

test('even an unusually generous pose pool (many extra poses) never pushes a session past 9', () => {
  const extra = Array.from({ length: 60 }, (_, i) => ({ ...POSES[i % POSES.length], _id: `x${i}`, slug: `x${i}`, name: `Extra ${i}` }));
  for (const minutes of DURATIONS) {
    const r = plan({ poses: [...POSES, ...extra], minutes, level: 'advanced', intensity: 'intense' }, minutes);
    assert.ok(r.exercises.length <= 9 && r.exercises.length >= 7, `${minutes}: ${r.exercises.length}`);
  }
});

test('a tiny library yields a SHORTER plan instead of repeating poses (and never throws)', () => {
  const tiny = POSES.filter((p) => ['mountain-pose', 'childs-pose', 'corpse-pose', 'seated-meditation', 'cobra-pose'].includes(p.slug));
  for (const minutes of DURATIONS) {
    const r = plan({ poses: tiny, minutes });
    assert.ok(r.exercises.length >= 1 && r.exercises.length <= tiny.length);
    assert.equal(new Set(r.exercises.map((e) => e.pose)).size, r.exercises.length);
    assert.equal(r.totalSeconds, minutes * 60);
  }
  assert.deepEqual(planSession({ poses: [], minutes: 10, level: 'beginner' }).exercises, []);
});

/* --------------------------- Duration is respected --------------------------- */

test('total duration equals the requested minutes EXACTLY for every combination', () => {
  forEveryCombination((r, c) => {
    assert.equal(r.totalSeconds, c.minutes * 60, `${JSON.stringify(c)}: got ${r.totalSeconds}`);
    assert.equal(r.exercises.reduce((a, e) => a + e.duration, 0), c.minutes * 60);
  });
});

test('the last-resort duration correction never fires (the fit lands exactly on its own)', () => {
  assert.equal(plannerStats.safetyCorrections, 0);
});

test('every pose gets at least 30 s per side, in 5 s steps; phases never go backwards', () => {
  forEveryCombination((r, c) => {
    let prev = 0;
    for (const e of r.exercises) {
      const perSide = e.side === 'both' ? e.duration / 2 : e.duration;
      assert.ok(perSide >= 30, `short hold ${perSide} (${JSON.stringify(c)})`);
      assert.equal(perSide % 5, 0, `${perSide} is not a multiple of 5`);
      assert.ok(PHASE_ORDER[e.phase] >= prev, `phase order broke at ${e.phase}`);
      prev = PHASE_ORDER[e.phase];
    }
  });
});

test('left and right always get identical time: two-sided durations split into whole 5 s halves', () => {
  forEveryCombination((r) => r.exercises.forEach((e) => { if (e.side === 'both') assert.equal((e.duration / 2) % 5, 0); }));
});

test('order indexes run 0..n-1 and only warm-up / main / rest / cooldown phases are used', () => {
  forEveryCombination((r) => r.exercises.forEach((e, i) => {
    assert.equal(e.order, i);
    assert.ok(e.phase in PHASE_ORDER);
    assert.ok(['', 'both'].includes(e.side));
    assert.ok(e.instructions.length > 0);
  }));
});

test('sessions open with a warm-up, have a main practice and end with a cooldown', () => {
  forEveryCombination((r, c) => {
    const phases = r.phases.map((p) => p.key);
    assert.ok(phases.includes('warmup') && phases.includes('main') && phases.includes('cooldown'), `${JSON.stringify(c)}: ${phases}`);
    assert.equal(r.exercises[0].phase, 'warmup');
    assert.equal(r.exercises.at(-1).phase, 'cooldown');
  });
});

test('holds stay balanced: the longest non-final hold is at most ~3.5x the shortest', () => {
  forEveryCombination((r, c) => {
    const d = r.exercises.slice(0, -1).map((e) => (e.side === 'both' ? e.duration / 2 : e.duration));
    assert.ok(Math.max(...d) / Math.min(...d) <= 3.6, `${JSON.stringify(c)}: ${Math.max(...d)} vs ${Math.min(...d)}`);
  });
});

test('closing relaxation is ~10% of the session (min 30 s, max 5 min) and never the bulk of it', () => {
  for (const minutes of DURATIONS) {
    const last = plan({ minutes }).exercises.at(-1).duration;
    assert.ok(last >= relaxationLength(minutes) && last <= minutes * 60 * 0.16 + 5, `${minutes}m: ${last}`);
  }
  assert.equal(relaxationLength(10), 60);
  assert.equal(relaxationLength(60), 300);
});

test('a longer session means longer holds, not more poses', () => {
  const avg = (r) => r.totalSeconds / r.exercises.length;
  assert.ok(avg(plan({ minutes: 60 })) > avg(plan({ minutes: 30 })) && avg(plan({ minutes: 30 })) > avg(plan({ minutes: 10 })));
  assert.ok(avg(plan({ minutes: 10 })) >= 60 * 0.75); // 10 min / 7 poses: comfortable holds
});

test('long holds are coached with a breath count so they never feel like standing still', () => {
  const r = plan({ minutes: 60 });
  assert.ok(r.exercises.some((e) => /slow breaths/.test(e.instructions) || /seconds on the right/.test(e.instructions)));
});

/* ------------------------------- Structure -------------------------------- */

test('beginner sessions only use beginner poses; advanced sessions can use harder ones', () => {
  for (const minutes of DURATIONS) for (let s = 0; s < 4; s++) {
    for (const e of plan({ minutes, level: 'beginner' }, s).exercises) assert.equal(byId.get(e.pose).difficulty, 'beginner');
  }
  const hard = [...Array(8).keys()].map((s) => plan({ minutes: 30, level: 'advanced', intensity: 'intense', goal: 'strength' }, s));
  assert.ok(hard.some((r) => r.exercises.some((e) => byId.get(e.pose).difficulty !== 'beginner')));
  for (const e of plan({ minutes: 30, level: 'intermediate' }).exercises) assert.notEqual(byId.get(e.pose).difficulty, 'advanced');
});

test('two-sided poses are a single entry marked "both", with a cue that explains the switch', () => {
  const r = [...Array(10).keys()].map((s) => plan({ minutes: 30, level: 'intermediate', goal: 'strength' }, s)).find((x) => x.exercises.some((e) => e.side === 'both'));
  assert.ok(r, 'expected at least one two-sided pose across seeds');
  const e = r.exercises.find((x) => x.side === 'both');
  assert.match(e.instructions, /on the right, then switch and repeat on the left/);
  assert.ok(r.exercises.filter((x) => x.side === 'both').length <= 2);
});

test('sessions finish with a relaxation pose (Savasana) when lying down is possible', () => {
  for (const minutes of DURATIONS) assert.equal(slugOf(plan({ minutes, environment: 'home' }).exercises.at(-1)), 'corpse-pose');
});

test('office sessions avoid lying-down and floor-inversion poses', () => {
  for (const minutes of DURATIONS) for (const e of plan({ minutes, environment: 'office', level: 'advanced' }).exercises) {
    const p = byId.get(e.pose);
    assert.ok(!p.categories.some((c) => ['supine', 'prone', 'inversion', 'arm_balance'].includes(c)), `${p.name} in office session`);
  }
});

test('20+ minute sessions get one Child\'s-pose rest in the middle of the main block; short ones do not', () => {
  for (const minutes of [20, 30, 45, 60]) {
    const r = plan({ minutes });
    const rest = r.exercises.filter((e) => e.phase === 'rest');
    assert.equal(rest.length, 1, `${minutes}m`);
    assert.equal(slugOf(rest[0]), 'childs-pose');
    const i = rest[0].order;
    assert.equal(r.exercises[i - 1].phase, 'main');
    assert.equal(r.exercises[i + 1].phase, 'main');
  }
  for (const minutes of [5, 10, 15]) assert.ok(!plan({ minutes }).phases.some((p) => p.key === 'rest'));
});

test('stress/relaxation sessions emphasise calming poses more than strength sessions', () => {
  const calming = (r) => r.exercises.filter((e) => byId.get(e.pose).categories.some((c) => ['restorative', 'breathing', 'meditation'].includes(c))).reduce((a, e) => a + e.duration, 0);
  let calm = 0, strong = 0;
  for (let i = 0; i < 10; i++) {
    calm += calming(plan({ minutes: 20, goal: 'relaxation', stress: 9, energy: 3 }, i));
    strong += calming(plan({ minutes: 20, goal: 'strength', stress: 2, energy: 9, intensity: 'intense' }, i));
  }
  assert.ok(calm > strong * 1.3, `calm ${calm} vs strong ${strong}`);
});

test('a session is a balanced practice: more than one kind of pose in the main block', () => {
  for (const minutes of [10, 20, 30, 60]) for (let s = 0; s < 6; s++) {
    const main = plan({ minutes, level: 'intermediate' }, s).exercises.filter((e) => e.phase === 'main').map((e) => byId.get(e.pose));
    const families = new Set(main.map((p) => p.categories[0]));
    assert.ok(families.size >= 2, `${minutes}m seed ${s}: ${[...families]}`);
  }
});

test('different seeds give different sessions (it is not a fixed routine)', () => {
  const signature = (r) => r.exercises.map(slugOf).join('>');
  const set = new Set([...Array(12).keys()].map((s) => signature(plan({ minutes: 30, level: 'intermediate' }, s))));
  assert.ok(set.size > 3, `only ${set.size} distinct sessions`);
});

test('recently practised poses are used less often', () => {
  const recent = POSES.filter((p) => p.difficulty === 'beginner').slice(0, 6).map((p) => p._id);
  let withRecent = 0, without = 0;
  for (let s = 0; s < 30; s++) {
    withRecent += plan({ minutes: 20, recentPoseIds: recent }, s).exercises.filter((e) => recent.includes(e.pose)).length;
    without += plan({ minutes: 20 }, s).exercises.filter((e) => recent.includes(e.pose)).length;
  }
  assert.ok(withRecent < without, `${withRecent} vs ${without}`);
});

test('fitDurations lands exactly, or reports impossibility', () => {
  const items = [{ hold: 30, min: 15, max: 60 }, { hold: 45, min: 15, max: 60 }, { hold: 20, min: 15, max: 60 }];
  for (let b = 45; b <= 180; b += 5) assert.equal(fitDurations(items, b).reduce((a, x) => a + x, 0), b);
  assert.equal(fitDurations(items, 40), null);
  assert.equal(fitDurations(items, 200), null);
  const both = [{ hold: 40, min: 30, max: 200, sides: 2 }, { hold: 40, min: 30, max: 200 }];
  for (let b = 90; b <= 400; b += 10) {
    const d = fitDurations(both, b);
    assert.equal(d[0] * 2 + d[1], b);
  }
});

test('validatePlan flags a 10-pose plan, a repeated pose, and a wrong total — and passes real plans', () => {
  const good = plan({ minutes: 20 });
  assert.deepEqual(validatePlan(good, 20), []);
  const ten = { exercises: Array.from({ length: 10 }, (_, i) => ({ pose: `p${i}`, duration: 60 })) };
  assert.match(validatePlan(ten, 10).join(), /10 poses \(max 9\)/);
  const dup = { exercises: [{ pose: 'a', duration: 300 }, { pose: 'a', duration: 300 }] };
  assert.match(validatePlan(dup, 10).join(), /repeated/);
  assert.match(validatePlan(good, 25).join(), /duration/);
  forEveryCombination((r, c) => assert.deepEqual(validatePlan(r, c.minutes), []));
});
