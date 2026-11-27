import test from 'node:test';
import assert from 'node:assert/strict';
import {
  earnedLevel, resolveUnlocked, isAllowed, clampDifficulty, buildProgression, rankOf,
} from '../src/services/progression.rules.js';

test('everyone starts at Level 1 (beginner)', () => {
  assert.equal(earnedLevel(0), 1);
  assert.equal(rankOf(''), 1);
  assert.equal(rankOf(undefined), 1);
  assert.equal(isAllowed('beginner', 1), true);
});

test('higher levels stay locked until the session threshold is met', () => {
  assert.equal(earnedLevel(4), 1);
  assert.equal(earnedLevel(5), 2);
  assert.equal(earnedLevel(14), 2);
  assert.equal(earnedLevel(15), 3);
  assert.equal(isAllowed('intermediate', 1), false);
  assert.equal(isAllowed('advanced', 2), false);
  assert.equal(isAllowed('advanced', 3), true);
});

test('unlocked level never goes down and is capped at 3', () => {
  assert.equal(resolveUnlocked(3, 1), 3);
  assert.equal(resolveUnlocked(undefined, 2), 2);
  assert.equal(resolveUnlocked(9, 9), 3);
  assert.equal(resolveUnlocked(0, 0), 1);
});

test('default difficulty is capped at what is unlocked', () => {
  assert.equal(clampDifficulty('advanced', 1), 'beginner');
  assert.equal(clampDifficulty('advanced', 2), 'intermediate');
  assert.equal(clampDifficulty('intermediate', 3), 'intermediate');
  assert.equal(clampDifficulty('', 3), 'beginner');
});

test('buildProgression reports lock state, remaining sessions and next level', () => {
  const p = buildProgression({ qualifyingSessions: 2, unlockedLevel: 1 });
  assert.deepEqual(p.tiers.map((t) => t.unlocked), [true, false, false]);
  assert.equal(p.tiers[1].remainingSessions, 3);
  assert.equal(p.tiers[1].percent, 40);
  assert.equal(p.next.key, 'intermediate');
  assert.equal(p.currentKey, 'beginner');

  const top = buildProgression({ qualifyingSessions: 20, unlockedLevel: 3 });
  assert.equal(top.next, null);
  assert.equal(top.currentKey, 'advanced');
});
