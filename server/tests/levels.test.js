import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVEL_TIERS, earnedLevel, resolveUnlockedLevel, evaluateTiers, clampLevelKey, lockedMessage, tierNumber, tierKey,
} from '../src/services/levelRules.js';

const S = (sessions, xp) => ({ sessions, xp });
const resolve = (stored, exp, stats) => resolveUnlockedLevel({ stored, legacyExperience: exp, stats });

test('tier table is sane: 3 ordered levels, Level 1 is free, requirements only go up', () => {
  assert.deepEqual(LEVEL_TIERS.map((t) => t.key), ['beginner', 'intermediate', 'advanced']);
  assert.deepEqual(LEVEL_TIERS[0].requirements, { sessions: 0, xp: 0 });
  for (let i = 1; i < LEVEL_TIERS.length; i++) {
    assert.ok(LEVEL_TIERS[i].requirements.sessions > LEVEL_TIERS[i - 1].requirements.sessions);
    assert.ok(LEVEL_TIERS[i].requirements.xp > LEVEL_TIERS[i - 1].requirements.xp);
  }
  assert.equal(tierNumber('advanced'), 3);
  assert.equal(tierNumber('nonsense'), 1);
  assert.equal(tierNumber(''), 1);
  assert.equal(tierKey(2), 'intermediate');
});

test('REQ 1: a new user starts at Level 1, with nothing unlocked above it', () => {
  assert.equal(resolve(1, '', S(0, 0)), 1);
  const tiers = evaluateTiers(S(0, 0), 1);
  assert.deepEqual(tiers.map((t) => t.unlocked), [true, false, false]);
  assert.deepEqual(tiers.map((t) => t.current), [true, false, false]);
});

test('REQ 1/2: a NEW account cannot self-promote by claiming a higher experience', () => {
  // Sign-up stores 1; the assessment's self-reported "advanced" never changes what is unlocked.
  assert.equal(resolve(1, 'advanced', S(0, 0)), 1);
  assert.equal(resolve(1, 'intermediate', S(3, 120)), 1);
  assert.equal(clampLevelKey('advanced', 1), 'beginner');
  assert.equal(clampLevelKey('intermediate', 1), 'beginner');
});

test('REQ 2: higher levels need BOTH sessions and XP, and cannot be reached with one alone', () => {
  assert.equal(earnedLevel(S(10, 299)), 1, 'sessions met, xp short');
  assert.equal(earnedLevel(S(9, 300)), 1, 'xp met, sessions short');
  assert.equal(earnedLevel(S(10, 300)), 2);
  assert.equal(earnedLevel(S(0, 99999)), 1, 'XP alone is not enough');
  assert.equal(earnedLevel(S(500, 0)), 1, 'sessions alone are not enough');
  assert.equal(earnedLevel(S(30, 999)), 2);
  assert.equal(earnedLevel(S(30, 1000)), 3);
  assert.equal(earnedLevel(S(29, 5000)), 2);
});

test('REQ 3: accounts that pre-date levels keep the level they were practising at', () => {
  assert.equal(resolve(undefined, 'intermediate', S(0, 0)), 2);
  assert.equal(resolve(undefined, 'advanced', S(2, 80)), 3);
  assert.equal(resolve(undefined, 'beginner', S(2, 80)), 1);
  assert.equal(resolve(undefined, '', S(0, 0)), 1);
  assert.equal(resolve(undefined, undefined, S(0, 0)), 1);
  assert.equal(resolve(undefined, 'beginner', S(40, 1500)), 3, 'progress still promotes them');
  assert.equal(resolve(undefined, 'intermediate', S(40, 1500)), 3);
});

test('REQ 3: levels persist: the unlocked level never goes down', () => {
  assert.equal(resolve(3, 'beginner', S(0, 0)), 3);
  assert.equal(resolve(2, '', S(1, 10)), 2);
  assert.equal(resolve(2, '', S(40, 2000)), 3, 'but progress can still raise it');
});

test('resolveUnlockedLevel is never above the maximum, and tolerates garbage', () => {
  assert.equal(resolve(99, 'advanced', S(1e6, 1e9)), 3);
  assert.equal(resolve(0, 'beginner', S(0, 0)), 1);
  assert.equal(resolve(-4, 'beginner', S(0, 0)), 1);
  assert.equal(resolve('3', 'beginner', S(0, 0)), 1, 'a non-integer stored value is ignored');
  assert.equal(resolve(null, null, S(0, 0)), 1);
});

test('REQ 2: locked tiers report what is missing, and only the next one is "next up"', () => {
  const tiers = evaluateTiers(S(4, 150), 1);
  const [t1, t2, t3] = tiers;
  assert.equal(t1.unlocked, true);
  assert.equal(t2.unlocked, false);
  assert.deepEqual(t2.remaining, { sessions: 6, xp: 150 });
  assert.equal(t2.progress.sessions.percent, 40);
  assert.equal(t2.progress.xp.percent, 50);
  assert.equal(t2.progress.percent, 40, 'the slower requirement governs');
  assert.equal(t2.nextUp, true);
  assert.equal(t3.nextUp, false);
  assert.deepEqual(t3.remaining, { sessions: 26, xp: 850 });
});

test('unlocked tiers read as complete; current is the highest unlocked one', () => {
  const tiers = evaluateTiers(S(35, 1200), 3);
  assert.ok(tiers.every((t) => t.unlocked && t.progress.percent === 100));
  assert.deepEqual(tiers.map((t) => t.current), [false, false, true]);
  assert.ok(tiers.every((t) => !t.nextUp));
});

test('clampLevelKey never returns a level above the unlocked one', () => {
  for (const unlocked of [1, 2, 3]) for (const key of ['beginner', 'intermediate', 'advanced', '', 'x', undefined]) {
    assert.ok(tierNumber(clampLevelKey(key, unlocked)) <= unlocked);
  }
  assert.equal(clampLevelKey('intermediate', 3), 'intermediate');
  assert.equal(clampLevelKey('advanced', 2), 'intermediate');
});

test('the lock message tells the user exactly what to do', () => {
  assert.match(lockedMessage('intermediate', S(4, 150)), /Intermediate \(Level 2\) is locked.*6 more completed sessions and 150 more XP/);
  assert.match(lockedMessage('advanced', S(30, 900)), /100 more XP/);
  assert.doesNotMatch(lockedMessage('advanced', S(30, 900)), /sessions/);
  assert.match(lockedMessage('bogus', S(0, 0)), /not available/);
  assert.match(lockedMessage('intermediate', S(1, 1)), /1 more XP|299 more XP/);
  assert.match(lockedMessage('intermediate', S(9, 400)), /1 more completed session\b/);
});
