import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPoses, COLLECTIONS } from '../src/utils/poseFilters.js';
import { POSES } from '../../server/tests/helpers/poses.js';

const poses = POSES;

test('every "Browse by goal" collection returns poses (the old goal chips returned none for 3 of 6)', () => {
  for (const c of COLLECTIONS) {
    const r = filterPoses(poses, { cats: c.categories });
    assert.ok(r.length >= 3, `${c.label} -> ${r.length}`);
  }
});

test('categories are OR-ed, difficulty and area narrow further', () => {
  const standing = filterPoses(poses, { cats: ['standing'] });
  const both = filterPoses(poses, { cats: ['standing', 'seated'] });
  assert.ok(both.length > standing.length);
  assert.ok(filterPoses(poses, { cats: ['standing'], level: 'beginner' }).every((p) => p.difficulty === 'beginner'));
  assert.ok(filterPoses(poses, { area: 'hips' }).every((p) => p.targetAreas.includes('hips')));
});

test('search matches name, Sanskrit name and body area; all words must match', () => {
  assert.ok(filterPoses(poses, { query: 'warrior' }).length >= 3);
  assert.ok(filterPoses(poses, { query: 'tadasana' }).some((p) => p.name === 'Mountain Pose'));
  assert.ok(filterPoses(poses, { query: 'hip opener' }).length > 0);
  assert.equal(filterPoses(poses, { query: 'warrior zzzzqqq' }).length, 0);
  assert.equal(filterPoses(poses, { query: '   ' }).length, poses.length);
});

test('saved filter and sorting', () => {
  const ids = [poses[3]._id, poses[7]._id];
  assert.deepEqual(filterPoses(poses, { savedOnly: true, savedIds: ids }).map((p) => p._id).sort(), [...ids].sort());
  const byName = filterPoses(poses, { sort: 'name' }).map((p) => p.name);
  assert.deepEqual(byName, [...byName].sort((a, b) => a.localeCompare(b)));
  const rank = { beginner: 0, intermediate: 1, advanced: 2 };
  const byDiff = filterPoses(poses, { sort: 'difficulty' }).map((p) => rank[p.difficulty]);
  assert.deepEqual(byDiff, [...byDiff].sort((a, b) => a - b));
});

import { isSaved } from '../src/utils/poseFilters.js';

test('a pose saved BEFORE its duplicate was merged away is still shown as saved', () => {
  const keeper = { ...poses[0], mergedIds: ['old-dup-id'] };
  assert.equal(isSaved(keeper, ['old-dup-id']), true);
  assert.equal(isSaved(keeper, [String(keeper._id)]), true);
  assert.equal(isSaved(keeper, ['something-else']), false);
  assert.equal(isSaved({ _id: 'p' }, []), false);
  assert.deepEqual(filterPoses([keeper, poses[1]], { savedOnly: true, savedIds: ['old-dup-id'] }).map((p) => p._id), [keeper._id]);
});
