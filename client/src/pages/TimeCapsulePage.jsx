import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Calendar, BookOpen, Star, Flame, Timer, ArrowRight, TrendingUp, TrendingDown } from 'lucide-react';
import api, { errorMessage } from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { DifficultyBadge } from '../components/media/YogaPoseCard';

const PAGE_SIZE = 20;

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'started', label: 'In progress' },
  { value: 'abandoned', label: 'Abandoned' },
];

const STATUS_STYLES = {
  completed: 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300',
  started: 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300',
  abandoned: 'bg-surface-100 text-muted dark:bg-dark-800',
};
const STATUS_LABELS = { completed: 'Completed', started: 'In progress', abandoned: 'Abandoned' };

const MOOD_METRICS = [
  { key: 'mood', label: 'Mood', higherIsBetter: true },
  { key: 'stress', label: 'Stress', higherIsBetter: false },
  { key: 'energy', label: 'Energy', higherIsBetter: true },
  { key: 'focus', label: 'Focus', higherIsBetter: true },
];

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function formatDay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
}

function MoodChange({ before, after, higherIsBetter, label }) {
  const b = num(before);
  const a = num(after);
  if (b == null) return null;
  const delta = a == null ? 0 : a - b;
  const improved = a != null && (higherIsBetter ? delta > 0 : delta < 0);
  const worse = a != null && (higherIsBetter ? delta < 0 : delta > 0);
  const Icon = improved ? TrendingUp : worse ? TrendingDown : null;
  return (
    <div className="text-center">
      <div className="mb-0.5 text-subtle">{label}</div>
      <div className="inline-flex items-center gap-1 text-body">
        <span>{b}</span>
        <span aria-hidden="true">→</span>
        <span>{a ?? '–'}</span>
        {Icon && (
          <Icon
            className={`h-3 w-3 ${improved ? 'text-primary-600 dark:text-primary-300' : 'text-amber-600 dark:text-amber-400'}`}
            aria-label={improved ? 'improved' : 'worsened'}
          />
        )}
      </div>
    </div>
  );
}

