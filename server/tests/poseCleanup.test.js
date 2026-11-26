import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanupDuplicatePoses } from '../src/services/poseCleanup.js';
import { OFFICIAL_POSE_NAMES } from '../src/seed/catalog.js';
import { POSES } from './helpers/poses.js';

let n = 0;
const extra = (name) => ({ _id: `x${++n}`, name, description: 'd', isActive: true });

function fakeStore(poses) {
  const calls = [];
  return {
    calls,
    listActivePoses: async () => poses,
    repoint: async (dups, keeper) => { calls.push(['repoint', dups, keeper]); return { sessionExercises: dups.length }; },
    hide: async (dups, keeper) => { calls.push(['hide', dups, keeper]); },
    purge: async (dups) => { calls.push(['purge', dups]); },
  };
}
const dirty = () => [...POSES, extra('Seated Cat-Cow'), extra('Happy Baby Pose (60 seconds)'), extra('Equal Breathing'), extra('Wrist and Forearm Release'), extra('Wrist and Forearm Release')];

test('merging re-points references to the kept pose BEFORE hiding the duplicate', async () => {
  const store = fakeStore(dirty());
  const r = await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES });
  assert.equal(r.removed, 4);
  const kinds = store.calls.map((c) => c[0]);
  for (let i = 0; i < kinds.length; i += 2) assert.deepEqual(kinds.slice(i, i + 2), ['repoint', 'hide'], 'repoint then hide, per group');
  const happy = r.groups.find((g) => g.key === 'happy-baby');
  assert.equal(happy.keeper, 'Happy Baby Pose');
  assert.deepEqual(happy.removed, ['Happy Baby Pose (60 seconds)']);
  const catCow = store.calls.find((c) => c[0] === 'repoint' && c[2] === POSES.find((p) => p.name === 'Cat-Cow Stretch')._id);
  assert.ok(catCow, 'Seated Cat-Cow was re-pointed to Cat-Cow Stretch');
  assert.ok(r.repointed.sessionExercises >= 4);
});

test('dry run reports but changes nothing', async () => {
  const store = fakeStore(dirty());
  const r = await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES, dryRun: true });
  assert.equal(r.removed, 4);
  assert.equal(store.calls.length, 0);
});

test('purge mode deletes (after re-pointing) instead of hiding', async () => {
  const store = fakeStore(dirty());
  await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES, purge: true });
  const kinds = store.calls.map((c) => c[0]);
  assert.ok(kinds.includes('purge') && !kinds.includes('hide'));
  for (let i = 0; i < kinds.length; i += 2) assert.deepEqual(kinds.slice(i, i + 2), ['repoint', 'purge']);
});

test('a clean library is left completely alone', async () => {
  const store = fakeStore([...POSES]);
  const r = await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES });
  assert.equal(r.removed, 0);
  assert.equal(store.calls.length, 0);
});

test('idempotent: once duplicates are hidden, the next run finds none', async () => {
  const live = dirty();
  const store = {
    listActivePoses: async () => live.filter((p) => p.isActive !== false),
    repoint: async () => ({}),
    hide: async (ids) => { live.forEach((p) => { if (ids.includes(p._id)) p.isActive = false; }); },
    purge: async () => {},
  };
  assert.equal((await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES })).removed, 4);
  assert.equal((await cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES })).removed, 0);
});

test('if re-pointing fails the duplicate is NOT removed (no orphaned references)', async () => {
  const store = fakeStore(dirty());
  store.repoint = async () => { throw new Error('db down'); };
  await assert.rejects(cleanupDuplicatePoses(store, { officialNames: OFFICIAL_POSE_NAMES }), /db down/);
  assert.ok(!store.calls.some((c) => c[0] === 'hide' || c[0] === 'purge'));
});
