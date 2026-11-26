import test from 'node:test';
import assert from 'node:assert/strict';
import { heatLevel, buildHeatmap, monthLabels, stageTheme, describeRemaining } from '../src/utils/journeyUi.js';

const run = (start, n, fn = () => ({ minutes: 0, sessions: 0 })) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(...start.split('-').map((v, k) => (k === 1 ? v - 1 : +v))) + i * 86400000).toISOString().slice(0, 10);
    return { date: d, ...fn(i) };
  });

test('heatLevel buckets', () => {
  assert.deepEqual([0, 5, 10, 25, 60].map((m) => heatLevel(m, m ? 1 : 0)), [0, 1, 2, 3, 4]);
  assert.equal(heatLevel(0, 1), 1, 'a session with 0 recorded minutes still counts as activity');
  assert.equal(heatLevel(), 0);
});

test('heatmap: every column has 7 cells, weekdays line up, nothing is lost', () => {
  for (const start of ['2026-07-27', '2026-07-29', '2026-08-02', '2026-08-03']) { // Mon, Wed, Sun, Mon
    const days = run(start, 84, (i) => ({ minutes: i % 5, sessions: i % 5 ? 1 : 0 }));
    const cols = buildHeatmap(days);
    assert.ok(cols.every((c) => c.cells.length === 7), start);
    assert.equal(cols.flatMap((c) => c.cells).filter(Boolean).length, 84, start);
    cols.forEach((c) => c.cells.forEach((cell, row) => {
      if (cell) assert.equal((new Date(`${cell.date}T00:00:00Z`).getUTCDay() + 6) % 7, row, `${cell.date} in row ${row}`);
    }));
  }
});

test('heatmap of exactly 84 days starting on a Monday is 12 full columns; padding appears only at the edges', () => {
  const cols = buildHeatmap(run('2026-07-20', 84)); // a Monday
  assert.equal(cols.length, 12);
  assert.ok(cols.every((c) => c.cells.every(Boolean)));
  const mid = buildHeatmap(run('2026-07-22', 84)); // Wednesday start -> padded first column
  assert.equal(mid[0].cells.slice(0, 2).every((c) => c === null), true);
  assert.deepEqual(buildHeatmap([]), []);
});

test('month labels appear once per month', () => {
  const labels = monthLabels(buildHeatmap(run('2026-07-20', 84)), 'en-US').filter(Boolean);
  assert.deepEqual(labels, [...new Set(labels)]);
  assert.ok(labels.length >= 3);
});

test('stage themes: known slugs, and a safe fallback for new stages', () => {
  assert.ok(stageTheme({ slug: 'himalayas' }).gradient.includes('sky'));
  assert.ok(stageTheme({ slug: 'brand-new-place' }, 7).gradient);
  assert.ok(stageTheme().gradient);
});

test('describeRemaining', () => {
  assert.equal(describeRemaining({ sessions: 3, xp: 120 }), '3 more sessions and 120 XP');
  assert.equal(describeRemaining({ sessions: 1, xp: 0 }), '1 more session');
  assert.equal(describeRemaining({ sessions: 0, xp: 1500 }), '1,500 XP');
  assert.equal(describeRemaining({ sessions: 0, xp: 0 }), '');
  assert.equal(describeRemaining(null), '');
});
