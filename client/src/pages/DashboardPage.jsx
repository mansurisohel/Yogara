import { useState, useEffect, useCallback } from 'react';
import BadgeIcon from '../components/ui/BadgeIcon';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play, Flame, Calendar, MessageCircle, ChevronRight, Clock,
  Sparkles, TrendingUp, BarChart3, Map, Trophy, AlertCircle,
  Lock, Sun, } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api, { errorMessage } from '../services/api';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import PracticeLevelsCard, { levelLabel, requirementText } from '../components/progression/PracticeLevelsCard';
import { useProgression, clampLevel } from '../hooks/useProgression';

const SLIDERS = [
  { key: 'mood', label: 'Mood', min: 'Low', max: 'Great' },
  { key: 'stress', label: 'Stress', min: 'Calm', max: 'High' },
  { key: 'energy', label: 'Energy', min: 'Drained', max: 'Buzzing' },
  { key: 'focus', label: 'Focus', min: 'Scattered', max: 'Sharp' },
];

const GOALS = [
  ['general_wellness', 'General wellness'], ['flexibility', 'Flexibility'],
  ['mobility', 'Mobility'], ['balance', 'Balance'], ['relaxation', 'Relaxation'],
  ['mindfulness', 'Mindfulness'], ['strength', 'Strength'], ['consistency', 'Consistency'],
];

const TIMES = [5, 10, 15, 20, 30, 45, 60];
/** Mirrors the server: 7 poses up to 10 min, 8 up to 20 min, 9 beyond (never more than 9). */
const poseCountFor = (minutes) => (minutes <= 10 ? 7 : minutes <= 20 ? 8 : 9);

const ENVIRONMENTS = [
  ['home', 'Home'], ['office', 'Office'], ['studio', 'Studio'],
  ['gym', 'Gym'], ['outdoor', 'Outdoor'], ['hotel', 'Hotel / travel'],
];

const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-app surface-panel bg-no-repeat pl-4 pr-9 text-sm text-body ' +
  'transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15';

const chevronBg = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239c9382' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
  backgroundPosition: 'right 0.85rem center',
  backgroundSize: '1rem',
};

const QUICK_LINKS = [
  { to: '/assistant', icon: MessageCircle, title: 'AI Assistant', copy: 'Ask anything about yoga' },
  { to: '/progress', icon: BarChart3, title: 'Your progress', copy: 'Trends, streaks and totals' },
  { to: '/journey', icon: Map, title: 'Your journey', copy: 'Explore the world map' },
  { to: '/challenges', icon: Trophy, title: 'Challenges', copy: 'Keep the streak alive' },
];

const DAYS_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/* ========================================================================== */

/** Mon..Sun for the current week, from real per-day data (`progress.week`). */
const emptyWeek = () => DAYS_SHORT.map((_, i) => ({ date: String(i), sessions: 0, minutes: 0, isToday: false, isFuture: false }));
const weekOf = (progress) => (Array.isArray(progress?.week) && progress.week.length === 7 ? progress.week : emptyWeek());

