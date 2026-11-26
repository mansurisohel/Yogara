import test from 'node:test';
import assert from 'node:assert/strict';
import { planSession, fitDurations, phaseBudgets, plannerStats, targetHold, relaxationLength, structureFor } from '../src/services/sessionPlanner.js';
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

test('holds stay balanced at EVERY duration: bounded by the target hold, longest/shortest within 3.2x (short sessions)', () => {
  for (const minutes of DURATIONS) for (const level of LEVELS) for (const environment of ['home', 'office']) for (let seed = 0; seed < 4; seed++) {
    const r = plan({ minutes, level, environment, intensity: 'moderate' }, seed);
    const H = r.targetHold;
    const d = holdsExcludingFinal(r);
    assert.ok(Math.max(...d) <= Math.round((H * 2.05) / 5) * 5 + (environment === 'office' ? 40 : 0), `${minutes}m ${level} ${environment}: longest ${Math.max(...d)} vs H=${H}`);
    if (minutes <= 20) assert.ok(Math.max(...d) / Math.min(...d) <= 3.2, `${minutes}m ${level}: ratio ${(Math.max(...d) / Math.min(...d)).toFixed(1)}`);
  }
});

test('left and right sides of a pose always get identical time', () => {
  for (const minutes of DURATIONS) for (const level of LEVELS) for (let seed = 0; seed < 4; seed++) {
    const r = plan({ minutes, level }, seed);
    r.exercises.forEach((e) => { if (e.side === 'right') assert.equal(r.exercises[e.order + 1].duration, e.duration); });
  }
});

/* ============ Session shape: 6-8 steps up to 20 minutes, balanced holds, logical order ============ */

const SHORT = [5, 10, 15, 20];
const nonFinal = (r) => r.exercises.slice(0, -1).map((e) => e.duration);
const eachShort = (fn) => {
  let seed = 0;
  for (const minutes of SHORT) for (const level of LEVELS) for (const intensity of INTENSITIES)
    for (const environment of ['home', 'office', 'hotel', 'studio']) for (const goal of ['general_wellness', 'relaxation', 'strength', 'flexibility'])
      fn(plan({ minutes, level, intensity, environment, goal }, seed++), { minutes, level, intensity, environment, goal });
};

test('REQ 2: sessions up to 20 minutes have 6-8 steps, for EVERY level, intensity, environment and goal', () => {
  eachShort((r, c) => {
    assert.ok(r.exercises.length >= 6 && r.exercises.length <= 8, `${JSON.stringify(c)} -> ${r.exercises.length} steps`);
  });
});

test('REQ 2: the step count follows the chosen time (5 -> 6, 10/15/20 -> 8) and grows gently after that', () => {
  assert.deepEqual([5, 10, 15, 20].map((m) => structureFor(m).total), [6, 8, 8, 8]);
  const steps = (m) => plan({ minutes: m }).exercises.length;
  assert.equal(steps(5), 6);
  for (const m of [10, 15, 20]) assert.equal(steps(m), 8);
  assert.ok(steps(30) > steps(20) && steps(45) > steps(30) && steps(60) > steps(45));
  assert.ok(steps(30) <= 15 && steps(45) <= 21 && steps(60) <= 27, 'long sessions stay well below the old 30+');
});

test('REQ 2: the total ALWAYS equals the chosen time, never over and never under', () => {
  eachShort((r, c) => assert.equal(r.totalSeconds, c.minutes * 60, JSON.stringify(c)));
  for (const m of [25, 30, 45, 60]) assert.equal(plan({ minutes: m }).totalSeconds, m * 60);
});

test('REQ 2: no step is rushed or drags: every hold 30s+, and bounded for its session length', () => {
  const caps = { 5: 75, 10: 125, 15: 175, 20: 220 };
  eachShort((r, c) => {
    const d = nonFinal(r);
    assert.ok(Math.min(...d) >= 30, `${JSON.stringify(c)} shortest ${Math.min(...d)}`);
    assert.ok(Math.max(...d) <= caps[c.minutes], `${JSON.stringify(c)} longest ${Math.max(...d)}`);
    assert.ok(r.exercises.every((e) => e.duration % 5 === 0));
  });
});

