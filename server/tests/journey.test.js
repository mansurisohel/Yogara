import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStages, journeyPercent, levelInfo, computeMilestones, FINAL_STAGE_SESSIONS, MILESTONES } from '../src/services/journey.rules.js';
import { LOCATIONS } from './helpers/poses.js';

const status = (xp, sessions) => computeStages(LOCATIONS, { xp, sessions }).map((s) => s.status);

test('seed has the 5 stages we expect', () => assert.equal(LOCATIONS.length, 5));

test('a brand-new user is at stage 1; everything else is locked', () => {
  assert.deepEqual(status(0, 0), ['current', 'locked', 'locked', 'locked', 'locked']);
});

test('stages unlock automatically when BOTH xp and sessions are met', () => {
  assert.deepEqual(status(200, 4), ['current', 'locked', 'locked', 'locked', 'locked'], 'xp met, sessions not');
  assert.deepEqual(status(150, 5), ['current', 'locked', 'locked', 'locked', 'locked'], 'sessions met, xp not');
  assert.deepEqual(status(200, 5), ['completed', 'current', 'locked', 'locked', 'locked']);
  assert.deepEqual(status(1000, 30), ['completed', 'completed', 'completed', 'current', 'locked']);
});

test('exactly one stage is current; earlier ones are completed, later ones locked', () => {
  for (const [xp, s] of [[0, 0], [250, 6], [600, 16], [1200, 31], [2500, 60], [9999, 500]]) {
    const st = status(xp, s);
    assert.equal(st.filter((x) => x === 'current').length <= 1, true);
    const cur = st.indexOf('current');
    st.forEach((x, i) => { if (cur >= 0) assert.equal(x, i < cur ? 'completed' : i === cur ? 'current' : 'locked'); });
  }
});

test('progress toward the next stage is limited by the SLOWER of xp and sessions', () => {
  const [first] = computeStages(LOCATIONS, { xp: 100, sessions: 1 }); // xp 50%, sessions 20%
  assert.equal(first.status, 'current');
  assert.equal(first.progress, 20);
  assert.deepEqual(first.remaining, { xp: 100, sessions: 4 });
  const stages = computeStages(LOCATIONS, { xp: 350, sessions: 10 }); // stage 2: xp (350-200)/300=50%, sessions (10-5)/10=50%
  assert.equal(stages[1].progress, 50);
});

test('locked stages report exactly what is still needed', () => {
  const st = computeStages(LOCATIONS, { xp: 120, sessions: 3 });
  assert.deepEqual(st[1].remaining, { xp: 80, sessions: 2 });
  assert.deepEqual(st[1].requirements, { xp: 200, sessions: 5 });
});

test('the final stage completes after FINAL_STAGE_SESSIONS more sessions', () => {
  const last = LOCATIONS.at(-1).unlockCriteria.sessionsRequired;
  const mid = computeStages(LOCATIONS, { xp: 5000, sessions: last + 10 }).at(-1);
  assert.equal(mid.status, 'current');
  assert.equal(mid.progress, Math.round((10 / FINAL_STAGE_SESSIONS) * 100));
  assert.equal(computeStages(LOCATIONS, { xp: 5000, sessions: last + FINAL_STAGE_SESSIONS }).at(-1).status, 'completed');
});

test('journey percent: 0 at start, 100 when everything is done, monotonic in between', () => {
  const pct = (xp, s) => journeyPercent(computeStages(LOCATIONS, { xp, sessions: s }));
  assert.equal(pct(0, 0), 0);
  assert.equal(pct(99999, 999), 100);
  let prev = -1;
  for (let s = 0; s <= 120; s += 3) { const p = pct(s * 45, s); assert.ok(p >= prev, `drop at ${s}`); prev = p; }
  assert.equal(journeyPercent([]), 0);
});

test('level info matches the ladder and reports progress', () => {
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(100).level, 2);
  assert.equal(levelInfo(299).level, 2);
  assert.equal(levelInfo(300).name, 'Sapling');
  const l = levelInfo(200); // level 2 (100) -> 3 (300): halfway
  assert.equal(l.percent, 50);
  assert.equal(l.toNext, 100);
  assert.equal(levelInfo(999999).nextLevel, null);
  assert.equal(levelInfo(999999).percent, 100);
});

