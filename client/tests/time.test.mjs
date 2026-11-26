import test from 'node:test';
import assert from 'node:assert/strict';
import { timeAgo, dayGroup, groupByDay, formatMinutes } from '../src/utils/time.js';

const NOW = new Date(2026, 9, 7, 15, 0, 0).getTime(); // local 7 Oct 15:00
const ago = (ms) => new Date(NOW - ms).toISOString();

test('timeAgo ladder', () => {
  assert.equal(timeAgo(ago(10_000), NOW), 'just now');
  assert.equal(timeAgo(ago(5 * 60_000), NOW), '5m ago');
  assert.equal(timeAgo(ago(59 * 60_000), NOW), '59m ago');
  assert.equal(timeAgo(ago(3 * 3_600_000), NOW), '3h ago');
  assert.equal(timeAgo(ago(30 * 3_600_000), NOW), 'Yesterday');
  assert.equal(timeAgo(ago(4 * 86_400_000), NOW), '4d ago');
  assert.match(timeAgo(ago(20 * 86_400_000), NOW), /\w/);
  assert.equal(timeAgo('garbage', NOW), '');
  assert.equal(timeAgo(new Date(NOW + 60_000), NOW), 'just now', 'clock skew never shows negative time');
});

test('dayGroup uses LOCAL calendar days, not 24h windows', () => {
  const now = new Date(2026, 9, 7, 0, 30); // 00:30
  assert.equal(dayGroup(new Date(2026, 9, 7, 0, 5), now), 'Today');
  assert.equal(dayGroup(new Date(2026, 9, 6, 23, 50), now), 'Yesterday'); // only 40 min ago, but yesterday
  assert.equal(dayGroup(new Date(2026, 9, 3, 12), now), 'Earlier');
  assert.equal(dayGroup('nope', now), 'Earlier');
});

test('groupByDay keeps order and merges adjacent days', () => {
  const now = new Date(2026, 9, 7, 15);
  const items = [
    { id: 1, createdAt: new Date(2026, 9, 7, 12) }, { id: 2, createdAt: new Date(2026, 9, 7, 9) },
    { id: 3, createdAt: new Date(2026, 9, 6, 20) }, { id: 4, createdAt: new Date(2026, 9, 1, 8) },
  ];
  const g = groupByDay(items, (i) => i.createdAt, now);
  assert.deepEqual(g.map((x) => [x.label, x.items.map((i) => i.id)]), [['Today', [1, 2]], ['Yesterday', [3]], ['Earlier', [4]]]);
  assert.deepEqual(groupByDay([]), []);
});

test('formatMinutes', () => {
  assert.equal(formatMinutes(0), '0 min');
  assert.equal(formatMinutes(45), '45 min');
  assert.equal(formatMinutes(60), '1 hr');
  assert.equal(formatMinutes(135), '2 hr 15 min');
  assert.equal(formatMinutes(undefined), '0 min');
});
