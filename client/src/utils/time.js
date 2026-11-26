/** Small, dependency-free time formatting helpers (pure, unit-tested). */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "just now", "5m ago", "3h ago", "Yesterday", "4d ago", "12 Sep". */
export function timeAgo(input, now = Date.now()) {
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, now - t);
  if (diff < MIN) return 'just now';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  const d = new Date(t);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString(undefined, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

const localKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** 'Today' | 'Yesterday' | 'Earlier' by the viewer's LOCAL calendar day. */
export function dayGroup(input, now = new Date()) {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (localKey(d) === localKey(today)) return 'Today';
  if (localKey(d) === localKey(yesterday)) return 'Yesterday';
  return 'Earlier';
}

/** Group items (already newest-first) preserving order: [{ label, items }]. */
export function groupByDay(items, getDate = (i) => i.createdAt, now = new Date()) {
  const groups = [];
  for (const item of items) {
    const label = dayGroup(getDate(item), now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

/** 1 -> "1 min", 75 -> "1 hr 15 min". */
export function formatMinutes(total = 0) {
  const m = Math.max(0, Math.round(total));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}