test('milestones become achieved at their targets and cap their progress', () => {
  const m = computeMilestones({ sessions: 12, longestStreak: 4, minutes: 70 });
  const get = (id) => m.find((x) => x.id === id);
  assert.ok(get('sessions-10').achieved && !get('sessions-25').achieved);
  assert.equal(get('sessions-10').current, 10);
  assert.equal(get('sessions-25').current, 12);
  assert.ok(get('streak-3').achieved && !get('streak-7').achieved);
  assert.ok(get('minutes-60').achieved && !get('minutes-300').achieved);
  assert.equal(m.length, MILESTONES.length);
  assert.equal(computeMilestones({}).filter((x) => x.achieved).length, 0);
});

import { journeyStatsFrom } from '../src/services/journey.rules.js';

test('journeyStatsFrom subtracts the restart baseline and never goes negative', () => {
  assert.deepEqual(journeyStatsFrom({ xp: 1500, sessions: 40 }), { xp: 1500, sessions: 40 });
  assert.deepEqual(journeyStatsFrom({ xp: 1500, sessions: 40 }, { xp: 1500, sessions: 40 }), { xp: 0, sessions: 0 });
  assert.deepEqual(journeyStatsFrom({ xp: 1650, sessions: 43 }, { xp: 1500, sessions: 40 }), { xp: 150, sessions: 3 });
  assert.deepEqual(journeyStatsFrom({ xp: 0, sessions: 0 }, { xp: 1500, sessions: 40 }), { xp: 0, sessions: 0 }, 'after "start fresh" the stale baseline cannot go negative');
  assert.deepEqual(journeyStatsFrom({ xp: 10, sessions: 1 }, null), { xp: 10, sessions: 1 });
});

test('REQ 3: a user who had reached Kerala restarts at Rishikesh, with every later stage locked', () => {
  const lifetime = { xp: 1500, sessions: 40 };
  const before = computeStages(LOCATIONS, journeyStatsFrom(lifetime));
  assert.equal(before.filter((s) => s.status === 'completed').length >= 3, true, 'precondition: far along');
  const after = computeStages(LOCATIONS, journeyStatsFrom(lifetime, lifetime));
  assert.deepEqual(after.map((s) => s.status), ['current', 'locked', 'locked', 'locked', 'locked']);
  assert.equal(after[0].name, 'Rishikesh');
  assert.equal(journeyPercent(after), 0);
});

test('REQ 3: after a restart, destinations unlock strictly in order, one at a time, never early', () => {
  const base = { xp: 1500, sessions: 40 };
  const state = (xp, sessions) => computeStages(LOCATIONS, journeyStatsFrom({ xp: base.xp + xp, sessions: base.sessions + sessions }, base)).map((s) => s.status);
  const sorted = [...LOCATIONS].sort((a, b) => a.order - b.order);
  let lastUnlocked = 1;
  for (let sessions = 0; sessions <= 120; sessions++) {
    const st = state(sessions * 50, sessions);
    const unlocked = st.filter((s) => s !== 'locked').length;
    assert.ok(unlocked >= lastUnlocked, 'never goes backwards');
    assert.ok(unlocked - lastUnlocked <= 1, `at most one new destination at a time (session ${sessions})`);
    // sequential: no locked stage sits before an unlocked one
    assert.ok(st.every((s, i) => i === 0 || st[i - 1] !== 'locked' || s === 'locked'), `no skipping at ${sessions}`);
    lastUnlocked = unlocked;
  }
  assert.equal(state(0, 0)[1], 'locked');
  // Stage 2 needs BOTH requirements: enough XP alone does not unlock it.
  const need = sorted[1].unlockCriteria;
  assert.equal(state(need.xpRequired + 5000, 0)[1], 'locked');
  assert.equal(state(0, need.sessionsRequired + 50)[1], 'locked');
  assert.notEqual(state(need.xpRequired, need.sessionsRequired)[1], 'locked');
});

test('the shipped destinations are in the right order, starting with Rishikesh, with the original descriptions', () => {
  const sorted = [...LOCATIONS].sort((a, b) => a.order - b.order);
  assert.equal(sorted[0].name, 'Rishikesh');
  assert.deepEqual(sorted.map((l) => l.order), [1, 2, 3, 4, 5]);
  for (const l of sorted) assert.ok(l.description && l.description.length > 20 && l.region, l.name);
  assert.deepEqual(sorted[0].unlockCriteria, { xpRequired: 0, sessionsRequired: 0 });
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i].unlockCriteria.xpRequired > sorted[i - 1].unlockCriteria.xpRequired);
    assert.ok(sorted[i].unlockCriteria.sessionsRequired > sorted[i - 1].unlockCriteria.sessionsRequired);
  }
});