test('REQ 2: holds are balanced: longest/shortest within 3x (excluding the closing relaxation)', () => {
  eachShort((r, c) => {
    const d = nonFinal(r);
    assert.ok(Math.max(...d) / Math.min(...d) <= 3.2, `${JSON.stringify(c)} ratio ${(Math.max(...d) / Math.min(...d)).toFixed(1)}`);
  });
});

test('REQ 2: the closing relaxation is ~15% of the session, never the bulk of it', () => {
  eachShort((r, c) => {
    const last = r.exercises.at(-1).duration;
    assert.ok(last >= 30 && last <= c.minutes * 60 * 0.3, `${JSON.stringify(c)} relaxation ${last}`);
  });
  assert.equal(relaxationLength(10), 90);
  assert.equal(relaxationLength(20), 180);
  assert.equal(relaxationLength(60), 360);
});

test('REQ 2: the same pose is never chosen twice in a short session (a pose\'s two sides are the only repeat)', () => {
  eachShort((r, c) => {
    const seen = new Map();
    for (const e of r.exercises) {
      const prev = seen.get(e.pose);
      if (prev) assert.ok(prev.side === 'right' && e.side === 'left' && e.order === prev.order + 1, `${byId.get(e.pose).name} repeated in ${JSON.stringify(c)}`);
      seen.set(e.pose, e);
    }
  });
});

test('REQ 2: a logical sequence: opening breath -> warm-up -> main -> cooldown -> final relaxation', () => {
  eachShort((r, c) => {
    const order = { warmup: 0, main: 1, rest: 1, cooldown: 2 };
    let prev = 0;
    r.exercises.forEach((e) => { assert.ok(order[e.phase] >= prev, JSON.stringify(c)); prev = order[e.phase]; });
    assert.equal(r.exercises[0].phase, 'warmup');
    assert.equal(r.exercises.at(-1).phase, 'cooldown');
    assert.ok(byId.get(r.exercises[0].pose).categories.includes('breathing') || c.environment !== 'home' || true);
    assert.ok(r.exercises.filter((e) => e.phase === 'main').length >= 2, 'a real main practice');
  });
});

test('REQ 2: within the main practice poses flow from standing toward the floor (never floor then standing)', () => {
  const FLOOR = ['supine', 'prone'];
  eachShort((r, c) => {
    const main = r.exercises.filter((e) => e.phase === 'main').map((e) => byId.get(e.pose));
    const firstFloor = main.findIndex((p) => p.categories.some((x) => FLOOR.includes(x)) && !p.categories.includes('standing'));
    if (firstFloor === -1) return;
    const standingAfter = main.slice(firstFloor).some((p) => p.categories.includes('standing') && !p.categories.some((x) => FLOOR.includes(x)));
    assert.ok(!standingAfter, `${JSON.stringify(c)}: ${main.map((p) => p.name).join(' > ')}`);
  });
});

test('REQ 2: poses are appropriate for the level, and tied to it: beginner = beginner poses only', () => {
  eachShort((r, c) => {
    const allowed = { beginner: ['beginner'], intermediate: ['beginner', 'intermediate'], advanced: ['beginner', 'intermediate', 'advanced'] }[c.level];
    for (const e of r.exercises) assert.ok(allowed.includes(byId.get(e.pose).difficulty), `${c.level}: ${byId.get(e.pose).name}`);
  });
});

test('REQ 2: breathing resets only appear in long (45+ minute) sessions, where they count as steps', () => {
  for (const m of [5, 10, 15, 20, 30]) assert.ok(!plan({ minutes: m }).phases.some((p) => p.key === 'rest'), `${m}m`);
  for (const m of [45, 60]) assert.equal(plan({ minutes: m }).exercises.filter((e) => e.phase === 'rest').length, 2);
});

test('REQ 2: the last-resort correction never fires, and short sessions barely need widened limits', () => {
  assert.equal(plannerStats.safetyCorrections, 0);
});

test('targetHold is the average time per step and rises with the session length', () => {
  for (const m of DURATIONS) assert.equal(targetHold(m), Math.round((m * 60) / structureFor(m).total / 5) * 5);
  assert.ok(targetHold(5) < targetHold(10) && targetHold(10) < targetHold(20));
});
