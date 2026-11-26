import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Flower2, Trophy, BarChart3, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/api/admin/stats');
        setStats(data.data);
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <Spinner />;

  const statCards = [
    { icon: Users, label: 'Total Users', value: stats?.totalUsers || 0, color: 'text-blue-500' },
    { icon: BarChart3, label: 'Total Sessions', value: stats?.totalSessions || 0, color: 'text-primary-500' },
    { icon: Flower2, label: 'Yoga Poses', value: stats?.totalPoses || 0, color: 'text-accent-500' },
    { icon: Trophy, label: 'Challenges', value: stats?.totalChallenges || 0, color: 'text-purple-500' },
  ];

  const actions = [
    { to: '/admin/users', icon: Users, title: 'Manage users', copy: 'Browse accounts, roles and activity' },
    { to: '/admin/poses', icon: Flower2, title: 'Manage poses', copy: 'Review and edit the pose library' },
    { to: '/yoga', icon: BarChart3, title: 'View public library', copy: 'See the library as members do' },
  ];

  return (
    <div>
      <header className="mb-6">
        <h1 className="heading-display text-2xl text-body sm:text-3xl">Admin overview</h1>
        <p className="mt-1.5 text-sm text-muted">Platform activity at a glance.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <Card key={label} padding="md" className="flex items-center gap-3">
            <div className={color}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-body">{value}</div>
              <div className="text-xs text-muted">{label}</div>
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 text-sm font-semibold text-body">Quick actions</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {actions.map(({ to, icon: Icon, title, copy }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center gap-3 rounded-2xl border border-app surface-panel p-4 shadow-app transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-500/15 dark:text-primary-300 dark:group-hover:bg-primary-500 dark:group-hover:text-dark-950">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-body">{title}</span>
              <span className="block truncate text-xs text-subtle">{copy}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}
