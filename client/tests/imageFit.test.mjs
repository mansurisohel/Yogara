import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// resolveFit lives in a .jsx file; pull the pure function out of the source so it can be tested without a bundler.
const src = readFileSync(new URL('../src/components/media/ImageWithFallback.jsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('const ADAPTIVE_TOLERANCE'), src.indexOf('export default function'));
const { resolveFit } = new Function(`${body.replace('export function', 'function')}; return { resolveFit };`)();

test('explicit fits are respected', () => {
  assert.equal(resolveFit('cover', 0.75, 2), 'cover');
  assert.equal(resolveFit('contain', 0.75, 0.75), 'contain');
});

test('adaptive: a 3:4 photo in a 3:4 frame fills it (no crop)', () => {
  assert.equal(resolveFit('adaptive', 1100 / 1473, 3 / 4), 'cover');
  assert.equal(resolveFit('adaptive', 896 / 1200, 3 / 4), 'cover');
});

test('adaptive: a landscape photo in a portrait card, or a portrait pose in a wide banner, is shown whole', () => {
  assert.equal(resolveFit('adaptive', 1100 / 614, 3 / 4), 'contain'); // seated meditation in a 3:4 card
  assert.equal(resolveFit('adaptive', 3 / 4, 4 / 3), 'contain'); // portrait pose in a compact 4:3 card
});

test('adaptive without size information falls back to cover', () => {
  assert.equal(resolveFit('adaptive', undefined, 3 / 4), 'cover');
  assert.equal(resolveFit('adaptive', 0.75, undefined), 'cover');
});
