/**
 * Which time-based notifications are DUE for a user right now.
 * Pure (no database): give it the clock, the user's timezone and their state.
 * Event-based notifications (badge earned, level up…) are created where the
 * event happens — see achievements.service.js.
 */
import { dayKey, hourIn, dayDiff, effectiveStreak } from '../utils/dates.js';

const REMINDER_HOUR = { morning: 8, afternoon: 13, evening: 18, night: 20, flexible: 10 };

export const TIPS = [
  { title: 'Practice tip', body: 'Focus on your breath before each pose. It anchors your awareness and improves alignment.' },
  { title: 'Wellness tip', body: 'Drink some water before and after your practice. Your muscles and joints will thank you.' },
  { title: 'Mindfulness tip', body: 'Try holding each pose for three extra breaths. The stillness is where the growth happens.' },
  { title: 'Recovery tip', body: "Don't skip the cooldown. Gentle closing stretches ease soreness and help you unwind." },
  { title: 'Consistency tip', body: 'Practise at the same time each day. A routine lowers the barrier to getting started.' },
  { title: 'Progress tip', body: 'Try one new pose each week. Gradual exploration keeps your practice fresh.' },
  { title: 'Balance tip', body: 'If a pose feels easy, slow it down. Control and awareness matter more than speed.' },
];

const firstName = (name = '') => name.trim().split(/\s+/)[0] || 'there';

/**
 * @returns {{ key, type, title, body, actionLabel?, actionUrl? }[]}
 */
export function planSmartNotifications({ now = new Date(), tz, user }) {
  const out = [];
  const today = dayKey(now, tz);
  const hour = hourIn(now, tz);
  const g = user.gamification || {};
  const lastKey = g.lastPracticeDate ? dayKey(new Date(g.lastPracticeDate), tz) : null;
  const practicedToday = lastKey === today;
  const streak = effectiveStreak(g, now, tz);
  const ageHours = user.createdAt ? (now - new Date(user.createdAt)) / 3_600_000 : Infinity;
  const remindersOn = user.preferences?.streakReminders !== false;

  // 1. Daily practice reminder — at the user's preferred time of day, once per day.
  const due = REMINDER_HOUR[user.preferredTime] ?? REMINDER_HOUR.flexible;
  if (remindersOn && !practicedToday && hour >= due && hour < 22 && ageHours >= 6) {
    const name = firstName(user.name);
    const [title, body] =
      hour < 12
        ? [`Good morning, ${name}`, 'A few minutes on the mat is a great way to start the day. Your session is ready when you are.']
        : hour < 18
        ? ['Time for an afternoon reset', 'Step away from the screen for a short, mindful flow.']
        : ['Wind down with yoga', 'End the day with a calming evening practice.'];
    out.push({ key: `reminder:${today}`, type: 'reminder', title, body, actionLabel: 'Start a session', actionUrl: '/dashboard' });
  }

  // 2. Streak at risk — evening, streak alive only because of yesterday.
  if (remindersOn && streak >= 2 && lastKey && dayDiff(lastKey, today) === 1 && hour >= 17 && hour < 24) {
    out.push({
      key: `streak-risk:${today}`,
      type: 'streak',
      title: `Keep your ${streak}-day streak alive`,
      body: "You haven't practised yet today. Even a 5-minute session counts.",
      actionLabel: 'Quick 5-minute session',
      actionUrl: '/dashboard',
    });
  }

  // 3. Come back after a break — once per lapse.
  if (lastKey && (g.totalSessions || 0) > 0 && dayDiff(lastKey, today) >= 4 && hour >= 9) {
    out.push({
      key: `comeback:${lastKey}`,
      type: 'reminder',
      title: 'Your mat is waiting',
      body: "It's been a few days. A short, gentle session is a lovely way to ease back in.",
      actionLabel: 'Ease back in',
      actionUrl: '/dashboard',
    });
  }

  // 4. A tip every third day.
  const epochDay = Math.floor(Date.UTC(...today.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) / 86_400_000);
  if (hour >= 9 && ageHours >= 24) {
    const tip = TIPS[Math.floor(epochDay / 3) % TIPS.length];
    out.push({ key: `tip:${Math.floor(epochDay / 3)}`, type: 'tip', title: tip.title, body: tip.body });
  }

  return out;
}
