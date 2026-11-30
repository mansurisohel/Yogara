import { useState, useEffect, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BarChart3, MessageCircle, Map, Trophy,
  Clock, User, LogOut, Menu, X, ChevronLeft, BookOpen, Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ui/ThemeToggle';
import NotificationBell from '../components/notifications/NotificationBell';
import NotificationToasts from '../components/notifications/NotificationToasts';
import UserMenu from '../components/layout/UserMenu';
import YogaraLogo from '../components/brand/YogaraLogo';

// Yoga Library is intentionally not listed here: it's a public section of the
// site (reachable from the main navbar/footer at any time, logged in or not)
// rather than a dashboard-only tool, so it doesn't belong in this sidebar.
const navItems = [
  { path: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { path: '/progress', label: 'Progress', short: 'Progress', icon: BarChart3 },
  { path: '/assistant', label: 'AI Assistant', short: 'Assistant', icon: MessageCircle },
  { path: '/journey', label: 'Journey', short: 'Journey', icon: Map },
  { path: '/challenges', label: 'Challenges', short: 'Challenges', icon: Trophy },
  { path: '/time-capsule', label: 'Time Capsule', short: 'Capsule', icon: Clock },
  { path: '/profile', label: 'Profile', short: 'Profile', icon: User },
];

// Phones: the bottom bar holds the five things people use every day. Everything else
// (Challenges, Time Capsule, the Yoga Library) lives in the small menu behind the top-bar
// button, so nothing is listed twice and the bar never needs a "More" tab.
const MOBILE_TAB_PATHS = ['/dashboard', '/journey', '/assistant', '/progress', '/profile'];
const primaryMobile = MOBILE_TAB_PATHS.map((p) => navItems.find((i) => i.path === p));
const secondaryMobile = navItems.filter((i) => !MOBILE_TAB_PATHS.includes(i.path));
// Public-site sections that are useful from inside the app.
const menuExtras = [{ path: '/yoga', label: 'Yoga Library', icon: BookOpen }];

const STORAGE_KEY = 'yogara_sidebar_collapsed';

/* ---------------------------------- Sidebar ------------------------------ */
function Sidebar({ collapsed, setCollapsed }) {
  return (
    <aside
      className={`fixed left-0 top-0 z-30 hidden h-dvh flex-col border-r border-app transition-[width] duration-300 lg:flex ${
        collapsed ? 'w-20' : 'w-64'
      }`}
      style={{ backgroundColor: 'var(--app-panel)' }}
    >
      <div className="flex h-18 shrink-0 items-center justify-between gap-2 border-b border-app px-4">
        <Link to="/" aria-label="Yogara home" className="min-w-0 rounded-lg">
          {collapsed ? <YogaraLogo variant="icon" size={30} /> : <YogaraLogo variant="horizontal" size={36} />}
        </Link>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            className="shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          aria-label="Expand sidebar"
          className="mx-auto mt-3 rounded-lg p-2 text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800"
        >
          <ChevronLeft className="h-4 w-4 rotate-180" />
        </button>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-3 py-4" aria-label="Dashboard">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                  : 'text-muted hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute left-0 h-6 w-1 rounded-r-full bg-primary-600 dark:bg-primary-400"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Account, theme and notifications live in the global header; the sidebar is navigation only. */}
      <div className="shrink-0 border-t border-app px-3 py-3">
        <NavLink
          to="/yoga"
          title={collapsed ? 'Yoga Library' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800 ${collapsed ? 'justify-center' : ''}`}
        >
          <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Yoga Library</span>}
        </NavLink>
      </div>
    </aside>
  );
}

/* ------------------------------ Desktop header --------------------------- */
const titleFor = (pathname) => {
  const hit = navItems.find((i) => pathname === i.path || pathname.startsWith(`${i.path}/`));
  return hit?.label || 'Yogara';
};

function AppHeader({ pathname }) {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <header className="sticky top-0 z-30 hidden h-16 border-b border-app glass lg:block">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-4 px-8">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold leading-tight text-body">{titleFor(pathname)}</p>
        <p className="truncate text-xs leading-tight text-subtle">{today}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <Link
          to="/dashboard"
          className="mr-1 hidden h-10 items-center gap-2 rounded-xl bg-primary-600 px-4 text-sm font-semibold text-white shadow-app transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:bg-primary-300 dark:text-dark-950 dark:hover:bg-primary-200 xl:inline-flex"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          New session
        </Link>
        <ThemeToggle />
        <NotificationBell />
        <span className="mx-1 h-6 w-px bg-surface-300 dark:bg-dark-600" aria-hidden="true" />
        <UserMenu />
      </div>
      </div>
    </header>
  );
}

/* --------------------------------- Top bar ------------------------------- */
function TopBar({ onOpenMore, menuActive }) {
  return (
    <header className="sticky top-0 z-20 border-b border-app glass lg:hidden">
      {/* Same width and side padding as the page content below, so the logo lines up with the
          heading and the last icon with the right edge of the cards. */}
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link to="/" aria-label="Yogara home" className="flex h-10 shrink-0 items-center rounded-lg">
          <YogaraLogo variant="horizontal" size={34} className="sm:hidden" />
          <YogaraLogo variant="horizontal" size={38} className="hidden sm:inline-flex" />
        </Link>
        {/* Three equal 40px targets, 4px apart; -mr-2.5 pulls the last icon's glyph (not its hover
            box) onto the content's right edge. */}
        <div className="-mr-2.5 flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <NotificationBell />
          <button
            onClick={onOpenMore}
            aria-label="Open menu"
            aria-haspopup="dialog"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-surface-200/70 dark:hover:bg-dark-700/70 ${
              menuActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200' : 'text-muted hover:text-body'
            }`}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------ Mobile tab bar --------------------------- */
function MobileTabBar() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-app safe-area-inset lg:hidden"
      style={{ backgroundColor: 'var(--app-panel)' }}
      aria-label="Primary"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {primaryMobile.map(({ path, short, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[0.6875rem] font-medium leading-none transition-colors ${
                isActive ? 'text-primary-700 dark:text-primary-300' : 'text-subtle active:text-body'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="tab-indicator"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-primary-600 dark:bg-primary-300"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="h-[1.375rem] w-[1.375rem]" aria-hidden="true" />
                <span className="max-w-full truncate">{short}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/* -------------------------------- Menu sheet ----------------------------- */
function MenuSheet({ open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const links = [...secondaryMobile, ...menuExtras];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-dark-950/55 backdrop-blur-sm"
          />

          {/* A short sheet: just the extras and Log out — the five main sections are already in the bottom bar. */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="absolute inset-x-0 bottom-0 max-h-[70dvh] overflow-y-auto rounded-t-3xl border-t border-app pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            style={{ backgroundColor: 'var(--app-panel)' }}
          >
            <div className="flex items-center justify-between px-5 pb-1 pt-4">
              <h2 className="text-base font-semibold text-body">More</h2>
              <button
                onClick={onClose}
                aria-label="Close menu"
                className="-mr-1.5 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="space-y-0.5 px-3 pb-2 pt-1">
              {links.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                        : 'text-body hover:bg-surface-100 dark:hover:bg-dark-800'
                    }`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}

              <div className="my-1.5 h-px bg-surface-200 dark:bg-dark-700" aria-hidden="true" />

              <button
                onClick={async () => {
                  onClose();
                  await logout();
                  navigate('/');
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                Log out
              </button>
            </nav>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------- Layout -------------------------------- */
export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMenu = useCallback(() => setMoreOpen(false), []);
  const { pathname } = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    setMoreOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const menuActive = [...secondaryMobile, ...menuExtras].some((i) => pathname === i.path || pathname.startsWith(`${i.path}/`));

  return (
    <div className="min-h-dvh surface-page">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <TopBar onOpenMore={() => setMoreOpen(true)} menuActive={menuActive} />

      <div className={`transition-[margin] duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <AppHeader pathname={pathname} />
        <main className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      <NotificationToasts />

      <MobileTabBar />
      <MenuSheet open={moreOpen} onClose={closeMenu} />
    </div>
  );
}
