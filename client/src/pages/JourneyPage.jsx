import { useState, useEffect, useCallback, useRef } from 'react';
import { Map as MapIcon, RotateCcw } from 'lucide-react';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import api, { errorMessage } from '../services/api';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import JourneyHero from '../components/journey/JourneyHero';
import JourneyPath from '../components/journey/JourneyPath';
import LevelLadder from '../components/levels/LevelLadder';
import { ActivityHeatmap, WeeklyBars, Milestones, Badges, LevelRoadmap, RecentPractice } from '../components/journey/JourneyInsights';

const STALE_MS = 60_000;

function Skeleton() {
  const bar = 'animate-pulse rounded-2xl bg-surface-200 dark:bg-dark-800';
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading your journey">
      <div className={`${bar} h-72 sm:h-64`} />
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">{[0, 1, 2].map((i) => <div key={i} className={`${bar} h-36`} />)}</div>
        <div className="space-y-6"><div className={`${bar} h-48`} /><div className={`${bar} h-48`} /></div>
      </div>
    </div>
  );
}

export default function JourneyPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadedAt = useRef(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [restartError, setRestartError] = useState('');

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) { setLoading(true); setError(null); }
    try {
      const { data: res } = await api.get('/api/journey/overview', { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      setData(res.data);
      loadedAt.current = Date.now();
      setError(null);
    } catch (err) {
      if (!quiet) setError(errorMessage(err, 'We could not load your journey.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const restartJourney = async () => {
    setRestarting(true);
    setRestartError('');
    try {
      await api.post('/api/journey/reset', { confirm: true });
      setConfirmOpen(false);
      await load({ quiet: true });
    } catch (err) {
      setRestartError(errorMessage(err, 'We could not restart your journey. Please try again.'));
    } finally {
      setRestarting(false);
    }
  };

  // Coming back to the tab after a session elsewhere? Refresh quietly if the data is stale.
  useEffect(() => {
    const onVisible = () => { if (!document.hidden && Date.now() - loadedAt.current > STALE_MS) load({ quiet: true }); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  if (loading && !data) return <Skeleton />;
  if (error && !data) return <ErrorState title="We couldn't load your journey" message={error} onRetry={() => load()} />;
  if (!data?.journey?.stages?.length) {
    return (
      <EmptyState
        icon={MapIcon}
        title="Your journey is being prepared"
        message="Journey stages haven't been set up yet. Your practice is still being recorded, so check back soon."
      />
    );
  }

  const { stats, journey, milestones, badges, levels, activity, recent, practiceLevels } = data;
  const currentStage = journey.stages.find((s) => s._id === journey.currentId) || null;

  return (
    <div className="space-y-6 lg:space-y-8">
      <JourneyHero stats={stats} journeyPercent={journey.percent} currentStage={currentStage} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
        <JourneyPath stages={journey.stages} currentId={journey.currentId} onRestart={() => { setRestartError(''); setConfirmOpen(true); }} />
        <div className="min-w-0 space-y-6">
          <ActivityHeatmap days={activity.days} />
          <WeeklyBars weeks={activity.weeks} />
          <RecentPractice recent={recent} />
        </div>
      </div>

      {practiceLevels?.tiers && (
        <section aria-labelledby="levels-heading" className="rounded-2xl border border-app p-5 shadow-app surface-panel sm:p-6">
          <h2 id="levels-heading" className="text-base font-semibold text-body">Practice levels</h2>
          <p className="mb-4 mt-1 text-sm text-muted">Each level unlocks harder poses and longer holds. You need both the sessions and the XP.</p>
          <LevelLadder progression={practiceLevels} />
        </section>
      )}

      <Milestones milestones={milestones} />
      <Badges badges={badges} />
      <LevelRoadmap levels={levels} current={stats.level.level} />

      <Modal isOpen={confirmOpen} onClose={() => !restarting && setConfirmOpen(false)} title="Restart your journey?" size="sm">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted">
            Your road begins again at <strong className="font-semibold text-body">Rishikesh</strong>. Each destination has to be earned again, in order.
            Your XP, rank, badges, practice levels and session history are all kept.
          </p>
          {restartError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{restartError}</p>}
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={restarting}>Cancel</Button>
            <Button icon={RotateCcw} loading={restarting} onClick={restartJourney}>Restart journey</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
