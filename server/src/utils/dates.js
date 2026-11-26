/**
 * Timezone-aware calendar helpers.
 *
 * "Today", "yesterday" and "this streak" mean the USER'S local calendar day, not
 * the server's (UTC). With UTC keys, someone in India (UTC+5:30) practising at
 * 02:00 local time was counted as having practised "yesterday".
 */

export function isValidTimeZone(tz) {
  if (!tz || typeof tz !== 'string' || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** 'YYYY-MM-DD' of `date` in `tz` (UTC when tz is missing/invalid). */
export function dayKey(date, tz) {
  const timeZone = isValidTimeZone(tz) ? tz : 'UTC';
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Hour of day (0-23) of `date` in `tz`. */
export function hourIn(date, tz) {
  const timeZone = isValidTimeZone(tz) ? tz : 'UTC';
  const h = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(date);
  return parseInt(h, 10) % 24;
}

const toUtcDays = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** Whole calendar days from key `a` to key `b` (b - a). */
export const dayDiff = (a, b) => toUtcDays(b) - toUtcDays(a);

/** The key `n` days before `key`. */
export function addDays(key, n) {
  const d = new Date(toUtcDays(key) * 86_400_000 + n * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/** Monday-based week start key for a day key. */
export function weekStart(key) {
  const dow = (new Date(toUtcDays(key) * 86_400_000).getUTCDay() + 6) % 7; // Mon=0
  return addDays(key, -dow);
}

/**
 * The streak to DISPLAY. The stored streak only changes when you practise, so it
 * would otherwise keep showing "12 days" long after you stopped. It stays valid
 * through today and yesterday (you can still extend it), otherwise it is 0.
 */
export function effectiveStreak(gamification, now = new Date(), tz) {
  const last = gamification?.lastPracticeDate;
  if (!last) return 0;
  const diff = dayDiff(dayKey(new Date(last), tz), dayKey(now, tz));
  return diff <= 1 ? gamification.streak || 0 : 0;
}
