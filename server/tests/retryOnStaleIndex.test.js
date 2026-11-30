import test from 'node:test';
import assert from 'node:assert/strict';
import { createWithIndexRepair } from '../src/utils/retryOnStaleIndex.js';

const dup = () => Object.assign(new Error('E11000 duplicate key error collection: yogara.yogasessions index: slug_1 dup key: { slug: null }'), { code: 11000 });

test('no error: result passes straight through and repair is never called', async () => {
  let repaired = 0;
  const out = await createWithIndexRepair(async () => 'saved', async () => { repaired++; return []; });
  assert.equal(out, 'saved');
  assert.equal(repaired, 0);
});

test('THE BUG: duplicate slug from a stale index -> index dropped -> retry succeeds', async () => {
  let attempts = 0;
  const logs = [];
  const out = await createWithIndexRepair(
    async () => { attempts++; if (attempts === 1) throw dup(); return 'saved'; },
    async () => ['yogasessions.slug_1'],
    (m) => logs.push(m)
  );
  assert.equal(out, 'saved');
  assert.equal(attempts, 2);
  assert.match(logs[0], /slug_1/);
});

test('a GENUINE duplicate (nothing stale to drop) is surfaced with its original error, not hidden', async () => {
  const original = dup();
  let attempts = 0;
  await assert.rejects(
    createWithIndexRepair(async () => { attempts++; throw original; }, async () => []),
    (e) => e === original
  );
  assert.equal(attempts, 1, 'no pointless retry');
});

test('retries at most once: a second failure is thrown, repair runs once', async () => {
  let repairs = 0;
  let attempts = 0;
  await assert.rejects(createWithIndexRepair(async () => { attempts++; throw dup(); }, async () => { repairs++; return ['x']; }), /E11000/);
  assert.equal(attempts, 2);
  assert.equal(repairs, 1);
});

test('unrelated errors (validation, network) are rethrown untouched and trigger no repair', async () => {
  let repaired = 0;
  const e = new Error('boom');
  await assert.rejects(createWithIndexRepair(async () => { throw e; }, async () => { repaired++; return ['x']; }), (x) => x === e);
  assert.equal(repaired, 0);
});
