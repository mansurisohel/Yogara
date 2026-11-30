import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser + axios stand-ins so poseApi.js can run under plain Node.
const store = new Map();
globalThis.window = { sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k), get length() { return store.size; } } };
Object.defineProperty(globalThis.window.sessionStorage, 'keys', { value: () => [...store.keys()] });
Object.keys = ((orig) => (o) => (o === globalThis.window.sessionStorage ? [...store.keys()] : orig(o)))(Object.keys);

// Stub '../services/api' (axios) with a call counter.
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(path.join(tmpdir(), 'poseapi-'));
writeFileSync(path.join(dir, 'api.js'), `export default { get: async (url, cfg) => { globalThis.__calls = (globalThis.__calls || 0) + 1; await new Promise(r => setTimeout(r, 5)); return { data: { data: [{ _id: '1', name: 'A', view: cfg?.params?.view || 'full' }] } }; } };`);
const code = readFileSync(new URL('../src/services/poseApi.js', import.meta.url), 'utf8').replace("from './api'", `from '${pathToFileURL(path.join(dir, 'api.js')).href}'`);
writeFileSync(path.join(dir, 'poseApi.mjs'), code);
const { loadPoses, peekPoses, invalidatePoses, isFresh } = await import(pathToFileURL(path.join(dir, 'poseApi.mjs')).href);

test('simultaneous callers share ONE request', async () => {
  invalidatePoses(); globalThis.__calls = 0;
  const [a, b, c] = await Promise.all([loadPoses('card'), loadPoses('card'), loadPoses('card')]);
  assert.equal(globalThis.__calls, 1);
  assert.deepEqual(a, b); assert.deepEqual(b, c);
});

test('a fresh copy is served without any request; force refetches', async () => {
  globalThis.__calls = 0;
  await loadPoses('card');
  assert.equal(globalThis.__calls, 0);
  await loadPoses('card', { force: true });
  assert.equal(globalThis.__calls, 1);
});

test('card and full are cached separately and the card view is requested with ?view=card', async () => {
  invalidatePoses(); globalThis.__calls = 0;
  const card = await loadPoses('card');
  const full = await loadPoses('full');
  assert.equal(card[0].view, 'card');
  assert.equal(full[0].view, 'full');
  assert.equal(globalThis.__calls, 2);
});

test('the copy survives in sessionStorage and goes stale after the TTL', () => {
  assert.ok(peekPoses('card'));
  assert.ok(isFresh({ at: Date.now() }));
  assert.equal(isFresh({ at: Date.now() - 6 * 60 * 1000 }), false);
  assert.equal(isFresh(null), false);
});

test('invalidatePoses clears memory and storage', () => {
  invalidatePoses();
  assert.equal(peekPoses('card'), null);
});
