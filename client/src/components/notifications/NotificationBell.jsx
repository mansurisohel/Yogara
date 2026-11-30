import { useState, useRef, useEffect, useMemo, useCallback, useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, X, Trash2, BellOff, RotateCw, WifiOff } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { timeAgo, groupByDay } from '../../utils/time';
import { metaFor } from './notificationMeta';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
];

function Skeleton() {
  return (
    <ul aria-hidden="true" className="divide-y divide-surface-200 dark:divide-dark-700">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-3 px-4 py-3.5">
          <span className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-surface-200 dark:bg-dark-700" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-2/3 animate-pulse rounded bg-surface-200 dark:bg-dark-700" />
            <span className="block h-3 w-full animate-pulse rounded bg-surface-200 dark:bg-dark-700" />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Item({ n, onOpen, onRead, onRemove }) {
  const { icon: Icon, tone } = metaFor(n.type);
  const unread = !n.readAt;
  return (
    <li className={`group relative flex gap-3 px-4 py-3.5 transition-colors ${unread ? 'bg-primary-50/60 dark:bg-primary-500/[0.07]' : ''} hover:bg-surface-50 dark:hover:bg-dark-800/70`}>
      <button type="button" onClick={() => onOpen(n)} className="flex min-w-0 flex-1 gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className={`text-sm leading-snug text-body ${unread ? 'font-semibold' : 'font-medium'}`}>{n.title}</span>
            {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600 dark:bg-primary-300" aria-label="Unread" />}
          </span>
          {n.body && <span className="mt-0.5 line-clamp-2 block text-[0.8125rem] leading-relaxed text-muted">{n.body}</span>}
          <span className="mt-1.5 flex items-center gap-2 text-xs text-subtle">
            <time dateTime={new Date(n.createdAt).toISOString()}>{timeAgo(n.createdAt)}</time>
            {n.actionLabel && n.actionUrl && <span className="font-semibold text-primary-700 dark:text-primary-300">{n.actionLabel} →</span>}
          </span>
        </span>
      </button>

      {/* Row actions: always visible on touch, revealed on hover / focus on desktop */}
      <span className="flex shrink-0 flex-col gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {unread && (
          <button type="button" onClick={() => onRead(n._id)} aria-label="Mark as read" title="Mark as read" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-subtle hover:bg-surface-200 hover:text-body dark:hover:bg-dark-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={() => onRemove(n._id)} aria-label="Delete notification" title="Delete" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-subtle hover:bg-surface-200 hover:text-red-600 dark:hover:bg-dark-700">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </span>
    </li>
  );
}

/**
 * Bell + dropdown. Desktop: popover under the bell. Phones: a full-width sheet
 * directly under the header so nothing is ever cut off the screen edge.
 *
 * `onPhoto` styles the bell for the transparent public navbar over the hero image.
 */
export default function NotificationBell({ onPhoto = false, className = '' }) {
  const { items, unread, status, offline, ringKey, markRead, markAllRead, remove, clearAll, retry } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('all');
  const [ringing, setRinging] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  // Ring the bell briefly whenever something new arrives.
  useEffect(() => {
    if (!ringKey) return undefined;
    setRinging(true);
    const t = setTimeout(() => setRinging(false), 1400);
    return () => clearTimeout(t);
  }, [ringKey]);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) close(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, close]);

  const visible = useMemo(() => (tab === 'unread' ? items.filter((n) => !n.readAt) : items), [items, tab]);
  const groups = useMemo(() => groupByDay(visible), [visible]);

  const openItem = (n) => {
    markRead(n._id);
    if (n.actionUrl) { close(false); navigate(n.actionUrl); }
  };

  const badge = unread > 99 ? '99+' : String(unread);
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
          onPhoto ? 'text-white/90 hover:bg-white/15 hover:text-white' : 'text-muted hover:bg-surface-200/70 hover:text-body dark:hover:bg-dark-700/70'
        } ${open ? (onPhoto ? 'bg-white/15' : 'bg-surface-200/70 text-body dark:bg-dark-700/70') : ''}`}
      >
        <Bell className={`h-5 w-5 ${ringing ? 'bell-ring' : ''}`} aria-hidden="true" />
        {unread > 0 && (
          // A fixed 18px circle for 1 digit (width === height, so it can never squash into an oval);
          // two digits or "99+" widen into a pill of the same height. It is placed by explicit
          // offsets on the top-right corner of the bell icon, with a cut-out ring in the header's own
          // background colour (a box-shadow, so it never changes the badge's size).
          <span
            key={badge}
            aria-hidden="true"
            className={`badge-pop ${ringing ? 'badge-halo' : ''} pointer-events-none absolute left-[1.375rem] top-[0.3125rem] box-border inline-flex h-[1.125rem] items-center justify-center rounded-full bg-rose-600 text-[0.6875rem] font-bold leading-none tabular-nums text-white ${
              badge.length === 1 ? 'w-[1.125rem]' : 'min-w-[1.125rem] px-[0.3125rem]'
            }`}
            style={{ boxShadow: onPhoto ? '0 0 0 2px rgb(0 0 0 / 0.25)' : '0 0 0 2px var(--app-bg)' }}
          >
            {badge}
          </span>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">{unread > 0 ? `${unread} unread notifications` : ''}</span>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[4.25rem] z-50 flex max-h-[min(34rem,calc(100dvh-10.5rem))] flex-col overflow-hidden rounded-2xl border border-app shadow-elevated sm:max-h-[min(34rem,calc(100dvh-6rem))] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem]"
          style={{ backgroundColor: 'var(--app-panel)' }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-app px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-body">Notifications</h2>
              {unread > 0 && <span className="rounded-full bg-primary-600 px-2 py-0.5 text-[0.6875rem] font-semibold text-white dark:bg-primary-300 dark:text-dark-950">{unread} new</span>}
            </div>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unread === 0}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40 dark:text-primary-300 dark:hover:bg-primary-500/10"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
            </button>
          </div>

          <div className="flex gap-1 border-b border-app px-3 py-2" role="tablist" aria-label="Filter notifications">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${tab === t.id ? 'bg-surface-200 text-body dark:bg-dark-700' : 'text-muted hover:text-body'}`}
              >
                {t.label}{t.id === 'unread' && unread > 0 ? ` (${unread})` : ''}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {status === 'loading' && items.length === 0 ? (
              <Skeleton />
            ) : status === 'error' && items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <WifiOff className="mb-3 h-6 w-6 text-subtle" aria-hidden="true" />
                <p className="text-sm font-medium text-body">Couldn't load notifications</p>
                <p className="mt-1 text-xs text-muted">Check your connection and try again.</p>
                <button type="button" onClick={retry} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-app px-3 py-2 text-xs font-semibold text-body hover:bg-surface-100 dark:hover:bg-dark-800">
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
                  <BellOff className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-body">{tab === 'unread' ? "You're all caught up" : 'No notifications yet'}</p>
                <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-muted">
                  {tab === 'unread' ? 'Nothing new right now. Enjoy the calm.' : 'Reminders, streaks, milestones and badges will appear here.'}
                </p>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.label} aria-label={g.label}>
                  <h3 className="sticky top-0 z-[1] border-b border-app px-4 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-subtle backdrop-blur" style={{ backgroundColor: 'color-mix(in srgb, var(--app-panel) 92%, transparent)' }}>
                    {g.label}
                  </h3>
                  <ul className="divide-y divide-surface-200 dark:divide-dark-700">
                    {g.items.map((n) => <Item key={n._id} n={n} onOpen={openItem} onRead={markRead} onRemove={remove} />)}
                  </ul>
                </section>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-app px-4 py-2.5">
            {offline && items.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300"><WifiOff className="h-3.5 w-3.5" aria-hidden="true" /> Can't refresh right now</span>
            ) : (
              <Link to="/profile" onClick={() => close(false)} className="text-xs font-medium text-muted hover:text-body">Reminder settings</Link>
            )}
            <button type="button" onClick={clearAll} disabled={items.length === 0} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-red-600 disabled:pointer-events-none disabled:opacity-40">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
