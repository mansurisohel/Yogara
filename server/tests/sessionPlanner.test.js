import test from 'node:test';
import assert from 'node:assert/strict';
import { planSession, fitDurations, phaseBudgets, plannerStats, targetHold, relaxationLength } from '../src/services/sessionPlanner.js';
import { POSES, mulberry32 } from './helpers/poses.js';

const byId = new Map(POSES.map((p) => [p._id, p]));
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

test('library has the expected size (guards the fixtures)', () => assert.equal(POSES.length, 31));

test('total duration equals the requested minutes EXACTLY for every combination', () => {
  let n = 0;
  for (const minutes of DURATIONS) for (const level of LEVELS) for (const intensity of INTENSITIES)
    for (const environment of ENVS) for (const goal of GOALS) {
      const r = plan({ minutes, level, intensity, environment, goal }, n++);
      assert.equal(r.totalSeconds, minutes * 60, `${minutes}m ${level} ${intensity} ${environment} ${goal}: got ${r.totalSeconds}`);
      assert.equal(r.exercises.reduce((a, e) => a + e.duration, 0), minutes * 60);
    }
  assert.ok(n > 1500);
});

test('every hold is >= 30s, a multiple of 5s, and phases never go backwards', () => {
  for (const minutes of DURATIONS) for (const level of LEVELS) for (const environment of ENVS) {
    const r = plan({ minutes, level, environment, intensity: 'intense' });
    let prev = 0;
    for (const e of r.exercises) {
      assert.ok(e.duration >= 30, `short hold ${e.duration} (${minutes}m ${level} ${environment})`);
      assert.equal(e.duration % 5, 0, `non-5s hold ${e.duration}`);
      assert.ok(PHASE_ORDER[e.phase] >= prev, `phase order broke at ${e.phase}`);
      prev = PHASE_ORDER[e.phase];
    }
  }
});

test('sessions have a warm-up, main practice and cooldown (>=10 min), with order indexes 0..n-1', () => {
  for (const minutes of [10, 15, 20, 30, 45, 60]) for (const level of LEVELS) {
    const r = plan({ minutes, level });
    const phases = r.phases.map((p) => p.key);
    assert.ok(phases.includes('warmup') && phases.includes('main') && phases.includes('cooldown'), `${minutes} ${level}: ${phases}`);
    r.exercises.forEach((e, i) => assert.equal(e.order, i));
  }
});

test('sessions of 15+ minutes include a breathing/rest reset; short ones do not', () => {
  assert.ok(plan({ minutes: 20 }).phases.some((p) => p.key === 'rest'));
  assert.ok(plan({ minutes: 60 }).exercises.filter((e) => e.phase === 'rest').length === 2);
  assert.ok(!plan({ minutes: 10 }).phases.some((p) => p.key === 'rest'));
});

test('a 10-minute session fits in 10 minutes (the brief\'s example)', () => {
  const r = plan({ minutes: 10 });
  assert.equal(r.totalSeconds, 600);
  assert.ok(r.exercises.length >= 8 && r.exercises.length <= 16, `unreasonable pose count ${r.exercises.length}`);
});

test('beginner sessions only use beginner poses; advanced sessions can use harder ones', () => {
  for (const minutes of DURATIONS) {
    const r = plan({ minutes, level: 'beginner' });
    for (const e of r.exercises) assert.equal(byId.get(e.pose).difficulty, 'beginner');
  }
  const hard = plan({ minutes: 30, level: 'advanced', intensity: 'intense', goal: 'strength' });
  assert.ok(hard.exercises.some((e) => byId.get(e.pose).difficulty !== 'beginner'));
  const inter = plan({ minutes: 30, level: 'intermediate' });
  assert.ok(inter.exercises.every((e) => byId.get(e.pose).difficulty !== 'advanced'));
});

