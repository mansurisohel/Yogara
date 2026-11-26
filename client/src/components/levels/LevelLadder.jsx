import { Lock, Check, Sprout, Leaf, Flower2 } from 'lucide-react';

const ICONS = { beginner: Sprout, intermediate: Leaf, advanced: Flower2 };

function Req({ label, p }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[0.6875rem] text-muted">
        <span>{label}</span>
        <span className="font-medium text-body">{p.current.toLocaleString()} / {p.target.toLocaleString()}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700" role="progressbar" aria-valuemin={0} aria-valuemax={p.target} aria-valuenow={p.current} aria-label={label}>
        <div className="h-full rounded-full bg-primary-500 transition-[width] duration-700 dark:bg-primary-400" style={{ width: `${Math.max(p.percent, p.current > 0 ? 4 : 0)}%` }} />
      </div>
    </div>
  );
}

function Tier({ t, compact }) {
  const Icon = ICONS[t.key] || Sprout;
  const locked = !t.unlocked;
  return (
    <li
      aria-label={`Level ${t.level}, ${t.name}: ${locked ? 'locked' : t.current ? 'current level' : 'unlocked'}`}
      className={`relative rounded-2xl border p-4 transition-colors ${
        t.current ? 'border-primary-400 bg-primary-50/70 shadow-app dark:border-primary-400/60 dark:bg-primary-500/10'
        : locked ? 'border-dashed border-app bg-surface-50/60 dark:bg-dark-800/40'
        : 'border-app surface-panel'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${locked ? 'bg-surface-200 text-subtle dark:bg-dark-700' : 'bg-primary-600 text-white dark:bg-primary-300 dark:text-dark-950'}`}>
          {locked ? <Lock className="h-[18px] w-[18px]" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className={`text-sm font-semibold ${locked ? 'text-muted' : 'text-body'}`}>Level {t.level} · {t.name}</p>
            {t.current && <span className="rounded-full bg-primary-600 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wide text-white dark:bg-primary-300 dark:text-dark-950">You are here</span>}
            {!locked && !t.current && <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-primary-700 dark:text-primary-300"><Check className="h-3 w-3" aria-hidden="true" />Unlocked</span>}
            {locked && <span className="text-[0.6875rem] font-medium text-subtle">Locked</span>}
          </div>

          {locked && (
            <div className="mt-3 space-y-2.5">
              {t.nextUp && !compact && <p className="text-xs text-muted">Complete both to unlock {t.name.toLowerCase()} sessions and poses.</p>}
              <Req label="Completed sessions" p={t.progress.sessions} />
              <Req label="XP earned" p={t.progress.xp} />
            </div>
          )}
          {!locked && !compact && t.level === 1 && <p className="mt-1 text-xs text-muted">Where every practice begins.</p>}
        </div>
      </div>
    </li>
  );
}

/** The three practice levels with lock state and live progress toward the next one. */
export default function LevelLadder({ progression, compact = false, className = '' }) {
  if (!progression?.tiers) return null;
  return <ol className={`grid gap-3 ${compact ? '' : 'md:grid-cols-3'} ${className}`}>{progression.tiers.map((t) => <Tier key={t.key} t={t} compact={compact} />)}</ol>;
}
