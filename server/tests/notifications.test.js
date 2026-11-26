import test from 'node:test';
import assert from 'node:assert/strict';
import { planSmartNotifications, TIPS } from '../src/services/notification.rules.js';

const at = (iso) => new Date(iso);
const user = (over = {}) => ({
  name: 'Asha Patel', preferredTime: 'morning', createdAt: '2026-01-01T00:00:00Z', preferences: {},
  gamification: { streak: 0, totalSessions: 0 }, ...over,
});
const keys = (list) => list.map((n) => n.key.split(':')[0]);

test('daily reminder appears at the preferred time, not before, and not after practising', () => {
  const u = user({ preferredTime: 'evening' });
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T10:00:00Z'), tz: 'UTC', user: u })).includes('reminder'), 'too early');
  assert.ok(keys(planSmartNotifications({ now: at('2026-10-07T18:30:00Z'), tz: 'UTC', user: u })).includes('reminder'));
  const done = user({ preferredTime: 'evening', gamification: { streak: 1, totalSessions: 3, lastPracticeDate: '2026-10-07T07:00:00Z' } });
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T18:30:00Z'), tz: 'UTC', user: done })).includes('reminder'), 'already practised');
});

test('reminders respect the user\'s timezone and can be switched off', () => {
  const u = user({ preferredTime: 'morning' });
  // 02:00 UTC = 07:30 in Kolkata -> before 8:00; 03:00 UTC = 08:30 there -> due
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T02:00:00Z'), tz: 'Asia/Kolkata', user: u })).includes('reminder'));
  assert.ok(keys(planSmartNotifications({ now: at('2026-10-07T03:00:00Z'), tz: 'Asia/Kolkata', user: u })).includes('reminder'));
  const off = user({ preferences: { streakReminders: false } });
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T12:00:00Z'), tz: 'UTC', user: off })).includes('reminder'));
});

test('no reminders in the first hours of a brand-new account, and none late at night', () => {
  const fresh = user({ createdAt: '2026-10-07T09:00:00Z' });
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T11:00:00Z'), tz: 'UTC', user: fresh })).includes('reminder'));
  assert.ok(!keys(planSmartNotifications({ now: at('2026-10-07T22:30:00Z'), tz: 'UTC', user: user() })).includes('reminder'));
});

test('streak-at-risk fires only in the evening, only when yesterday was the last practice', () => {
  const g = { streak: 5, totalSessions: 9, lastPracticeDate: '2026-10-06T08:00:00Z' };
  const u = user({ gamification: g });
  const r = planSmartNotifications({ now: at('2026-10-07T19:00:00Z'), tz: 'UTC', user: u }).find((n) => n.key.startsWith('streak-risk'));
  assert.ok(r && r.title.includes('5-day'));
  assert.ok(!planSmartNotifications({ now: at('2026-10-07T12:00:00Z'), tz: 'UTC', user: u }).some((n) => n.key.startsWith('streak-risk')), 'too early');
  const lapsed = user({ gamification: { ...g, lastPracticeDate: '2026-10-04T08:00:00Z' } });
  assert.ok(!planSmartNotifications({ now: at('2026-10-07T19:00:00Z'), tz: 'UTC', user: lapsed }).some((n) => n.key.startsWith('streak-risk')), 'streak already broken');
});

test('"come back" nudge appears after 4+ idle days, once per lapse (stable key)', () => {
  const u = user({ gamification: { streak: 3, totalSessions: 8, lastPracticeDate: '2026-10-01T08:00:00Z' } });
  const a = planSmartNotifications({ now: at('2026-10-07T10:00:00Z'), tz: 'UTC', user: u }).find((n) => n.key.startsWith('comeback'));
  const b = planSmartNotifications({ now: at('2026-10-08T10:00:00Z'), tz: 'UTC', user: u }).find((n) => n.key.startsWith('comeback'));
  assert.ok(a && b && a.key === b.key, 'same lapse -> same key -> only one stored notification');
});

test('keys are deterministic per day (so repeated polling never duplicates) and tips rotate every 3 days', () => {
  const run = (iso) => planSmartNotifications({ now: at(iso), tz: 'UTC', user: user() });
  assert.deepEqual(run('2026-10-07T10:00:00Z').map((n) => n.key), run('2026-10-07T15:00:00Z').map((n) => n.key));
  const tipKey = (iso) => run(iso).find((n) => n.type === 'tip')?.key;
  assert.equal(tipKey('2026-10-07T10:00:00Z'), tipKey('2026-10-07T20:00:00Z'));
  assert.notEqual(tipKey('2026-10-07T10:00:00Z'), tipKey('2026-10-13T10:00:00Z'));
  assert.ok(TIPS.length >= 5);
});

test('every notification has the fields the UI needs', () => {
  for (const n of planSmartNotifications({ now: at('2026-10-07T19:00:00Z'), tz: 'UTC', user: user({ gamification: { streak: 4, totalSessions: 9, lastPracticeDate: '2026-10-06T08:00:00Z' } }) })) {
    assert.ok(n.key && n.type && n.title && typeof n.body === 'string');
    if (n.actionUrl) assert.ok(n.actionUrl.startsWith('/') && n.actionLabel);
  }
});