test('higher levels hold poses longer than beginners', () => {
  const avg = (r) => { const m = r.exercises.filter((e) => e.phase === 'main'); return m.reduce((a, e) => a + e.duration, 0) / m.length; };
  const total = (lvl) => { let s = 0; for (let i = 0; i < 12; i++) s += avg(plan({ minutes: 20, level: lvl }, i)); return s / 12; };
  assert.ok(total('advanced') > total('beginner'));
});

test('bilateral poses appear as a right then a left step, with mirrored cues', () => {
  const r = plan({ minutes: 30, level: 'intermediate', goal: 'strength' });
  const rights = r.exercises.filter((e) => e.side === 'right');
  assert.ok(rights.length > 0);
  for (const right of rights) {
    const next = r.exercises[right.order + 1];
    assert.equal(next.side, 'left');
    assert.equal(next.pose, right.pose);
  }
  const w1r = r.exercises.find((e) => e.side === 'right' && byId.get(e.pose).slug === 'warrior-i');
  const w1l = r.exercises.find((e) => e.side === 'left' && byId.get(e.pose).slug === 'warrior-i');
  if (w1r && w1l) { assert.match(w1r.instructions, /right foot/i); assert.match(w1l.instructions, /left foot/i); }
});

test('sessions finish with a relaxation pose (Savasana) when lying down is possible', () => {
  for (const minutes of DURATIONS) {
    const r = plan({ minutes, environment: 'home' });
    assert.equal(byId.get(r.exercises.at(-1).pose).slug, 'corpse-pose');
  }
});

