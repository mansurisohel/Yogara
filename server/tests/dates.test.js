import test from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, hourIn, dayDiff, addDays, weekStart, effectiveStreak, isValidTimeZone } from '../src/utils/dates.js';

test('dayKey uses the USER\'s local day (the old UTC keys got this wrong)', () => {
  const t = new Date('2026-10-07T21:30:00Z'); // 03:00 on the 8th in India, 14:30 on the 7th in LA
  assert.equal(dayKey(t, 'UTC'), '2026-10-07');
  assert.equal(dayKey(t, 'Asia/Kolkata'), '2026-10-08');
  assert.equal(dayKey(t, 'America/Los_Angeles'), '2026-10-07');
  assert.equal(hourIn(t, 'Asia/Kolkata'), 3);
  assert.equal(hourIn(new Date('2026-10-07T18:30:00Z'), 'Asia/Kolkata'), 0, 'midnight must be hour 0, not 24');
});

test('invalid timezones fall back to UTC instead of throwing', () => {
  assert.equal(isValidTimeZone('Nope/Zone'), false);
  assert.equal(isValidTimeZone(''), false);
  assert.equal(dayKey(new Date('2026-01-01T12:00:00Z'), 'Nope/Zone'), '2026-01-01');
});

test('day arithmetic across month/year/DST boundaries', () => {
  assert.equal(dayDiff('2026-02-28', '2026-03-01'), 1);
  assert.equal(dayDiff('2025-12-31', '2026-01-01'), 1);
  assert.equal(dayDiff('2026-03-07', '2026-03-09'), 2);
  assert.equal(addDays('2026-10-07', -7), '2026-09-30');
  assert.equal(weekStart('2026-10-07'), '2026-10-05'); // Wednesday -> Monday
  assert.equal(weekStart('2026-10-05'), '2026-10-05');
  assert.equal(weekStart('2026-10-11'), '2026-10-05'); // Sunday
});

test('a streak is only shown while it can still be extended (today or yesterday)', () => {
  const now = new Date('2026-10-07T10:00:00Z');
  const g = (iso, streak = 12) => ({ streak, lastPracticeDate: new Date(iso) });
  assert.equal(effectiveStreak(g('2026-10-07T08:00:00Z'), now, 'UTC'), 12);
  assert.equal(effectiveStreak(g('2026-10-06T23:00:00Z'), now, 'UTC'), 12);
  assert.equal(effectiveStreak(g('2026-10-05T23:00:00Z'), now, 'UTC'), 0, 'missed a day -> streak is over');
  assert.equal(effectiveStreak({ streak: 5 }, now, 'UTC'), 0);
  assert.equal(effectiveStreak(null, now, 'UTC'), 0);
});
