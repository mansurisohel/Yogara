import { useId } from 'react';
import { Check, Lock } from 'lucide-react';

/** Same thresholds as the server (server/src/config/constants.js). */
export const LEVELS = [
  { level: 1, name: 'Seedling', xp: 0 }, { level: 2, name: 'Sprout', xp: 100 },
  { level: 3, name: 'Sapling', xp: 300 }, { level: 4, name: 'Bloom', xp: 600 },
  { level: 5, name: 'Blossom', xp: 1000 }, { level: 6, name: 'Tree', xp: 1500 },
  { level: 7, name: 'Grove', xp: 2200 }, { level: 8, name: 'Forest', xp: 3000 },
  { level: 9, name: 'Mountain', xp: 4000 }, { level: 10, name: 'Summit', xp: 5500 },
  { level: 11, name: 'Sky', xp: 7500 }, { level: 12, name: 'Cosmos', xp: 10000 },
];

/** Where the person is on the level ladder, derived from XP. */
export function levelProgress(xp = 0, level = 1) {
  const current = LEVELS.find((l) => l.level === level) || LEVELS[0];
  const next = LEVELS.find((l) => l.level === current.level + 1);
  if (!next) return { current, next: null, percent: 100, toNext: 0 };
  const span = next.xp - current.xp;
  const into = Math.max(0, xp - current.xp);
  return { current, next, percent: Math.min(100, Math.round((into / span) * 100)), toNext: Math.max(0, next.xp - xp) };
}

/** A titled section card with an optional description and footer. */
export function Section({ title, description, children, footer, tone = 'default', id }) {
  const danger = tone === 'danger';
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={`overflow-hidden rounded-2xl border shadow-app ${
        danger ? 'border-red-200 dark:border-red-500/30' : 'border-app'
      } surface-panel`}
    >
      <div className="p-5 sm:p-6">
        <h2 id={id ? `${id}-title` : undefined} className={`text-base font-semibold ${danger ? 'text-red-700 dark:text-red-300' : 'text-body'}`}>
          {title}
        </h2>
        {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
        <div className="mt-5">{children}</div>
      </div>
      {footer && <div className="border-t border-app bg-surface-50 px-5 py-3.5 dark:bg-dark-800/50 sm:px-6">{footer}</div>}
    </section>
  );
}

/** Label + control wrapper with consistent spacing. */
export function Field({ label, hint, children, htmlFor }) {
  return (
    <div>
      {label &&
        (htmlFor ? (
          <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-body">{label}</label>
        ) : (
          <span className="mb-1.5 block text-sm font-medium text-body">{label}</span>
        ))}
      {children}
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-subtle">{hint}</p>}
    </div>
  );
}

const chipBase = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/20';
const chipOn = 'border-primary-600 bg-primary-50 text-primary-800 dark:border-primary-400 dark:bg-primary-500/15 dark:text-primary-200';
const chipOff = 'border-app text-muted hover:border-primary-300 hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800';

/**
 * Pick one (`multiple` false) or several options as chips.
 * options: [{ value, label }]
 */
export function ChoiceChips({ label, hint, options, value, onChange, multiple = false, max }) {
  const groupId = useId();
  const selected = multiple ? value || [] : value;
  const isOn = (v) => (multiple ? selected.includes(v) : selected === v);

  const pick = (v) => {
    if (!multiple) return onChange(v);
    if (selected.includes(v)) return onChange(selected.filter((x) => x !== v));
    if (max && selected.length >= max) return;
    onChange([...selected, v]);
  };

  return (
    <Field label={label} hint={hint}>
      <div role={multiple ? 'group' : 'radiogroup'} aria-labelledby={groupId} className="flex flex-wrap gap-2">
        <span id={groupId} className="sr-only">{label}</span>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role={multiple ? undefined : 'radio'}
            aria-checked={multiple ? undefined : isOn(o.value)}
            aria-pressed={multiple ? isOn(o.value) : undefined}
            onClick={() => pick(o.value)}
            className={`${chipBase} ${isOn(o.value) ? chipOn : chipOff}`}
          >
            {multiple && isOn(o.value) && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            {o.label}
          </button>
        ))}
      </div>
    </Field>
  );
}

/** Equal-width segmented control for 2–4 short options. */
export function Segmented({ label, hint, options, value, onChange }) {
  return (
    <Field label={label} hint={hint}>
      <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-app bg-surface-100 p-1 dark:bg-dark-800">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={o.disabled || undefined}
              disabled={o.disabled}
              title={o.disabled ? o.disabledReason : undefined}
              onClick={() => !o.disabled && onChange(o.value)}
              className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/20 ${
                o.disabled ? 'cursor-not-allowed text-subtle opacity-70' : on ? 'bg-white text-primary-800 shadow-sm dark:bg-dark-600 dark:text-primary-200' : 'text-muted hover:text-body'
              }`}
            >
              {o.disabled && <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />}
              {o.label}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

export const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-app surface-panel bg-no-repeat pl-4 pr-10 text-sm text-body transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15 disabled:opacity-60';
export const selectChevron = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239c9382' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
  backgroundPosition: 'right 0.9rem center',
  backgroundSize: '1rem',
};

export function StatTile({ icon: Icon, label, value, suffix }) {
  return (
    <div className="rounded-xl border border-app bg-surface-50 p-3.5 dark:bg-dark-800/50">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="text-xl font-semibold leading-none text-body">
        {value}
        {suffix && <span className="ml-1 text-xs font-medium text-subtle">{suffix}</span>}
      </div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}

export function Avatar({ name = '', size = 'lg' }) {
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '🙂';
  const dim = size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-10 w-10 text-sm';
  return (
    <span
      aria-hidden="true"
      className={`${dim} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-primary-700 font-semibold text-white shadow-app ring-4 ring-white dark:ring-dark-800`}
    >
      {initials}
    </span>
  );
}
