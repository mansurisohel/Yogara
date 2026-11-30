import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, resetDb } from './helpers/fakeModels.mjs';
import {
  getProgression, assertLevelAllowed, allowedLevelKey, syncProgressionAfterSession,
} from '../src/services/progression.service.js';

const addUser = (over = {}) => {
  const u = { _id: 'u1', experience: '', gamification: { xp: 0 }, ...over };
  db.users.push(u);
  return u;
};
const completeSessions = (n, user = 'u1') => { for (let i = 0; i < n; i++) db.sessions.push({ user, status: 'completed' }); };
const rejects = (p, code) => assert.rejects(p, (e) => e.statusCode === 403 && e.errorCode === code);

beforeEach(resetDb);

test('REQ 1: a new account (sign-up sets level 1) starts at Level 1 with Level 2 and 3 locked', async () => {
  addUser({ progression: { unlockedLevel: 1 } });
  const p = await getProgression('u1');
  assert.equal(p.unlockedLevel, 1);
  assert.deepEqual(p.tiers.map((t) => t.unlocked), [true, false, false]);
});

test('REQ 2 (server-side): requesting a locked level through the API is refused with 403 LEVEL_LOCKED', async () => {
  addUser({ progression: { unlockedLevel: 1 }, experience: 'advanced' }); // even claiming "advanced" changes nothing
  await rejects(assertLevelAllowed('u1', 'intermediate'), 'LEVEL_LOCKED');
  await rejects(assertLevelAllowed('u1', 'advanced'), 'LEVEL_LOCKED');
  await assertLevelAllowed('u1', 'beginner'); // allowed
  const err = await assertLevelAllowed('u1', 'intermediate').catch((e) => e);
  assert.match(err.message, /Intermediate \(Level 2\) is locked.*10 more completed sessions and 300 more XP/);
});

test('REQ 2: the default level can never exceed what is unlocked, even if the saved preference does', async () => {
  addUser({ progression: { unlockedLevel: 1 }, experience: 'advanced' });
  assert.equal(await allowedLevelKey('u1', 'advanced'), 'beginner');
  assert.equal(await allowedLevelKey('u1', undefined), 'beginner');
});

test('REQ 2: unlocks happen only from real progress (sessions AND xp), and are then persisted', async () => {
  addUser({ progression: { unlockedLevel: 1 }, gamification: { xp: 5000 } });
  assert.equal((await getProgression('u1')).unlockedLevel, 1, 'XP alone is not enough');
  completeSessions(10);
  const p = await getProgression('u1');
  assert.equal(p.unlockedLevel, 2);
  assert.equal(db.users[0].progression.unlockedLevel, 2, 'persisted on the server');
  await assertLevelAllowed('u1', 'intermediate');
  await rejects(assertLevelAllowed('u1', 'advanced'), 'LEVEL_LOCKED');
});

test('REQ 3: an existing account (no stored level) keeps the level it was practising at', async () => {
  addUser({ experience: 'intermediate' }); // pre-dates progression
  const p = await getProgression('u1');
  assert.equal(p.unlockedLevel, 2);
  assert.equal(db.users[0].progression.unlockedLevel, 2, 'the grandfathered level is saved, so it is stable from now on');
  await assertLevelAllowed('u1', 'intermediate');
});

test('REQ 3: an existing beginner stays at Level 1 until they earn more', async () => {
  addUser({ experience: 'beginner' });
  assert.equal((await getProgression('u1')).unlockedLevel, 1);
});

test('REQ 3: levels persist across "refresh / logout / login" (repeated reads) and never go down', async () => {
  addUser({ progression: { unlockedLevel: 3 } }); // earned earlier; stats since reset
  for (let i = 0; i < 3; i++) assert.equal((await getProgression('u1')).unlockedLevel, 3);
  assert.equal(db.users[0].progression.unlockedLevel, 3);
});

test('REQ 3: progress made while logged out/refreshing is consistent: same answer on every read', async () => {
  addUser({ progression: { unlockedLevel: 1 }, gamification: { xp: 400 } });
  completeSessions(12);
  const a = await getProgression('u1');
  const b = await getProgression('u1');
  assert.deepEqual(a.tiers.map((t) => t.unlocked), b.tiers.map((t) => t.unlocked));
  assert.equal(a.unlockedLevel, 2);
});

test('completing the session that earns a level reports it once and notifies once', async () => {
  addUser({ progression: { unlockedLevel: 1 }, gamification: { xp: 320 } });
  completeSessions(9);
  assert.deepEqual(await syncProgressionAfterSession('u1'), [], 'not there yet');
  completeSessions(1); // the 10th session
  assert.deepEqual(await syncProgressionAfterSession('u1'), ['Intermediate']);
  assert.equal(db.notifications.length, 1);
  assert.equal(db.notifications[0].key, 'level-unlock:2');
  assert.match(db.notifications[0].title, /Level 2 unlocked: Intermediate/);
  assert.deepEqual(await syncProgressionAfterSession('u1'), [], 'a second call does not repeat the unlock');
  assert.equal(db.notifications.length, 1);
});

test('a grandfathered user is not told about a level they already had', async () => {
  addUser({ experience: 'intermediate', gamification: { xp: 50 } });
  completeSessions(2);
  assert.deepEqual(await syncProgressionAfterSession('u1'), []);
  assert.equal(db.notifications.length, 0);
});

test('unknown users fail cleanly instead of crashing', async () => {
  await assert.rejects(getProgression('nobody'), (e) => e.statusCode === 404);
});
