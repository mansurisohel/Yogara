import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Users, Flower2, ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ui/ThemeToggle';
import YogaraLogo from '../components/brand/YogaraLogo';
import Button from '../components/ui/Button';

const adminNav = [
  { path: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { path: '/admin/users', label: 'Users', icon: Users },
  { path: '/admin/poses', label: 'Poses', icon: Flower2 },
];

export default function AdminLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (user?.role !== 'admin') {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5 surface-page">
        <div className="max-w-sm text-center">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="heading-display text-2xl text-body">Access denied</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            You need administrator privileges to view this area.
          </p>
          <Button className="mt-6" onClick={() => navigate('/dashboard')}>
            Back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh surface-page">
      <header className="sticky top-0 z-30 border-b border-app glass">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link to="/" aria-label="Yogara home" className="rounded-lg">
                <span className="flex items-center gap-2">
                  <YogaraLogo variant="icon" size={30} />
                  <span className="heading-display text-base font-semibold leading-none tracking-tight text-body">
                    Yogara
                  </span>
                </span>
              </Link>
              <span className="shrink-0 rounded-md bg-accent-100 px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-accent-800 dark:bg-accent-500/15 dark:text-accent-200">
                Admin
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/dashboard')}>
                <span className="hidden sm:inline">Back to app</span>
              </Button>
            </div>
          </div>

          <nav className="-mb-px flex gap-1 overflow-x-auto no-scrollbar" aria-label="Admin">
            {adminNav.map(({ path, label, icon: Icon, end }) => (
              <NavLink
                key={path}
                to={path}
                end={end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-primary-600 text-primary-700 dark:border-primary-400 dark:text-primary-300'
                      : 'border-transparent text-muted hover:text-body'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
