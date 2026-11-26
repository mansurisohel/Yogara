import test from 'node:test';
import assert from 'node:assert/strict';
import { classifySession, pruneSessions, REFRESH_GRACE_MS } from '../src/utils/refreshSessions.js';

const NOW = 1_000_000_000_000;
const future = new Date(NOW + 86_400_000);
const s = (extra = {}) => ({ tokenHash: 'h1', expiresAt: future, ...extra });

test('unknown, valid, expired', () => {
  assert.equal(classifySession([], 'h1', NOW).status, 'unknown');
  assert.equal(classifySession([s()], 'nope', NOW).status, 'unknown');
  assert.equal(classifySession([s()], 'h1', NOW).status, 'valid');
  assert.equal(classifySession([s({ expiresAt: new Date(NOW - 1) })], 'h1', NOW).status, 'expired');
});

test('a rotated token still works inside the grace window (two tabs refreshing together)', () => {
  const rotated = s({ rotatedAt: new Date(NOW - 5_000) });
  assert.equal(classifySession([rotated], 'h1', NOW).status, 'grace');
});

test('a rotated token is rejected as reuse once the grace window has passed', () => {
  const rotated = s({ rotatedAt: new Date(NOW - REFRESH_GRACE_MS - 1) });
  assert.equal(classifySession([rotated], 'h1', NOW).status, 'reused');
});

test('several devices coexist; pruning drops only stale ones', () => {
  const list = [
    s({ tokenHash: 'laptop' }),
    s({ tokenHash: 'phone' }),
    s({ tokenHash: 'old', expiresAt: new Date(NOW - 1) }),
    s({ tokenHash: 'stale', rotatedAt: new Date(NOW - REFRESH_GRACE_MS - 1) }),
    s({ tokenHash: 'fresh-rotated', rotatedAt: new Date(NOW - 1000) }),
  ];
  assert.deepEqual(pruneSessions(list, NOW).map((x) => x.tokenHash), ['laptop', 'phone', 'fresh-rotated']);
  assert.equal(classifySession(list, 'laptop', NOW).status, 'valid');
  assert.equal(classifySession(list, 'phone', NOW).status, 'valid');
});