function SessionCard({ s }) {
  const title = s.session?.title || 'Yoga session';
  const minutes = s.actualDuration ? Math.max(1, Math.round(s.actualDuration / 60)) : null;
  const rating = Math.min(5, Math.max(0, Math.round(num(s.rating) ?? 0)));
  const hasMood = s.moodBefore && MOOD_METRICS.some((m) => num(s.moodBefore?.[m.key]) != null);

  return (
    <Card padding="sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-body">{title}</h4>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
            {s.session?.type && <span className="capitalize">{s.session.type}</span>}
            {minutes != null && (
              <span className="inline-flex items-center gap-1">
                <Timer className="h-3 w-3" aria-hidden="true" />
                {minutes} min
              </span>
            )}
            {rating > 0 && (
              <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Rated ${rating} out of 5`}>
                {Array.from({ length: rating }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-accent-400 text-accent-400" aria-hidden="true" />
                ))}
              </span>
            )}
            <DifficultyBadge level={s.session?.difficulty} />
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold ${STATUS_STYLES[s.status] || STATUS_STYLES.abandoned}`}>
          {STATUS_LABELS[s.status] || s.status}
        </span>
      </div>

      {num(s.xpEarned) > 0 && (
        <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-accent-700 dark:text-accent-300">
          +{s.xpEarned} XP
        </div>
      )}

      {hasMood && (
        <div className="mt-3 border-t border-app pt-3">
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            {MOOD_METRICS.map((m) => (
              <MoodChange
                key={m.key}
                label={m.label}
                higherIsBetter={m.higherIsBetter}
                before={s.moodBefore?.[m.key]}
                after={s.moodAfter?.[m.key]}
              />
            ))}
          </div>
        </div>
      )}

      {s.journalNote && (
        <div className="mt-3 flex items-start gap-2 border-t border-app pt-3">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle" aria-hidden="true" />
          <p className="text-xs italic leading-relaxed text-muted">“{s.journalNote}”</p>
        </div>
      )}
    </Card>
  );
}

export default function TimeCapsulePage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [everHadSessions, setEverHadSessions] = useState(false);

  // Ignore responses from superseded requests (fast filter changes, unmount).
  const latest = useRef(0);

  const load = useCallback(
    async (nextPage = 1) => {
      const id = ++latest.current;
      nextPage === 1 ? setLoading(true) : setLoadingMore(true);
      setError(null);
      try {
        const params = { limit: PAGE_SIZE, page: nextPage };
        if (status !== 'all') params.status = status;
        const { data } = await api.get('/api/sessions/history', { params });
        if (id !== latest.current) return;

        const rows = Array.isArray(data?.data) ? data.data.filter(Boolean) : [];
        setItems((prev) => (nextPage === 1 ? rows : [...prev, ...rows]));
        setPage(nextPage);
        setPages(data?.pagination?.pages || 1);
        if (data?.summary) setSummary(data.summary);
        if (status === 'all' && (data?.pagination?.total || 0) > 0) setEverHadSessions(true);
        if (status === 'all' && !(data?.pagination?.total > 0)) setEverHadSessions(false);
      } catch (err) {
        if (id !== latest.current) return;
        setError(errorMessage(err, 'We could not load your time capsule.'));
      } finally {
        if (id === latest.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [status]
  );

  useEffect(() => {
    load(1);
    return () => {
      latest.current++;
    };
  }, [load]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const s of items) {
      const key = formatDay(s.createdAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return [...map.entries()];
  }, [items]);

  const stats = [
    { icon: Flame, label: 'Sessions completed', value: summary?.completed ?? 0 },
    { icon: Timer, label: 'Minutes practised', value: summary?.minutes ?? 0 },
    { icon: Star, label: 'Average rating', value: summary?.avgRating ?? '—' },
  ];

  const header = (
    <header className="enter">
      <p className="eyebrow mb-2">Your journey</p>
      <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">Yoga Time Capsule</h1>
      <p className="mt-1.5 text-sm text-muted">Your practice history, one session at a time.</p>
    </header>
  );

  if (loading && !items.length && !summary) {
    return (
      <div className="space-y-6">
        {header}
        <Spinner />
      </div>
    );
  }

  if (error && !items.length) {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState title="We couldn't load your time capsule" message={error} onRetry={() => load(1)} />
      </div>
    );
  }

  if (!everHadSessions && status === 'all' && !items.length) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState
          icon={Clock}
          title="Your time capsule is empty"
          message="Complete a yoga session and it will be kept here as a snapshot of your journey."
          action={
            <Button as={Link} to="/dashboard" variant="secondary" size="sm" icon={ArrowRight} iconPosition="right">
              Start your first session
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <div className="enter enter-1 grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <Card key={label} padding="sm">
            <div className="flex flex-col items-center gap-1 text-center sm:flex-row sm:gap-3 sm:text-left">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xl font-semibold leading-tight text-body">{value}</div>
                <div className="text-[0.6875rem] leading-tight text-subtle sm:text-xs">{label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter sessions">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={status === f.value}
            onClick={() => setStatus(f.value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              status === f.value
                ? 'bg-primary-600 text-white dark:bg-primary-300 dark:text-dark-950'
                : 'border border-app text-muted hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : grouped.length === 0 ? (
        <EmptyState icon={Clock} title="No matching sessions" message="Try a different filter to see more of your history." />
      ) : (
        <div className="relative">
          <div className="absolute bottom-0 left-[0.9375rem] top-1 w-px bg-surface-300 dark:bg-dark-600" aria-hidden="true" />
          <ol className="space-y-8">
            {grouped.map(([day, daySessions]) => (
              <li key={day} className="relative pl-10">
                <span className="absolute left-2.5 top-1 h-3 w-3 rounded-full border-2 border-white bg-primary-500 dark:border-dark-900" aria-hidden="true" />
                <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <Calendar className="h-4 w-4 text-primary-500" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-body">{day}</h3>
                  <span className="text-xs text-subtle">
                    ({daySessions.length} {daySessions.length === 1 ? 'session' : 'sessions'})
                  </span>
                </div>
                <div className="space-y-3">
                  {daySessions.map((s) => (
                    <SessionCard key={s._id} s={s} />
                  ))}
                </div>
              </li>
            ))}
          </ol>

          {page < pages && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" loading={loadingMore} onClick={() => load(page + 1)}>
                Load earlier sessions
              </Button>
            </div>
          )}
          {error && <p role="alert" className="mt-4 text-center text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}
