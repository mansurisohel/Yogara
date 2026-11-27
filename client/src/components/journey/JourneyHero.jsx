import { Link } from 'react-router-dom';
import { Flame, Activity, Timer, CalendarDays, Sparkles, TrendingUp } from 'lucide-react';
import { formatMinutes } from '../../utils/time';

/** Circular XP progress around the level number. */
function LevelRing({ level, percent }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-32 w-32 shrink-0 sm:h-36 sm:w-36" role="img" aria-label={`Level ${level.level}, ${percent}% of the way to the next level`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" className="stroke-white/20" />
        <circle
          cx="60" cy="60" r={r} fill="none" strokeWidth="9" strokeLinecap="round"
          className="stroke-white transition-[stroke-dashoffset] duration-1000 ease-out"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-white/75">Level</span>
        <span className="text-4xl font-bold leading-none sm:text-[2.6rem]">{level.level}</span>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, value, label, hint }) {
  return (
    <div className="rounded-2xl bg-white/12 px-3.5 py-3 backdrop-blur-sm ring-1 ring-white/15">
      <div className="flex items-center gap-2 text-white/75">
        <Icon className="h-4 w-4" aria-hidden="true" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-1 text-xl font-semibold leading-tight text-white">{value}</p>
      {hint && <p className="mt-0.5 text-[0.6875rem] leading-tight text-white/70">{hint}</p>}
    </div>
  );
}

export default function JourneyHero({ stats, journeyPercent, currentStage }) {
  const { level } = stats;
  const next = level.nextLevel;
  const fresh = stats.sessions === 0;

  return (
    <section aria-label="Your journey summary" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800 p-5 shadow-elevated sm:p-8 dark:from-primary-800 dark:via-primary-700 dark:to-dark-800">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-400/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex items-center gap-5 sm:block">
          <LevelRing level={level} percent={level.percent} />
          <div className="sm:hidden">
            <p className="heading-display text-2xl text-white">{level.name}</p>
            <p className="mt-1 text-sm text-white/80">{stats.xp.toLocaleString()} XP</p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="eyebrow !text-white/70">Your yoga journey</p>
          <h1 className="heading-display mt-1.5 hidden text-3xl text-white sm:block lg:text-4xl">{level.name}</h1>
          <p className="mt-1 hidden text-sm text-white/85 sm:block">
            {stats.xp.toLocaleString()} XP
            {next ? ` · ${level.toNext.toLocaleString()} XP to ${next.name}` : ' · highest level reached'}
          </p>
          {next && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20 sm:max-w-md" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level.percent} aria-label="Progress to next level">
              <div className="h-full rounded-full bg-white transition-[width] duration-1000 ease-out" style={{ width: `${level.percent}%` }} />
            </div>
          )}
          <p className="mt-3 text-sm leading-relaxed text-white/90">
            {fresh
              ? 'Your path begins with a single session. Complete one to start collecting XP and unlock the road ahead.'
              : currentStage
              ? <>You are in <strong className="font-semibold text-white">{currentStage.name}</strong>, and {journeyPercent}% of the journey is behind you.</>
              : 'You have completed the whole journey. Remarkable.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/dashboard" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-primary-800 shadow-app transition-all hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {fresh ? 'Start your first session' : 'Practise today'}
            </Link>
            {stats.streakAtRisk && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-medium text-amber-100 ring-1 ring-amber-300/30">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" /> {stats.streak}-day streak ends tonight
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Flame} label="Current streak" value={`${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`} hint={`Best: ${stats.longestStreak}`} />
        <Stat icon={Activity} label="Sessions" value={stats.sessions} hint={`${stats.activeDays} active ${stats.activeDays === 1 ? 'day' : 'days'}`} />
        <Stat icon={Timer} label="Time on the mat" value={formatMinutes(stats.minutes)} />
        <Stat icon={stats.practisedToday ? TrendingUp : CalendarDays} label="Today" value={stats.practisedToday ? 'Practised' : 'Not yet'} hint={stats.practisedToday ? 'Nicely done' : 'A short session counts'} />
      </div>
    </section>
  );
}
