import { useState, useRef, useEffect, useCallback, useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, User, Clock, BookOpen, Home, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

/** Avatar button + account dropdown (profile, library, log out). Shared by every signed-in header. */
export default function UserMenu({ onPhoto = false, compact = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();

  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) close(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open, close]);

  const initial = user?.name?.trim()?.[0]?.toUpperCase() || 'Y';
  const first = user?.name?.trim()?.split(/\s+/)[0] || 'Account';

  const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-body transition-colors hover:bg-surface-100 focus-visible:bg-surface-100 focus-visible:outline-none dark:hover:bg-dark-800 dark:focus-visible:bg-dark-800';

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${user?.name || 'you'}`}
        className={`flex h-10 items-center gap-2 rounded-xl pl-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${compact ? 'pr-1' : 'pr-2.5'} ${
          onPhoto ? 'hover:bg-white/15' : 'hover:bg-surface-200/70 dark:hover:bg-dark-700/70'
        }`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white dark:bg-primary-300 dark:text-dark-950">{initial}</span>
        {!compact && (
          <>
            <span className={`hidden max-w-[7rem] truncate text-sm font-medium xl:block ${onPhoto ? 'text-white' : 'text-body'}`}>{first}</span>
            <ChevronDown className={`hidden h-4 w-4 transition-transform xl:block ${open ? 'rotate-180' : ''} ${onPhoto ? 'text-white/80' : 'text-subtle'}`} aria-hidden="true" />
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-app p-1.5 shadow-elevated"
          style={{ backgroundColor: 'var(--app-panel)' }}
        >
          <div className="px-3 py-3">
            <p className="truncate text-sm font-semibold text-body">{user?.name}</p>
            <p className="truncate text-xs text-subtle">{user?.email}</p>
          </div>
          <div className="my-1 h-px bg-surface-200 dark:bg-dark-700" />
          <Link role="menuitem" to="/profile" onClick={() => close(false)} className={item}><User className="h-4 w-4 text-subtle" aria-hidden="true" /> Profile &amp; settings</Link>
          <Link role="menuitem" to="/time-capsule" onClick={() => close(false)} className={item}><Clock className="h-4 w-4 text-subtle" aria-hidden="true" /> Time Capsule</Link>
          <Link role="menuitem" to="/yoga" onClick={() => close(false)} className={item}><BookOpen className="h-4 w-4 text-subtle" aria-hidden="true" /> Yoga Library</Link>
          <Link role="menuitem" to="/" onClick={() => close(false)} className={item}><Home className="h-4 w-4 text-subtle" aria-hidden="true" /> Back to website</Link>
          <div className="my-1 h-px bg-surface-200 dark:bg-dark-700" />
          <button
            role="menuitem"
            type="button"
            onClick={async () => { close(false); await logout(); navigate('/'); }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none dark:text-red-400 dark:hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
