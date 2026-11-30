import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout, Footprints, Target, Award, Trophy, Crown, Flame, Timer, Lock, Check, ArrowRight, Star, Camera,
} from 'lucide-react';
import { buildHeatmap, monthLabels } from '../../utils/journeyUi';
import { timeAgo, formatMinutes } from '../../utils/time';
import BadgeIcon from '../ui/BadgeIcon';

const MILESTONE_ICONS = { sprout: Sprout, footprints: Footprints, target: Target, award: Award, trophy: Trophy, crown: Crown, flame: Flame, timer: Timer };
const CELL = ['bg-surface-200 dark:bg-dark-700', 'bg-primary-200 dark:bg-primary-900', 'bg-primary-300 dark:bg-primary-700', 'bg-primary-500 dark:bg-primary-500', 'bg-primary-700 dark:bg-primary-300'];
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

const dateLabel = (key) => new Date(`${key}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

function Panel({ title, subtitle, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-app p-5 shadow-app surface-panel sm:p-6 ${className}`}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-body">{title}</h2>
        {subtitle && <span className="text-xs text-subtle">{subtitle}</span>}
      </div>
      {children}
    </section>
  );
}

/* ----------------------------- Activity heatmap ---------------------------- */
export function ActivityHeatmap({ days }) {
  const cols = useMemo(() => buildHeatmap(days), [days]);
  const months = useMemo(() => monthLabels(cols), [cols]);
  const active = days.filter((d) => d.sessions > 0).length;
  const total = days.reduce((a, d) => a + d.minutes, 0);

  return (
    <Panel title="Practice activity" subtitle={`${active} active ${active === 1 ? 'day' : 'days'} · ${formatMinutes(total)} in 12 weeks`}>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-2" role="img" aria-label={`Practice activity over the last 12 weeks: ${active} active days`}>
          <div className="flex flex-col gap-[3px] pt-[1.1rem] pr-1 text-[0.625rem] text-subtle" aria-hidden="true">
            {WEEKDAYS.map((d, i) => <span key={i} className="flex h-[0.8125rem] items-center sm:h-3.5">{d}</span>)}
          </div>
          <div>
            <div className="mb-1 flex gap-[3px] text-[0.625rem] text-subtle" aria-hidden="true">
              {months.map((m, i) => <span key={i} className="w-[0.8125rem] overflow-visible whitespace-nowrap sm:w-3.5">{m}</span>)}
            </div>
            <div className="flex gap-[3px]">
              {cols.map((c, ci) => (
                <div key={ci} className="flex flex-col gap-[3px]">
                  {c.cells.map((cell, ri) =>
                    cell ? (
                      <span
                        key={cell.date}
                        title={`${dateLabel(cell.date)}: ${cell.sessions ? `${cell.minutes} min, ${cell.sessions} ${cell.sessions === 1 ? 'session' : 'sessions'}` : 'no practice'}`}
                        className={`h-[0.8125rem] w-[0.8125rem] rounded-[3px] sm:h-3.5 sm:w-3.5 ${CELL[cell.level]}`}
                      />
                    ) : (
                      <span key={`e${ri}`} className="h-[0.8125rem] w-[0.8125rem] sm:h-3.5 sm:w-3.5" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[0.6875rem] text-subtle" aria-hidden="true">
        Less {CELL.map((c, i) => <span key={i} className={`h-3 w-3 rounded-[3px] ${c}`} />)} More
      </div>
    </Panel>
  );
}

/* ------------------------------- Weekly bars ------------------------------- */
export function WeeklyBars({ weeks }) {
  const max = Math.max(30, ...weeks.map((w) => w.minutes));
  const best = Math.max(...weeks.map((w) => w.minutes));
  return (
    <Panel title="Minutes per week" subtitle="Last 8 weeks">
      <div className="flex h-36 items-end gap-2 sm:gap-3" role="img" aria-label={`Minutes practised per week: ${weeks.map((w) => w.minutes).join(', ')}`}>
        {weeks.map((w, i) => {
          const isNow = i === weeks.length - 1;
          const h = w.minutes > 0 ? Math.max(8, Math.round((w.minutes / max) * 100)) : 3;
          return (
            <div key={w.start} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`text-[0.6875rem] font-medium ${w.minutes === best && best > 0 ? 'text-primary-700 dark:text-primary-300' : 'text-subtle'}`}>{w.minutes || ''}</span>
              <div title={`${w.minutes} min · ${w.sessions} sessions`} className={`w-full max-w-9 rounded-t-lg transition-all duration-700 ${w.minutes > 0 ? (isNow ? 'bg-primary-600 dark:bg-primary-300' : 'bg-primary-300 dark:bg-primary-600') : 'bg-surface-200 dark:bg-dark-700'}`} style={{ height: `${h}%` }} />
              <span className={`text-[0.625rem] ${isNow ? 'font-semibold text-body' : 'text-subtle'}`}>{isNow ? 'Now' : new Date(`${w.start}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* -------------------------------- Milestones ------------------------------- */
export function Milestones({ milestones }) {
  const done = milestones.filter((m) => m.achieved).length;
  return (
    <Panel title="Milestones" subtitle={`${done} of ${milestones.length} reached`}>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map((m) => {
          const Icon = MILESTONE_ICONS[m.icon] || Star;
          const pct = Math.round((m.current / m.target) * 100);
          return (
            <li key={m.id} className={`rounded-xl border p-3.5 ${m.achieved ? 'border-primary-200 bg-primary-50/60 dark:border-primary-500/30 dark:bg-primary-500/10' : 'border-app'}`}>
              <div className="flex items-start gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${m.achieved ? 'bg-primary-600 text-white dark:bg-primary-300 dark:text-dark-950' : 'bg-surface-200 text-subtle dark:bg-dark-700'}`}>
                  {m.achieved ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Icon className="h-[18px] w-[18px]" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-body">{m.title}</p>
                  <p className="text-xs text-muted">{m.description}</p>
                  {!m.achieved && (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700" role="progressbar" aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={m.current} aria-label={m.title}>
                        <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                      <p className="mt-1 text-[0.6875rem] text-subtle">{m.current} / {m.target}</p>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/* ---------------------------------- Badges --------------------------------- */
export function Badges({ badges }) {
  if (!badges.length) return null;
  const earned = badges.filter((b) => b.earned).length;
  return (
    <Panel title="Badges" subtitle={`${earned} of ${badges.length} earned`}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {badges.map((b) => (
          <li key={b._id} className={`flex flex-col items-center rounded-xl border p-4 text-center ${b.earned ? 'border-accent-200 bg-accent-50/60 dark:border-accent-500/30 dark:bg-accent-500/10' : 'border-app'}`}>
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${b.earned ? 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300' : 'bg-surface-200 dark:bg-dark-700'}`}>
              {b.earned ? <BadgeIcon name={b.icon} className="h-7 w-7" /> : <Lock className="h-5 w-5 text-subtle" aria-hidden="true" />}
            </span>
            <p className={`mt-2.5 text-sm font-semibold ${b.earned ? 'text-body' : 'text-muted'}`}>{b.name}</p>
            <p className="mt-0.5 text-xs leading-snug text-subtle">{b.description}</p>
            {!b.earned && !b.automatic && <p className="mt-2 inline-flex items-center gap-1 text-[0.6875rem] text-subtle"><Camera className="h-3 w-3" aria-hidden="true" /> Earned in camera practice</p>}
            <span className="sr-only">{b.earned ? 'Earned' : 'Not yet earned'}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ------------------------------- Level roadmap ------------------------------ */
export function LevelRoadmap({ levels, current }) {
  return (
    <Panel title="Level roadmap" subtitle={`Level ${current} of ${levels.length}`}>
      <ol className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {levels.map((l) => {
          const here = l.level === current;
          return (
            <li key={l.level} aria-current={here ? 'step' : undefined} className={`flex w-[5.5rem] shrink-0 flex-col items-center rounded-xl border px-2 py-3 text-center ${here ? 'border-primary-400 bg-primary-50 dark:border-primary-400/60 dark:bg-primary-500/10' : l.reached ? 'border-app bg-surface-50 dark:bg-dark-800/60' : 'border-dashed border-app opacity-70'}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${l.reached ? 'bg-primary-600 text-white dark:bg-primary-300 dark:text-dark-950' : 'bg-surface-200 text-subtle dark:bg-dark-700'}`}>{l.level}</span>
              <span className="mt-1.5 text-xs font-semibold text-body">{l.name}</span>
              <span className="text-[0.625rem] text-subtle">{l.xpRequired.toLocaleString()} XP</span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

/* ------------------------------ Recent practice ----------------------------- */
export function RecentPractice({ recent }) {
  return (
    <Panel title="Recent practice" subtitle={recent.length ? undefined : ''}>
      {recent.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">Your completed sessions will appear here.</p>
      ) : (
        <ul className="divide-y divide-surface-200 dark:divide-dark-700">
          {recent.map((r) => (
            <li key={r._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"><Check className="h-4 w-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-body">{r.title}</span>
                <span className="block text-xs text-subtle">{r.minutes} min{r.type ? ` · ${r.type}` : ''} · {timeAgo(r.completedAt)}</span>
              </span>
              {r.xp > 0 && <span className="shrink-0 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-800 dark:bg-accent-500/15 dark:text-accent-200">+{r.xp} XP</span>}
            </li>
          ))}
        </ul>
      )}
      <Link to="/time-capsule" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300">
        Open your Time Capsule <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Panel>
  );
}
