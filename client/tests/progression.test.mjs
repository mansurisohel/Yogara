import test from 'node:test';
import assert from 'node:assert/strict';
import { isLevelUnlocked, clampLevel } from '../src/utils/progression.js';

const tiers = (l) => ({ tiers: [
  { key: 'beginner', unlocked: true },
  { key: 'intermediate', unlocked: l >= 2 },
  { key: 'advanced', unlocked: l >= 3 },
] });

test('without server data only Beginner is available', () => {
  assert.equal(isLevelUnlocked(null, 'beginner'), true);
  assert.equal(isLevelUnlocked(null, 'intermediate'), false);
  assert.equal(isLevelUnlocked(undefined, 'advanced'), false);
});

test('unlock state follows the server response', () => {
  assert.equal(isLevelUnlocked(tiers(1), 'intermediate'), false);
  assert.equal(isLevelUnlocked(tiers(2), 'intermediate'), true);
  assert.equal(isLevelUnlocked(tiers(2), 'advanced'), false);
  assert.equal(isLevelUnlocked(tiers(3), 'advanced'), true);
});

test('a saved preference is never preselected above what is unlocked', () => {
  assert.equal(clampLevel(tiers(1), 'advanced'), 'beginner');
  assert.equal(clampLevel(tiers(2), 'advanced'), 'intermediate');
  assert.equal(clampLevel(tiers(3), 'advanced'), 'advanced');
  assert.equal(clampLevel(null, 'advanced'), 'beginner');
  assert.equal(clampLevel(tiers(3), 'nonsense'), 'beginner');
});
