import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listPoseImages, withOptimized } from '../vite-plugins/poseImages.js';
import { buildPoseImageIndex, matchPoseImage, normalizeKey } from '../src/utils/poseImageMatcher.js';
import { POSES } from '../../server/tests/helpers/poses.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(here, '../public/images/poses');
const files = listPoseImages(DIR);
const index = buildPoseImageIndex(files);
const match = (p) => matchPoseImage(p, index)?.file ?? null;

// Independent oracle: pose name -> the photo that shows that pose (checked by eye).
const EXPECTED = {
  'Mountain Pose': 'mountain-pose', 'Tree Pose': 'tree-pose', 'Warrior I': 'warrior-i', 'Warrior II': 'warrior-ii',
  'Warrior III': 'warrior-iii', 'Triangle Pose': 'triangle-pose', 'Chair Pose': 'chair-pose',
  'Downward-Facing Dog': 'downward-facing-dog', 'Cobra Pose': 'cobra-pose', "Child's Pose": 'childs-pose',
  'Cat-Cow Stretch': 'cat-cow-pose', 'Seated Forward Bend': 'seated-forward-bend-pose', 'Bridge Pose': 'bridge-pose',
  'Seated Spinal Twist': 'seated-spinal-twist-pose', 'Corpse Pose': 'corpse-pose', 'Plank Pose': 'plank-pose',
  'Low Lunge': 'low-lunge-pose', 'Pigeon Pose': 'pigeon-pose', 'Half Moon Pose': 'half-moon-pose',
  'Camel Pose': 'camel-pose', 'Boat Pose': 'boat-pose', 'Extended Side Angle': 'extended-side-angle-pose',
  'Garland Pose': 'garland-pose', 'Shoulder Stand': 'shoulder-stand-pose', 'Legs Up The Wall': 'legs-up-the-wall',
  'Puppy Pose': 'puppy-pose', 'Happy Baby Pose': 'happy-baby-pose', 'Standing Forward Bend': 'standing-forward-bend-pose',
  'Reclined Bound Angle': 'reclined-bound-angle-pose', 'Deep Breathing': 'deep-breathing', 'Seated Meditation': 'seated-meditation',
};

test('the plugin lists exactly the photos in public/images/poses, and every URL resolves to a real file', () => {
  const onDisk = fs.readdirSync(DIR).filter((n) => /\.jpe?g$/i.test(n));
  assert.equal(files.length, onDisk.length);
  assert.ok(files.length >= 31, 'at least the 31 seed poses have a photo');
  for (const f of files) assert.ok(fs.existsSync(path.join(DIR, decodeURIComponent(f.url.split('/').pop()))), f.url);
});

test('all 31 seed poses get THEIR OWN photo — by slug, by name, and by Sanskrit name alone', () => {
  assert.equal(Object.keys(EXPECTED).length, POSES.length);
  for (const p of POSES) {
    const want = EXPECTED[p.name];
    assert.ok(want, `oracle missing ${p.name}`);
    assert.equal(match({ slug: p.slug }), want, `slug ${p.slug}`);
    assert.equal(match({ name: p.name }), want, `name ${p.name}`);
    assert.equal(match({ name: p.name, slug: p.slug, sanskritName: p.sanskritName }), want, `all ${p.name}`);
    assert.equal(match({ sanskritName: p.sanskritName }), want, `sanskrit ${p.sanskritName}`);
  }
});

test('every pose maps to a DIFFERENT photo (no repeats)', () => {
  const used = POSES.map((p) => match({ slug: p.slug, name: p.name }));
  assert.equal(new Set(used).size, POSES.length);
});

