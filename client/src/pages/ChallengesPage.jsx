import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  CheckCircle,
  Clock,
  Target,
  Flame,
  Award,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [joining, setJoining] = useState(null);

  useEffect(() => { fetchChallenges(); }, []);

  const fetchChallenges = async () => {
    try {
      const { data } = await api.get('/api/challenges');
      setChallenges(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      setError('Failed to load challenges');
    } finally {
      setLoading(false);
    }
  };

  const joinChallenge = async (challengeId) => {
    setJoining(challengeId);
    try {
      await api.post(`/api/challenges/${challengeId}/join`);
      await fetchChallenges();
    } catch (err) {
      console.error('Failed to join challenge:', err);
    } finally {
      setJoining(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={fetchChallenges} />;
  if (!challenges.length) return (
    <EmptyState
      icon={Trophy}
      title="No challenges yet"
      message="Challenges will appear here once they're set up. Keep practicing and check back soon!"
      action={
        <Button as="a" href="/dashboard" variant="secondary" size="sm">
          Back to Dashboard
        </Button>
      }
    />
  );

  const typeConfig = {
    daily: { color: 'text-sky-600 bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300', border: 'border-sky-200 dark:border-sky-500/25' },
    weekly: { color: 'text-accent-600 bg-accent-100 dark:bg-accent-500/15 dark:text-accent-300', border: 'border-accent-200 dark:border-accent-500/25' },
    monthly: { color: 'text-violet-600 bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300', border: 'border-violet-200 dark:border-violet-500/25' },
  };

  const typeIcons = { daily: Flame, weekly: Target, monthly: Award };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">Challenges</h1>
        <p className="mt-1.5 text-sm text-muted">Push your practice further</p>
      </motion.div>

      {/* Challenge grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {challenges.map((c, i) => {
          const joined = c.userStatus;
          const completed = joined?.status === 'completed';
          const config = typeConfig[c.type] || typeConfig.daily;
          const TypeIcon = typeIcons[c.type] || Trophy;

          return (
            <motion.div
              key={c._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.4 }}
            >
              <Card padding="md" className={`h-full ${completed ? 'ring-1 ring-primary-200 dark:ring-primary-500/25' : ''}`}>
                {/* Header row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${config.color}`}>
                      <TypeIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold capitalize ${config.color}`}>
                      {c.type}
                    </span>
                  </div>
                  {completed && (
                    <span className="flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Done
                    </span>
                  )}
                </div>

                {/* Title & description */}
                <h3 className="text-base font-semibold text-body mb-1.5">{c.title}</h3>
                <p className="text-sm text-muted mb-4 leading-relaxed">{c.description}</p>

                {/* Criteria row */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted mb-4">
                  {c.criteria?.sessionsRequired > 0 && (
                    <span className="flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.criteria.sessionsRequired} sessions
                    </span>
                  )}
                  {c.criteria?.streak > 0 && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.criteria.streak} day streak
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-accent-500" aria-hidden="true" />
                    <span className="font-semibold text-accent-700 dark:text-accent-300">{c.xpReward} XP</span>
                  </span>
                </div>

                {/* Progress bar */}
                {joined && !completed && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-subtle">Progress</span>
                      <span className="font-semibold text-primary-700 dark:text-primary-300">
                        {joined.progress || 0}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-700">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${joined.progress || 0}%` }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-primary-500"
                      />
                    </div>
                  </div>
                )}

                {/* Action */}
                {!joined && (
                  <Button
                    size="sm"
                    fullWidth
                    loading={joining === c._id}
                    onClick={() => joinChallenge(c._id)}
                    icon={Trophy}
                  >
                    Join Challenge
                  </Button>
                )}
                {joined && !completed && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    In Progress
                  </span>
                )}
                {completed && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300">
                    <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Completed!
                  </span>
                )}
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