test('office sessions avoid lying-down and floor-inversion poses', () => {
  for (const minutes of DURATIONS) {
    const r = plan({ minutes, environment: 'office', level: 'advanced' });
    for (const e of r.exercises) {
      const p = byId.get(e.pose);
      assert.ok(!p.categories.some((c) => ['supine', 'prone', 'inversion', 'arm_balance'].includes(c)), `${p.name} in office session`);
    }
  }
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

test('long sessions repeat poses in rounds instead of coming up short', () => {
  const r = plan({ minutes: 60, level: 'beginner' });
  assert.equal(r.totalSeconds, 3600);
  assert.ok(Math.max(...r.exercises.map((e) => e.round)) >= 2);
  for (const e of r.exercises.filter((x) => x.phase === 'main')) assert.ok(e.duration <= Math.round((r.targetHold * 1.65) / 5) * 5, `beginner main hold ${e.duration}`);
});

test('an empty library yields an empty plan instead of throwing', () => {
  const r = planSession({ poses: [], minutes: 10, level: 'beginner' });
  assert.deepEqual(r.exercises, []);
});

test('fitDurations lands exactly, or reports impossibility', () => {
  const items = [{ hold: 30, min: 15, max: 60 }, { hold: 45, min: 15, max: 60 }, { hold: 20, min: 15, max: 60 }];
  for (let b = 45; b <= 180; b += 5) {
    const d = fitDurations(items, b);
    assert.equal(d.reduce((a, x) => a + x, 0), b);
  }
  assert.equal(fitDurations(items, 40), null);
  assert.equal(fitDurations(items, 200), null);
});

test('phase budgets always sum to the total', () => {
  for (const m of DURATIONS) for (const intensity of INTENSITIES) for (const calm of [true, false]) {
    const b = phaseBudgets(m, { intensity, calm });
    assert.equal(b.warmup + b.main + b.cooldown, m * 60);
    assert.ok(b.main > 0);
  }
});

test('the last-resort duration correction never fires (phase budgets are met on their own)', () => {
  assert.equal(plannerStats.safetyCorrections, 0);
  assert.equal(plannerStats.widenedCaps, 0, JSON.stringify(plannerStats.widenedBy));
});

test('no pose is repeated across phases within the first round (warm-up/main/cooldown stay distinct)', () => {
  for (const minutes of [10, 15, 20, 30]) for (const level of LEVELS) for (let seed = 0; seed < 6; seed++) {
    const r = plan({ minutes, level, intensity: 'moderate' }, seed);
    const seen = new Map();
    for (const e of r.exercises) {
      if (e.phase === 'rest' || e.round > 1) continue;
      const prev = seen.get(e.pose);
      if (prev && prev !== e.phase) assert.fail(`${byId.get(e.pose).name} in both ${prev} and ${e.phase} (${minutes}m ${level})`);
      seen.set(e.pose, e.phase);
    }
  }
});

/* ---------------- Balance: the complaint behind the redesign ---------------- */

const holdsExcludingFinal = (r) => r.exercises.slice(0, -1).map((e) => e.duration);

test('10 minutes: no pose is rushed (<30s) and none drags on (>~1.5 min); the closing relaxation is ~1 min', () => {
  for (const level of LEVELS) for (const intensity of INTENSITIES) for (let seed = 0; seed < 10; seed++) {
    const r = plan({ minutes: 10, level, intensity }, seed);
    const d = holdsExcludingFinal(r);
    assert.ok(Math.min(...d) >= 30, `${level}/${intensity}: shortest ${Math.min(...d)}`);
    assert.ok(Math.max(...d) <= 100, `${level}/${intensity}: longest ${Math.max(...d)}`);
    assert.ok(r.exercises.at(-1).duration <= 90, `relaxation ${r.exercises.at(-1).duration}`);
  }
});

test('holds stay balanced at EVERY duration: bounded by the target hold, longest/shortest within 3.2x (short sessions)', () => {
  for (const minutes of DURATIONS) for (const level of LEVELS) for (const environment of ['home', 'office']) for (let seed = 0; seed < 4; seed++) {
    const r = plan({ minutes, level, environment, intensity: 'moderate' }, seed);
    const H = r.targetHold;
    const d = holdsExcludingFinal(r);
    assert.ok(Math.max(...d) <= Math.round((H * 2.05) / 5) * 5 + (environment === 'office' ? 40 : 0), `${minutes}m ${level} ${environment}: longest ${Math.max(...d)} vs H=${H}`);
    if (minutes <= 20) assert.ok(Math.max(...d) / Math.min(...d) <= 3.2, `${minutes}m ${level}: ratio ${(Math.max(...d) / Math.min(...d)).toFixed(1)}`);
  }
});

test('closing relaxation is ~10% of the session (min 30s, max 5 min) and never the bulk of it', () => {
  for (const minutes of DURATIONS) {
    const r = plan({ minutes });
    const last = r.exercises.at(-1).duration;
    assert.ok(last >= relaxationLength(minutes) && last <= minutes * 60 * 0.16 + 5, `${minutes}m: ${last}`);
  }
  assert.equal(relaxationLength(10), 60);
  assert.equal(relaxationLength(60), 300);
});

test('left and right sides of a pose always get identical time', () => {
  for (const minutes of DURATIONS) for (const level of LEVELS) for (let seed = 0; seed < 4; seed++) {
    const r = plan({ minutes, level }, seed);
    r.exercises.forEach((e) => { if (e.side === 'right') assert.equal(r.exercises[e.order + 1].duration, e.duration); });
  }
});

test('target hold rises with level, intensity and session length, but stays in a sane range', () => {
  assert.ok(targetHold(10, 'advanced', 'moderate') > targetHold(10, 'beginner', 'moderate'));
  assert.ok(targetHold(10, 'beginner', 'intense') > targetHold(10, 'beginner', 'gentle'));
  assert.ok(targetHold(60, 'beginner', 'moderate') > targetHold(10, 'beginner', 'moderate'));
  for (const m of DURATIONS) for (const l of LEVELS) for (const i of INTENSITIES) {
    const h = targetHold(m, l, i);
    assert.ok(h >= 30 && h <= 90 && h % 5 === 0);
  }
});

test('step count scales with the time (no cramming 20 poses into 10 minutes)', () => {
  const steps = (m) => plan({ minutes: m }).exercises.length;
  assert.ok(steps(5) < steps(10) && steps(10) < steps(20) && steps(20) < steps(45));
  assert.ok(steps(10) <= 16 && steps(5) <= 10);
});