test('older / differently-written names in an existing database still find the right photo', () => {
  const cases = {
    'Warrior 1': 'warrior-i', 'Warrior 2': 'warrior-ii', 'Warrior 3': 'warrior-iii', 'Warrior One': 'warrior-i',
    'Downward Dog': 'downward-facing-dog', 'Downward Facing Dog': 'downward-facing-dog', 'Mountain Pose (Tadasana)': 'mountain-pose',
    'Child Pose': 'childs-pose', 'Childs Pose': 'childs-pose', 'Balasana': 'childs-pose', 'Cat Cow': 'cat-cow-pose',
    'Cat-Cow': 'cat-cow-pose', 'Savasana': 'corpse-pose', 'Legs up the Wall': 'legs-up-the-wall',
    'Standing Forward Fold': 'standing-forward-bend-pose', 'Forward Fold': 'standing-forward-bend-pose', 'Easy Pose': 'seated-meditation',
    'Triangle': 'triangle-pose', 'Low Lunge Pose': 'low-lunge-pose', 'Reclined Butterfly': 'reclined-bound-angle-pose',
    'Seated Twist': 'seated-spinal-twist-pose', 'Shoulderstand': 'shoulder-stand-pose', 'Half Moon': 'half-moon-pose',
  };
  for (const [name, want] of Object.entries(cases)) assert.equal(match({ name }), want, name);
});

test('unknown poses get NO photo (never Mountain Pose or any other pose)', () => {
  for (const name of ['Crow Pose', 'Headstand', 'Wheel Pose', 'Wide-Legged Forward Bend', 'Warrior', 'Forward Bend', 'Wheel Pose Variation Nine', '', 'Pose'])
    assert.equal(match({ name }), null, name);
  assert.equal(matchPoseImage(null, index), null);
  assert.equal(matchPoseImage({ name: 'Mountain Pose' }, buildPoseImageIndex([])), null);
});

test('Warrior I / II / III never get confused with each other', () => {
  const w = ['Warrior I', 'Warrior II', 'Warrior III'].map((n) => match({ name: n }));
  assert.deepEqual(w, ['warrior-i', 'warrior-ii', 'warrior-iii']);
});

test('normalizeKey', () => {
  assert.equal(normalizeKey("Child’s Pose"), 'childs');
  assert.equal(normalizeKey('Cat-Cow Stretch'), 'cat-cow');
  assert.equal(normalizeKey('Warrior 2'), 'warrior-ii');
  assert.equal(normalizeKey('Legs Up The Wall'), 'legs-up-wall');
});

test('adding a new correctly-named photo to the folder is picked up with no code change', () => {
  const extended = buildPoseImageIndex([...files, { file: 'crow-pose', url: '/images/poses/crow-pose.jpg' }]);
  assert.equal(matchPoseImage({ name: 'Crow Pose' }, extended).file, 'crow-pose');
  assert.equal(matchPoseImage({ name: 'Mountain Pose' }, extended).file, 'mountain-pose');
});

test('optimizer output: every photo has WebP sizes, a tiny placeholder and real files on disk', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'optimized', 'manifest.json'), 'utf8'));
  const merged = withOptimized(files, manifest);
  for (const f of merged) {
    assert.ok(f.srcSet && f.lqip && f.w > 0 && f.h > 0, `${f.file} missing optimised data`);
    assert.ok(f.lqip.startsWith('data:image/webp;base64,') && f.lqip.length < 1500, `${f.file} placeholder too big`);
    for (const part of f.srcSet.split(', ')) {
      const url = part.split(' ')[0];
      assert.ok(fs.existsSync(path.resolve(DIR, '../../..', 'public' + decodeURIComponent(url))), url);
    }
  }
});

test('no pose photo is larger than 600 KB (the originals used to be up to 7 MB) and every card size is small', () => {
  for (const f of files) {
    const size = fs.statSync(path.join(DIR, decodeURIComponent(f.url.split('/').pop()))).size;
    assert.ok(size <= 600 * 1024, `${f.file} is ${Math.round(size / 1024)} KB`);
  }
  const smallest = fs.readdirSync(path.join(DIR, 'optimized')).filter((n) => /-320\.webp$/.test(n));
  assert.ok(smallest.length >= files.length);
  for (const n of smallest) assert.ok(fs.statSync(path.join(DIR, 'optimized', n)).size < 25 * 1024, n);
});

test('withOptimized leaves photos without a manifest entry untouched', () => {
  assert.deepEqual(withOptimized([{ file: 'x', url: '/x.jpg' }], {}), [{ file: 'x', url: '/x.jpg' }]);
});
