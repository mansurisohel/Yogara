/** Pure helpers for the Journey page (no React). */

const dow = (key) => (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0

/** 0 = nothing, 1..4 = increasing effort that day (by minutes practised). */
export function heatLevel(minutes = 0, sessions = 0) {
  if (minutes <= 0 && sessions <= 0) return 0;
  if (minutes < 10) return 1;
  if (minutes < 20) return 2;
  if (minutes < 40) return 3;
  return 4;
}

/**
 * Lay consecutive daily records out as GitHub-style columns (one per Mon-Sun week),
 * padding the first/last week with `null` so every row is the same weekday.
 * @param {{date:string, minutes:number, sessions:number}[]} days oldest -> newest
 * @returns {{ start: string, cells: ({date:string,minutes:number,sessions:number,level:number}|null)[] }[]}
 */
export function buildHeatmap(days = []) {
  if (!days.length) return [];
  const columns = [];
  let current = null;
  const pad = dow(days[0].date);
  const startCol = () => ({ start: '', cells: [] });

  current = startCol();
  for (let i = 0; i < pad; i++) current.cells.push(null);

  for (const d of days) {
    if (current.cells.length === 7) { columns.push(current); current = startCol(); }
    current.cells.push({ ...d, level: heatLevel(d.minutes, d.sessions) });
    if (!current.start) current.start = d.date;
  }
  while (current.cells.length < 7) current.cells.push(null);
  columns.push(current);
  return columns;
}

/** Month label to print above a heatmap column when the month changes, else ''. */
export function monthLabels(columns, locale) {
  let last = '';
  return columns.map((c) => {
    const first = c.cells.find(Boolean);
    if (!first) return '';
    const m = new Date(`${first.date}T00:00:00Z`).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' });
    if (m === last) return '';
    last = m;
    return m;
  });
}

/** Colour/icon theme for a journey stage, by slug with an order-based fallback. */
const THEMES = {
  rishikesh: { gradient: 'from-teal-500 to-emerald-700', ring: 'ring-teal-400/40', soft: 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200', icon: 'waves' },
  himalayas: { gradient: 'from-sky-400 to-indigo-600', ring: 'ring-sky-400/40', soft: 'bg-sky-50 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200', icon: 'mountain' },
  mysore: { gradient: 'from-amber-400 to-orange-600', ring: 'ring-amber-400/40', soft: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200', icon: 'landmark' },
  kerala: { gradient: 'from-lime-500 to-green-700', ring: 'ring-lime-400/40', soft: 'bg-lime-50 text-lime-800 dark:bg-lime-500/15 dark:text-lime-200', icon: 'leaf' },
  'tamil-nadu': { gradient: 'from-rose-400 to-red-700', ring: 'ring-rose-400/40', soft: 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200', icon: 'flower' },
};
const FALLBACKS = Object.values(THEMES);

export function stageTheme(stage = {}, index = 0) {
  return THEMES[stage.slug] || FALLBACKS[index % FALLBACKS.length];
}

/** "3 more sessions and 120 XP" / "" when nothing is missing. */
export function describeRemaining(remaining) {
  if (!remaining) return '';
  const parts = [];
  if (remaining.sessions > 0) parts.push(`${remaining.sessions} more ${remaining.sessions === 1 ? 'session' : 'sessions'}`);
  if (remaining.xp > 0) parts.push(`${remaining.xp.toLocaleString()} XP`);
  return parts.join(' and ');
}
