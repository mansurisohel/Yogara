import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Sprout } from 'lucide-react';
import Card from '../ui/Card';

/** "Level 2 · Intermediate" (+ " — locked" when it isn't available yet). */
export const levelLabel = (t, withLock = false) =>
  `Level ${t.level} · ${t.label}${withLock && !t.unlocked ? ' — locked' : ''}`;

/** Short requirement text: "Complete 3 more sessions to unlock Intermediate." */
export function requirementText(tier) {
  if (!tier || tier.unlocked) return '';
  const n = tier.remainingSessions;
  return `Complete ${n} more ${n === 1 ? 'session' : 'sessions'} to unlock ${tier.label}.`;
}

/**
 * The three practice levels with lock state and progress toward the next one.
 * Purely presentational: every number comes from GET /api/progression.
 */
export default function PracticeLevelsCard({ progression }) {
  if (!progression) return null;
  const { tiers, next, qualifyingSessions, currentLevel } = progression;

  return (
    <Card padding="md">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-body">Your practice level</h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800 dark:bg-primary-500/15 dark:text-primary-200">
          <Sprout className="h-3 w-3" aria-hidden="true" />
          Level {currentLevel}
        </span>
      </div>

      <ol className="space-y-3">
        {tiers.map((t) => {
          const isNext = next?.level === t.level;
          return (
            <li key={t.key} className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  t.unlocked
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300'
                    : 'bg-surface-100 text-surface-400 dark:bg-dark-800 dark:text-dark-500'
                }`}
              >
                {t.unlocked
                  ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  : <Lock className="h-4 w-4" aria-hidden="true" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm font-medium ${t.unlocked ? 'text-body' : 'text-muted'}`}>{levelLabel(t)}</p>
                  <span className="shrink-0 text-xs text-subtle">{t.unlocked ? 'Unlocked' : 'Locked'}</span>
                </div>
                {isNext && (
                  <div className="mt-1.5">
                    <div
                      className="h-2 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={t.sessionsRequired}
                      aria-valuenow={Math.min(qualifyingSessions, t.sessionsRequired)}
                      aria-label={`Progress toward ${t.label}`}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${t.percent}%` }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-primary-500"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-subtle">
                      {Math.min(qualifyingSessions, t.sessionsRequired)} / {t.sessionsRequired} sessions · {requirementText(t)}
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 border-t border-app pt-3 text-xs leading-relaxed text-subtle">
        A session counts once you've practised at least half of it.
        {!next && ' You have unlocked every level.'}
      </p>
    </Card>
  );
}
