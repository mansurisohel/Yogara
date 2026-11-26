import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BarChart3, MessageCircle, Map, Trophy,
  Clock, User, LogOut, Menu, X, ChevronLeft, MoreHorizontal, BookOpen, Sparkles,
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

// The four that live in the mobile tab bar; the rest go in the "More" sheet.
const primaryMobile = navItems.slice(0, 4);
const secondaryMobile = navItems.slice(4);

const STORAGE_KEY = 'yogara_sidebar_collapsed';

function UserChip({ collapsed }) {
  const { user } = useAuth();
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || 'Y';

  return (
    <Link
      to="/profile"
      className={`flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-100 dark:hover:bg-dark-800 ${
        collapsed ? 'justify-center' : ''
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white dark:bg-primary-300 dark:text-dark-950">
        {initial}
      </span>
      {!collapsed && (
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-body">{user?.name || 'Yogi'}</span>
          <span className="block truncate text-xs text-subtle">{user?.email}</span>
        </span>
      )}
    </Link>
  );
}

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
          <span className="flex items-center gap-2">
            <YogaraLogo variant="icon" size={collapsed ? 30 : 34} />
            {!collapsed && (
              <span className="heading-display text-lg font-semibold leading-none tracking-tight text-body">
                Yogara
              </span>
            )}
          </span>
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
    <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-app px-6 glass lg:flex xl:px-8">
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
    </header>
  );
}

/* --------------------------------- Top bar ------------------------------- */
function TopBar({ onOpenMore }) {
  return (
    <header className="sticky top-0 z-20 border-b border-app glass lg:hidden">
      <div className="flex h-14 items-center justify-between gap-3 px-4">
        <Link to="/" aria-label="Yogara home" className="rounded-lg">
          <span className="flex items-center gap-2">
            <YogaraLogo variant="icon" size={30} />
            <span className="heading-display text-base font-semibold leading-none tracking-tight text-body">
              Yogara
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-0.5">
          <ThemeToggle />
          <NotificationBell />
          <button
            onClick={onOpenMore}
            aria-label="Open menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-body transition-colors hover:bg-surface-200/70 dark:hover:bg-dark-700/70"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------ Mobile tab bar --------------------------- */
function MobileTabBar({ onOpenMore, moreActive }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-app safe-area-inset lg:hidden"
      style={{ backgroundColor: 'var(--app-panel)' }}
      aria-label="Primary"
    >
      <div className="grid grid-cols-5">
        {primaryMobile.map(({ path, short, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-[0.625rem] font-medium transition-colors ${
                isActive ? 'text-primary-700 dark:text-primary-300' : 'text-subtle'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {isActive && (
                    <motion.span
                      layoutId="tab-dot"
                      className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-500"
                    />
                  )}
                </span>
                <span className="truncate px-1">{short}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          onClick={onOpenMore}
          className={`flex flex-col items-center gap-1 py-2.5 text-[0.625rem] font-medium transition-colors ${
            moreActive ? 'text-primary-700 dark:text-primary-300' : 'text-subtle'
          }`}
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}

/* -------------------------------- More sheet ----------------------------- */
function MoreSheet({ open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-dark-950/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-app safe-area-inset"
            style={{ backgroundColor: 'var(--app-panel)' }}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-app px-5 py-4" style={{ backgroundColor: 'var(--app-panel)' }}>
              <h2 className="text-base font-semibold text-body">Menu</h2>
              <button
                onClick={onClose}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-3 py-3">
              <UserChip />
            </div>

            <nav className="space-y-1 px-3 pb-3">
              {navItems.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                        : 'text-muted hover:bg-surface-100 dark:hover:bg-dark-800'
                    }`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}

              <button
                onClick={async () => {
                  onClose();
                  await logout();
                  navigate('/');
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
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

  const moreActive = secondaryMobile.some((i) => pathname.startsWith(i.path));

  return (
    <div className="min-h-dvh surface-page">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <TopBar onOpenMore={() => setMoreOpen(true)} />

      <div className={`transition-[margin] duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <AppHeader pathname={pathname} />
        <main className="pb-24 lg:pb-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      <NotificationToasts />

      <MobileTabBar onOpenMore={() => setMoreOpen(true)} moreActive={moreActive} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  );
}