/** Weekly activity: bar height = minutes practised that day (nothing is faked or random). */
function WeeklyActivity({ progress }) {
  const week = weekOf(progress);
  const totalMinutes = week.reduce((a, d) => a + d.minutes, 0);
  const maxMinutes = Math.max(15, ...week.map((d) => d.minutes));

  return (
    <Card padding="md">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-body">Weekly activity</h2>
        <span className="text-xs text-subtle">{totalMinutes > 0 ? `${totalMinutes} min this week` : 'This week'}</span>
      </div>
      <div className="flex h-[4.5rem] items-end justify-between gap-1.5" role="img" aria-label={`Minutes practised each day this week: ${week.map((d, i) => `${DAYS_SHORT[i]} ${d.minutes}`).join(', ')}`}>
        {week.map((d, i) => {
          const h = d.minutes > 0 ? Math.max(14, Math.round((d.minutes / maxMinutes) * 72)) : 6;
          return (
            <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div
                title={`${d.minutes} min`}
                className={`w-full max-w-[28px] rounded-md transition-all duration-500 ${
                  d.minutes > 0 ? 'bg-primary-500 dark:bg-primary-400' : d.isFuture ? 'bg-surface-100 dark:bg-dark-800' : 'bg-surface-200 dark:bg-dark-700'
                } ${d.isToday ? 'ring-2 ring-primary-300 ring-offset-1 ring-offset-transparent dark:ring-primary-500/40' : ''}`}
                style={{ height: `${h}px` }}
              />
              <span className={`text-[0.625rem] font-medium ${d.isToday ? 'text-primary-700 dark:text-primary-300' : d.minutes > 0 ? 'text-body' : 'text-subtle'}`}>
                {DAYS_SHORT[i]}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** Current streak, with the days of this week you actually practised ticked off. */
function StreakCard({ progress }) {
  const streak = progress?.streak ?? 0;
  const week = weekOf(progress);
  const practisedToday = week.some((d) => d.isToday && d.sessions > 0);

  return (
    <Card padding="md">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">
          <Flame className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-tight text-body">{streak}</p>
          <p className="text-xs text-subtle">
            {streak === 0 ? 'Start a streak today' : streak === 1 ? 'Day streak' : 'Day streak'}
            {streak > 0 && !practisedToday ? ' · practise today to keep it' : ''}
          </p>
        </div>
      </div>
      <div className="flex gap-1.5">
        {week.map((d, i) => (
          <div key={d.date} className="flex flex-1 flex-col items-center">
            <div
              aria-label={`${DAYS_SHORT[i]}: ${d.sessions > 0 ? 'practised' : d.isFuture ? 'upcoming' : 'no practice'}`}
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.625rem] font-semibold transition-colors ${
                d.sessions > 0
                  ? 'bg-primary-600 text-white dark:bg-primary-400 dark:text-dark-950'
                  : d.isToday
                  ? 'border-2 border-dashed border-primary-400 text-primary-700 dark:text-primary-300'
                  : 'bg-surface-100 text-subtle dark:bg-dark-800'
              }`}
            >
              {DAYS_SHORT[i]}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Journey progress card */
function JourneyProgressCard() {
  const [journey, setJourney] = useState(null);

  useEffect(() => {
    api.get('/api/journey')
      .then(({ data }) => {
        const locations = Array.isArray(data.data) ? data.data : [];
        if (locations.length > 0) {
          const current = locations.find(l => l.userProgress?.status === 'unlocked') || locations[0];
          const completed = locations.filter(l => l.userProgress?.status === 'completed').length;
          setJourney({ current, completed, total: locations.length });
        }
      })
      .catch(() => {});
  }, []);

  if (!journey) return null;

  const pct = Math.round((journey.completed / journey.total) * 100);

  return (
    <Card padding="md">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-body">Your Journey</h2>
        <Link
          to="/journey"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-300"
        >
          View all
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      <div className="mb-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-body">{journey.current?.name || 'Foundation'}</span>
          <span className="font-semibold text-primary-700 dark:text-primary-300">{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full bg-primary-500"
          />
        </div>
        <p className="mt-1.5 text-xs text-subtle">
          {journey.completed} / {journey.total} locations explored
        </p>
      </div>

      <Button as={Link} to="/journey" size="sm" variant="secondary" fullWidth icon={Map}>
        Continue Journey
      </Button>
    </Card>
  );
}

/** Achievements preview — the real badges from the server (same data as the Journey page). */

function AchievementsCard() {
  const [badges, setBadges] = useState(null);

  useEffect(() => {
    api.get('/api/journey/overview')
      .then(({ data }) => setBadges(Array.isArray(data.data?.badges) ? data.data.badges : []))
      .catch(() => setBadges([]));
  }, []);

  if (!badges || badges.length === 0) return null;

  // Earned badges first, then the next ones to aim for; show four.
  const shown = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned)).slice(0, 4);
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <Card padding="md">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-body">Achievements</h2>
        <span className="text-xs text-subtle">{earnedCount} / {badges.length}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {shown.map(({ _id, icon, name, description, earned }) => {
          return (
            <div key={_id} className="flex flex-col items-center gap-1.5 text-center" title={description}>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                earned
                  ? 'bg-accent-100 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300'
                  : 'bg-surface-100 text-surface-400 dark:bg-dark-800 dark:text-dark-500'
              }`}>
                {earned ? <BadgeIcon name={icon} className="h-5 w-5" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
              </span>
              <span className={`text-[0.6rem] font-medium leading-tight ${earned ? 'text-body' : 'text-subtle'}`}>
                {name}
                <span className="sr-only">{earned ? ' (earned)' : ' (locked)'}</span>
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({
    mood: 5, stress: 5, energy: 5, focus: 5,
    goal: user?.goals?.[0] || 'general_wellness',
    time: user?.preferredDuration || 15,
    environment: user?.environment || 'home',
    difficulty: 'beginner', // raised to the saved preference once the server confirms it is unlocked
    intensity: user?.preferences?.intensity || 'moderate',
  });

  const { progression, refresh: refreshProgression } = useProgression();

  // The saved preference can be higher than what's unlocked: never preselect a locked level.
  useEffect(() => {
    if (!progression) return;
    setForm((f) => {
      const safe = clampLevel(progression, f.difficulty);
      return safe === f.difficulty ? f : { ...f, difficulty: safe };
    });
  }, [progression]);

  const fetchProgress = useCallback(async () => {
    try {
      const { data } = await api.get('/api/progress', { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      setProgress(data.data);
    } catch {
      setError('We could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Start from the saved level preference; the effect above caps it at what's unlocked.
  useEffect(() => {
    if (user?.experience) setForm((f) => (f.difficulty === 'beginner' ? { ...f, difficulty: user.experience } : f));
  }, [user?.experience]);

  useEffect(() => {
    if (user && !user.assessmentCompleted) {
      navigate('/assessment', { replace: true });
      return;
    }
    fetchProgress();
  }, [user, navigate, fetchProgress]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const { data } = await api.post('/api/sessions/generate', form);
      navigate(`/session/${data.data.session._id}`, {
        state: {
          session: data.data.session,
          reasoning: data.data.reasoning,
          moodBefore: { mood: form.mood, stress: form.stress, energy: form.energy, focus: form.focus },
        },
      });
    } catch (err) {
      if (err?.response?.data?.code === 'LEVEL_LOCKED') {
        // The server says this level isn't unlocked (stale page / edited request): re-sync and fall back.
        await refreshProgression();
        setForm((f) => ({ ...f, difficulty: 'beginner' }));
      }
      setError(errorMessage(err, 'We could not build a session just now. Please try again.'));
      setGenerating(false);
    }
  };

  if (loading) return <Spinner />;
  if (error && !progress) return <ErrorState message={error} onRetry={fetchProgress} />;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const stats = [
    { icon: Flame, label: 'Day streak', value: progress?.streak ?? 0, tone: 'text-accent-600 dark:text-accent-300 bg-accent-100 dark:bg-accent-500/15' },
    { icon: Calendar, label: 'Sessions', value: progress?.totalSessions ?? 0, tone: 'text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-500/15' },
    { icon: Clock, label: 'Minutes', value: progress?.totalMinutes ?? 0, tone: 'text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-500/15' },
    { icon: TrendingUp, label: 'XP level', value: progress?.level ?? 1, tone: 'text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-500/15' },
  ];

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Greeting */}
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">
          {greeting()}, {user?.name?.split(' ')[0] || 'friend'}
        </h1>
        <p className="mt-1.5 text-sm text-muted">Let's find the right practice for today.</p>
      </motion.header>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value, tone }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
          >
            <Card padding="sm" className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xl font-semibold leading-tight text-body">{value}</span>
                <span className="block truncate text-xs text-subtle">{label}</span>
              </span>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Session generator — Primary focus */}
      <Card padding="lg">
        <div className="mb-6 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-body">How are you feeling today?</h2>
            <p className="mt-0.5 text-sm text-muted">
              Yogara shapes your session around your answers — nothing here is permanent.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Sliders */}
          <fieldset className="space-y-5">
            <legend className="sr-only">How you feel right now</legend>
            {SLIDERS.map(({ key, label, min, max }) => (
              <div key={key}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor={`slider-${key}`} className="text-sm font-medium text-body">
                    {label}
                  </label>
                  <span className="rounded-md bg-primary-100 px-2 py-0.5 font-mono text-xs font-semibold text-primary-800 dark:bg-primary-500/15 dark:text-primary-200">
                    {form[key]}
                  </span>
                </div>
                <input
                  id={`slider-${key}`}
                  type="range"
                  min="1"
                  max="10"
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: Number(e.target.value) }))}
                />
                <div className="mt-1 flex justify-between text-xs text-subtle">
                  <span>{min}</span>
                  <span>{max}</span>
                </div>
              </div>
            ))}
          </fieldset>

          {/* Preferences */}
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="goal" className="mb-1.5 block text-sm font-medium text-body">Focus</label>
              <select
                id="goal"
                value={form.goal}
                onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
                className={selectClass}
                style={chevronBg}
              >
                {GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="time" className="mb-1.5 block text-sm font-medium text-body">Time available</label>
              <select
                id="time"
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: Number(e.target.value) }))}
                className={selectClass}
                style={chevronBg}
              >
                {TIMES.map((t) => <option key={t} value={t}>{t} minutes · {poseCountFor(t)} poses</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="difficulty" className="mb-1.5 block text-sm font-medium text-body">Practice level</label>
                <select
                  id="difficulty"
                  value={form.difficulty}
                  onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
                  className={selectClass}
                  style={chevronBg}
                  aria-describedby="difficulty-hint"
                >
                  {(progression?.tiers || [
                    { level: 1, key: 'beginner', label: 'Beginner', unlocked: true },
                    { level: 2, key: 'intermediate', label: 'Intermediate', unlocked: false },
                    { level: 3, key: 'advanced', label: 'Advanced', unlocked: false },
                  ]).map((t) => (
                    <option key={t.key} value={t.key} disabled={!t.unlocked}>{levelLabel(t, true)}</option>
                  ))}
                </select>
                <p id="difficulty-hint" className="mt-1.5 flex items-start gap-1 text-xs text-subtle">
                  {progression?.next && <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />}
                  <span>{progression?.next ? requirementText(progression.next) : 'Every level is unlocked.'}</span>
                </p>
              </div>
              <div>
                <label htmlFor="intensity" className="mb-1.5 block text-sm font-medium text-body">Intensity</label>
                <select
                  id="intensity"
                  value={form.intensity}
                  onChange={(e) => setForm((f) => ({ ...f, intensity: e.target.value }))}
                  className={selectClass}
                  style={chevronBg}
                >
                  <option value="gentle">Gentle</option>
                  <option value="moderate">Moderate</option>
                  <option value="intense">Intense</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="env" className="mb-1.5 block text-sm font-medium text-body">Where are you?</label>
              <select
                id="env"
                value={form.environment}
                onChange={(e) => setForm((f) => ({ ...f, environment: e.target.value }))}
                className={selectClass}
                style={chevronBg}
              >
                {ENVIRONMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            <Button
              fullWidth
              size="lg"
              icon={Play}
              loading={generating}
              onClick={handleGenerate}
              className="mt-auto"
            >
              {generating ? 'Building your session' : 'Generate my session'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Practice levels */}
      <PracticeLevelsCard progression={progression} />

      {/* Streak + Weekly Activity row */}
      <div className="grid gap-3 sm:grid-cols-2">
        <StreakCard progress={progress} />
        <WeeklyActivity progress={progress} />
      </div>

      {/* Journey + Achievements row */}
      <div className="grid gap-3 sm:grid-cols-2">
        <JourneyProgressCard />
        <AchievementsCard />
      </div>

      {/* Quick links */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map(({ to, icon: Icon, title, copy }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center gap-3 rounded-2xl border border-app surface-panel p-4 shadow-app transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-500/15 dark:text-primary-300 dark:group-hover:bg-primary-500 dark:group-hover:text-dark-950">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-body">{title}</span>
              <span className="block truncate text-xs text-subtle">{copy}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </div>

      {/* Recent sessions */}
      {progress?.recentSessions?.length > 0 && (
        <Card padding="none">
          <div className="flex items-center justify-between gap-4 border-b border-app px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-body">Recent sessions</h2>
            <Link
              to="/progress"
              className="inline-flex shrink-0 items-center gap-1 rounded text-sm font-medium text-primary-700 transition-colors hover:underline dark:text-primary-300"
            >
              See all
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ul className="divide-y" style={{ borderColor: 'var(--app-border)' }}>
            {progress.recentSessions.map((s) => (
              <li key={s._id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-body">{s.session?.title || 'Session'}</p>
                  <p className="mt-0.5 truncate text-xs capitalize text-subtle">
                    {s.completedAt ? new Date(s.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                    {s.session?.type && ` · ${s.session.type}`}
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-surface-100 px-2 py-1 font-mono text-xs text-muted dark:bg-dark-800">
                  {Math.round((s.actualDuration || 0) / 60)} min
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
