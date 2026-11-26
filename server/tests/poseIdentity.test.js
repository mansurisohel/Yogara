import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeName, canonicalKey, findDuplicateGroups, dedupePoses, keeperScore } from '../src/services/poseIdentity.js';
import { POSES } from './helpers/poses.js';

const OFFICIAL = new Set(POSES.map((p) => p.name));
let n = 0;
const extra = (name, over = {}) => ({ _id: `x${String(++n).padStart(3, '0')}`, name, description: 'x', isActive: true, categories: [], instructions: [], ...over });

// The exact entries reported as duplicates, layered on top of the real catalogue.
const REPORTED = [
  'Breath-Focus Meditation', 'Cat-Cow Stretch', 'Seated Cat-Cow', 'Chair Forward Fold Pose', 'Happy Baby Pose (60 seconds)',
  'Legs Up the Wall (120 seconds)', 'Seated Breath Awareness', 'Reclined Spinal Twist', 'Wrist and Forearm Release',
  'Wrist and Forearm Release', 'Equal Breathing',
];
const dirty = () => [...POSES.map((p) => ({ ...p, isActive: true })), ...REPORTED.map((nm) => extra(nm))];

test('normalisation strips durations, brackets, punctuation and filler words', () => {
  assert.equal(normalizeName('Happy Baby Pose (60 seconds)'), 'happy-baby');
  assert.equal(normalizeName('Legs Up the Wall - 120s'), 'legs-up-wall');
  assert.equal(normalizeName("Child’s Pose"), 'childs');
  assert.equal(normalizeName('Cat-Cow Stretch'), 'cat-cow');
  assert.equal(normalizeName('Warrior 2'), 'warrior-ii');
  assert.equal(normalizeName('  Downward-Facing   Dog  '), 'downward-facing-dog');
});

test('every REPORTED duplicate resolves to a pose already in the library (or to itself)', () => {
  const expect = {
    'Breath-Focus Meditation': 'Seated Meditation', 'Cat-Cow Stretch': 'Cat-Cow Stretch', 'Seated Cat-Cow': 'Cat-Cow Stretch',
    'Chair Forward Fold Pose': 'Seated Forward Bend', 'Happy Baby Pose (60 seconds)': 'Happy Baby Pose',
    'Legs Up the Wall (120 seconds)': 'Legs Up The Wall', 'Seated Breath Awareness': 'Deep Breathing',
    'Reclined Spinal Twist': 'Seated Spinal Twist', Wrist: null, 'Equal Breathing': 'Deep Breathing',
  };
  for (const [reported, official] of Object.entries(expect)) {
    if (!official) continue;
    assert.equal(canonicalKey(reported), canonicalKey(official), `${reported} should match ${official}`);
  }
});

test('REQ 1: after dedupe each pose appears ONCE: the catalogue stays intact, extras collapse', () => {
  const clean = dedupePoses(dirty(), { officialNames: OFFICIAL });
  const keys = clean.map(canonicalKey);
  assert.equal(new Set(keys).size, keys.length, 'no two entries share an identity');
  for (const p of POSES) assert.ok(clean.some((c) => c._id === p._id), `${p.name} kept`);
  assert.equal(clean.length, POSES.length + 1, '31 catalogue poses + the one genuinely new pose (Wrist and Forearm Release, once)');
  assert.equal(clean.filter((c) => /wrist/i.test(c.name)).length, 1);
});

test('the OFFICIAL entry is the one kept (so its name, image, description and duration are the right ones)', () => {
  const groups = findDuplicateGroups(dirty(), { officialNames: OFFICIAL });
  const byKey = Object.fromEntries(groups.map((g) => [g.key, g]));
  assert.equal(byKey['happy-baby'].keeper.name, 'Happy Baby Pose');
  assert.equal(byKey['legs-up-wall'].keeper.name, 'Legs Up The Wall');
  assert.equal(byKey['cat-cow'].keeper.name, 'Cat-Cow Stretch');
  assert.equal(byKey['deep-breathing'].keeper.name, 'Deep Breathing');
  assert.equal(byKey['seated-meditation'].keeper.name, 'Seated Meditation');
  assert.equal(byKey['seated-forward-bend'].keeper.name, 'Seated Forward Bend');
  assert.equal(byKey['seated-spinal-twist'].keeper.name, 'Seated Spinal Twist');
  // the kept Happy Baby still has the catalogue's own duration, not a "(60 seconds)" variant's
  assert.equal(byKey['happy-baby'].keeper.defaultDuration, POSES.find((p) => p.name === 'Happy Baby Pose').defaultDuration);
});

test('when none is official, the most complete (then active, then oldest) wins', () => {
  const a = extra('Wrist and Forearm Release', { description: 'short' });
  const b = extra('Wrist And Forearm Release', { description: 'A much longer description of the release.', instructions: ['a', 'b', 'c'], categories: ['seated'] });
  const c = extra('Wrist and Forearm Release (30 seconds)', { description: 'A much longer description of the release.', instructions: ['a', 'b', 'c'], categories: ['seated'], isActive: false });
  const [g] = findDuplicateGroups([a, b, c]);
  assert.equal(g.keeper, b, 'complete + active beats short, and beats inactive');
  assert.equal(g.duplicates.length, 2);
  const t1 = extra('Same Thing'); const t2 = extra('same thing');
  assert.equal(findDuplicateGroups([t2, t1])[0].keeper._id, t1._id, 'ties go to the oldest id');
});

test('dedupe never removes distinct poses, even similar ones', () => {
  const distinct = ['Warrior I', 'Warrior II', 'Warrior III', 'Seated Forward Bend', 'Standing Forward Bend', 'Low Lunge', 'Half Moon Pose', 'Boat Pose', 'Bridge Pose', 'Camel Pose'].map((nm) => extra(nm));
  assert.equal(dedupePoses(distinct).length, distinct.length);
  assert.equal(dedupePoses(POSES, { officialNames: OFFICIAL }).length, POSES.length, 'the shipped catalogue has no internal duplicates');
});

test('dedupe is idempotent and keeps the original order', () => {
  const data = dirty();
  const once = dedupePoses(data, { officialNames: OFFICIAL });
  assert.deepEqual(dedupePoses(once, { officialNames: OFFICIAL }).map((p) => p._id), once.map((p) => p._id));
  const order = data.map((p) => p._id);
  const idx = once.map((p) => order.indexOf(p._id));
  assert.deepEqual(idx, [...idx].sort((x, y) => x - y));
});

test('keeperScore: official name dominates; inactive loses', () => {
  const official = { name: 'Cat-Cow Stretch', description: '' };
  const rich = { name: 'Seated Cat-Cow', description: 'x'.repeat(400), instructions: Array(8).fill('s'), categories: ['a', 'b', 'c'], benefits: ['1', '2', '3', '4'], breathingGuidance: 'b' };
  assert.ok(keeperScore(official, new Set(['Cat-Cow Stretch'])) > keeperScore(rich, new Set(['Cat-Cow Stretch'])));
  assert.ok(keeperScore({ name: 'A', isActive: true }) > keeperScore({ name: 'A', isActive: false }));
});
