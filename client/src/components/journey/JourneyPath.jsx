import { useState } from 'react';
import { Mountain, Waves, Landmark, Leaf, Flower2, Lock, Check, ChevronDown, MapPin, Wind, BookOpen, Lightbulb, RotateCcw } from 'lucide-react';
import { stageTheme, describeRemaining } from '../../utils/journeyUi';

const ICONS = { mountain: Mountain, waves: Waves, landmark: Landmark, leaf: Leaf, flower: Flower2 };

function Detail({ stage }) {
  return (
    <div className="space-y-5 border-t border-app px-4 pb-5 pt-4 sm:px-5">
      {stage.culturalInfo && (
        <p className="flex gap-2.5 text-sm leading-relaxed text-muted">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
          <span>{stage.culturalInfo}</span>
        </p>
      )}
      {stage.educationalContent?.length > 0 && (
        <div>
          <h4 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-subtle"><BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Learn</h4>
          <div className="space-y-2.5">
            {stage.educationalContent.map((c) => (
              <div key={c.title} className="rounded-xl bg-surface-50 p-3.5 dark:bg-dark-800/60">
                <p className="text-sm font-semibold text-body">{c.title}</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{c.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {stage.breathingExercises?.length > 0 && (
        <div>
          <h4 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-subtle"><Wind className="h-3.5 w-3.5" aria-hidden="true" /> Breathing practice</h4>
          {stage.breathingExercises.map((ex) => (
            <div key={ex.name} className="rounded-xl border border-app p-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold text-body">{ex.name}</p>
                {ex.duration && <span className="shrink-0 text-xs text-subtle">{ex.duration} min</span>}
              </div>
              <p className="mt-0.5 text-[0.8125rem] text-muted">{ex.description}</p>
              {ex.instructions?.length > 0 && (
                <ol className="mt-2.5 space-y-1.5 text-[0.8125rem] text-muted">
                  {ex.instructions.map((step, i) => (
                    <li key={i} className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[0.6875rem] font-semibold text-primary-800 dark:bg-primary-500/20 dark:text-primary-200">{i + 1}</span><span className="pt-px">{step}</span></li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StageCard({ stage, index, isLast, open, onToggle }) {
  const theme = stageTheme(stage, index);
  const Icon = ICONS[theme.icon] || MapPin;
  const locked = stage.status === 'locked';
  const done = stage.status === 'completed';
  const current = stage.status === 'current';
  const hasContent = !locked && (stage.culturalInfo || stage.educationalContent?.length || stage.breathingExercises?.length);
  const need = describeRemaining(stage.remaining);
  const panelId = `stage-${stage._id}`;

  return (
    <li className="relative flex gap-4 sm:gap-5">
      {/* Rail */}
      <div className="flex flex-col items-center">
        <span
          className={`relative z-[1] flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-app ring-4 ring-white dark:ring-dark-900 ${
            locked ? 'bg-surface-300 text-surface-600 dark:bg-dark-700 dark:text-dark-300' : `bg-gradient-to-br ${theme.gradient}`
          } ${current ? `ring-offset-0 ${theme.ring} !ring-8` : ''}`}
        >
          {locked ? <Lock className="h-5 w-5" aria-hidden="true" /> : done ? <Check className="h-6 w-6" aria-hidden="true" /> : <Icon className="h-6 w-6" aria-hidden="true" />}
        </span>
        {!isLast && <span className={`mt-1 w-0.5 flex-1 rounded-full ${done ? 'bg-primary-400 dark:bg-primary-500' : 'bg-surface-300 dark:bg-dark-600'}`} aria-hidden="true" />}
      </div>

      {/* Card */}
      <div className={`mb-5 min-w-0 flex-1 overflow-hidden rounded-2xl border shadow-app transition-shadow surface-panel ${current ? 'border-primary-300 shadow-elevated dark:border-primary-500/60' : 'border-app'} ${locked ? 'opacity-90' : ''}`}>
        <button
          type="button"
          onClick={hasContent ? onToggle : undefined}
          aria-expanded={hasContent ? open : undefined}
          aria-controls={hasContent ? panelId : undefined}
          disabled={!hasContent}
          className="flex w-full items-start gap-3 p-4 text-left sm:p-5 disabled:cursor-default"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-base font-semibold text-body">{stage.name}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold ${
                done ? 'bg-primary-100 text-primary-800 dark:bg-primary-500/20 dark:text-primary-200'
                : current ? 'bg-accent-100 text-accent-800 dark:bg-accent-500/20 dark:text-accent-200'
                : 'bg-surface-200 text-muted dark:bg-dark-700'
              }`}>
                {done ? 'Completed' : current ? 'You are here' : 'Locked'}
              </span>
            </span>
            {stage.region && <span className="mt-0.5 flex items-center gap-1 text-xs text-subtle"><MapPin className="h-3 w-3" aria-hidden="true" />{stage.region}</span>}
            <span className="mt-1 block text-[0.6875rem] text-subtle">
              {stage.requirements?.xp || stage.requirements?.sessions
                ? `Requires ${stage.requirements.xp.toLocaleString()} XP and ${stage.requirements.sessions} sessions`
                : 'Where every journey begins'}
            </span>
            <span className="mt-2 block text-sm leading-relaxed text-muted">{stage.description}</span>

            {current && (
              <span className="mt-4 block">
                <span className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-body">{isLast ? 'Mastering this stage' : 'Progress to the next stage'}</span>
                  <span className="font-semibold text-primary-700 dark:text-primary-300">{stage.progress}%</span>
                </span>
                <span className="block h-2 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stage.progress} aria-label={`${stage.name} progress`}>
                  <span className={`block h-full rounded-full bg-gradient-to-r ${theme.gradient} transition-[width] duration-700`} style={{ width: `${Math.max(stage.progress, 3)}%` }} />
                </span>
                {need && <span className="mt-1.5 block text-xs text-muted">{isLast ? 'Complete' : 'Next stage needs'} {need}.</span>}
              </span>
            )}
            {locked && need && (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface-100 px-2.5 py-1.5 text-xs text-muted dark:bg-dark-800">
                <Lock className="h-3 w-3" aria-hidden="true" /> Unlocks after {need}
              </span>
            )}
          </span>
          {hasContent && <ChevronDown className={`mt-1 h-5 w-5 shrink-0 text-subtle transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
        </button>
        {hasContent && open && <div id={panelId}><Detail stage={stage} /></div>}
      </div>
    </li>
  );
}

/** The road: one card per stage, with status, live progress and (once unlocked) learning content. */
export default function JourneyPath({ stages, currentId, onRestart }) {
  const [openId, setOpenId] = useState(currentId);
  return (
    <section aria-labelledby="path-heading">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="path-heading" className="text-lg font-semibold text-body">Your path</h2>
        {onRestart && (
          <button type="button" onClick={onRestart} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restart journey
          </button>
        )}
      </div>
      <ol>
        {stages.map((stage, i) => (
          <StageCard
            key={stage._id}
            stage={stage}
            index={i}
            isLast={i === stages.length - 1}
            open={openId === stage._id}
            onToggle={() => setOpenId((id) => (id === stage._id ? null : stage._id))}
          />
        ))}
      </ol>
    </section>
  );
}
