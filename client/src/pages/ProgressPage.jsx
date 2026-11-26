import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, TrendingUp, Calendar, Target, Flame, Info } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import api from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { useTheme } from '../hooks/useTheme';

/* Brand-aligned series colours, with a dark-mode set that keeps contrast
   against the near-black panel. */
const SERIES = {
  light: { primary: '#4c5a40', accent: '#8b6c3c', violet: '#5c4b7d', sky: '#356a7d' },
  dark: { primary: '#a6bb99', accent: '#e8c385', violet: '#b1a0d4', sky: '#84c4d8' },
};

const PIE_COLORS = {
  light: ['#57684a', '#ad8a4c', '#3f7d93', '#8f9b7c', '#c9a96e', '#6d5b8f'],
  dark: ['#a6bb99', '#e8c385', '#84c4d8', '#c8d7bf', '#f2ddb2', '#b1a0d4'],
};

/** Themed tooltip — the Recharts default renders white-on-white in dark mode. */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-app surface-panel px-3 py-2 shadow-elevated">
      {label && <p className="mb-1 text-xs font-medium text-body">{label}</p>}
      <ul className="space-y-0.5">
        {payload.map((entry) => (
          <li key={entry.dataKey} className="flex items-center gap-2 text-xs text-muted">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: entry.color }}
              aria-hidden="true"
            />
            <span className="capitalize">{entry.name}</span>
            <span className="ml-auto font-mono font-semibold text-body">
              {typeof entry.value === 'number' ? Math.round(entry.value * 10) / 10 : entry.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProgressPage() {
  const { isDark } = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const colors = isDark ? SERIES.dark : SERIES.light;
  const pie = isDark ? PIE_COLORS.dark : PIE_COLORS.light;
  const grid = isDark ? '#2b352b' : '#e7e2d6';
  const axis = isDark ? '#8c988a' : '#76817a';

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [progressRes, analyticsRes] = await Promise.all([
        api.get('/api/progress'),
        api.get('/api/progress/analytics?days=30'),
      ]);
      setProgress(progressRes.data.data);
      setAnalytics(analyticsRes.data.data);
    } catch {
      setError('We could not load your analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  if (!progress?.totalSessions) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No sessions yet"
        message="Finish your first practice and your trends will start showing up here."
        action={
          <Button as={Link} to="/dashboard">
            Start a session
          </Button>
        }
      />
    );
  }

  const stats = [
    { icon: Calendar, label: 'Sessions', value: progress.totalSessions },
    { icon: TrendingUp, label: 'Minutes practised', value: progress.totalMinutes ?? 0 },
    { icon: Target, label: 'Avg accuracy', value: `${progress.averageAccuracy ?? 0}%` },
    { icon: Flame, label: 'Longest streak', value: `${progress.longestStreak ?? 0}d` },
  ];

  const axisProps = {
    tick: { fontSize: 11, fill: axis },
    tickLine: false,
    axisLine: { stroke: grid },
  };

  return (
    <div className="space-y-6 lg:space-y-8">
      <header>
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">Your progress</h1>
        <p className="mt-1.5 text-sm text-muted">How your practice has moved over the last 30 days.</p>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <Card key={label} padding="sm">
            <Icon className="mb-2 h-4 w-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
            <div className="truncate text-xl font-semibold text-body">{value}</div>
            <div className="truncate text-xs text-subtle">{label}</div>
          </Card>
        ))}
      </div>

      {/* Practice over time */}
      {analytics?.sessionsPerDay?.length > 0 && (
        <Card padding="md">
          <h2 className="mb-5 text-sm font-semibold text-body">Practice over time</h2>
          <div className="-ml-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.sessionsPerDay} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="gMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={colors.primary} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={colors.primary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="_id" {...axisProps} />
                <YAxis {...axisProps} width={36} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: grid }} />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes"
                  stroke={colors.primary}
                  fill="url(#gMinutes)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Mood trends */}
      {analytics?.moodTrends?.length > 0 && (
        <Card padding="md">
          <h2 className="mb-5 text-sm font-semibold text-body">Mood trends</h2>
          <div className="-ml-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.moodTrends} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="_id" {...axisProps} />
                <YAxis domain={[1, 10]} {...axisProps} width={36} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: grid }} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, color: axis, paddingTop: 8 }}
                />
                <Area type="monotone" dataKey="avgMood" name="Mood" stroke={colors.primary} fill={colors.primary} fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="avgStress" name="Stress" stroke={colors.accent} fill={colors.accent} fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="avgEnergy" name="Energy" stroke={colors.sky} fill={colors.sky} fillOpacity={0.08} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs italic leading-relaxed text-subtle">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Self-reported values, not medical assessments.
          </p>
        </Card>
      )}

      {/* Session types */}
      {analytics?.typeDistribution?.length > 0 && (
        <Card padding="md">
          <h2 className="mb-5 text-sm font-semibold text-body">Session types</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.typeDistribution}
                  dataKey="count"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                >
                  {analytics.typeDistribution.map((entry, i) => (
                    <Cell key={entry._id} fill={pie[i % pie.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
            {analytics.typeDistribution.map((item, i) => (
              <li key={item._id} className="flex items-center gap-1.5 text-xs">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: pie[i % pie.length] }}
                  aria-hidden="true"
                />
                <span className="capitalize text-muted">{item._id}</span>
                <span className="font-mono text-subtle">{item.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
