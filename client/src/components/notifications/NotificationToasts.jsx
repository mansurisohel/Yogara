import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { metaFor } from './notificationMeta';

const LIFETIME_MS = 7000;

function Toast({ toast, onClose, onAct }) {
  const { icon: Icon, tone } = metaFor(toast.type);
  const timer = useRef(null);
  const start = () => { clearTimeout(timer.current); timer.current = setTimeout(onClose, LIFETIME_MS); };
  const pause = () => clearTimeout(timer.current);
  useEffect(() => { start(); return pause; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
      className="toast-in pointer-events-auto flex gap-3 rounded-2xl border border-app p-3.5 shadow-elevated"
      style={{ backgroundColor: 'var(--app-panel)' }}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-body">{toast.title}</p>
        {toast.body && <p className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted">{toast.body}</p>}
        {toast.actionUrl && toast.actionLabel && (
          <button type="button" onClick={() => onAct(toast)} className="mt-2 text-xs font-semibold text-primary-700 hover:underline dark:text-primary-300">
            {toast.actionLabel} →
          </button>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="-mr-1 -mt-1 h-7 w-7 shrink-0 rounded-lg text-subtle hover:bg-surface-200 hover:text-body dark:hover:bg-dark-700">
        <X className="mx-auto h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Live toasts for notifications that arrive while you are using the app. */
export default function NotificationToasts() {
  const { toasts, dismissToast, markRead } = useNotifications();
  const navigate = useNavigate();
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-3 top-[4.25rem] z-[60] flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:top-20 sm:w-[22rem]" role="region" aria-label="New notifications" aria-live="polite">
      {toasts.map((t) => (
        <Toast
          key={t.id}
          toast={t}
          onClose={() => dismissToast(t.id)}
          onAct={(n) => { markRead(n._id); dismissToast(n.id); navigate(n.actionUrl); }}
        />
      ))}
    </div>
  );
}
