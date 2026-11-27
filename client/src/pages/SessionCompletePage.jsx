import { useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2, Clock, Target, Star, ArrowRight, ArrowDown, ArrowUp,
  Minus, BookOpen, Sparkles, Home, Flame, TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import { useNotifications } from '../hooks/useNotifications';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import YogaraLogo from '../components/brand/YogaraLogo';
import YogaBackground from '../components/ui/YogaBackground';

const MOOD_KEYS = [
  { key: 'mood', label: 'Mood', betterWhen: 'higher' },
  { key: 'stress', label: 'Stress', betterWhen: 'lower' },
  { key: 'energy', label: 'Energy', betterWhen: 'higher' },
  { key: 'focus', label: 'Focus', betterWhen: 'higher' },
];

const formatTime = (s) => {
  const total = Math.max(0, Math.round(s || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Shows the before → after delta, coloured by whether it moved the good way. */
function MoodDelta({ label, before, after, betterWhen }) {
  const diff = after - before;
  const improved = betterWhen === 'lower' ? diff < 0 : diff > 0;
  const Icon = diff === 0 ? Minus : diff > 0 ? ArrowUp : ArrowDown;

  const tone =
    diff === 0
      ? 'text-subtle'
      : improved
      ? 'text-primary-700 dark:text-primary-300'
      : 'text-amber-700 dark:text-amber-300';

  return (
    <li className="flex items-center justify-between gap-4 py-2.5">
      <span className="min-w-0 truncate text-sm text-muted">{label}</span>
      <span className="flex shrink-0 items-center gap-2 font-mono text-sm">
        <span className="text-subtle">{before}</span>
        <ArrowRight className="h-3 w-3 text-subtle" aria-hidden="true" />
        <span className={`font-semibold ${tone}`}>{after}</span>
        <span className={`inline-flex w-9 items-center justify-end gap-0.5 text-xs ${tone}`}>
          <Icon className="h-3 w-3" aria-hidden="true" />
          {diff !== 0 && Math.abs(diff)}
        </span>
      </span>
    </li>
  );
}

export default function SessionCompletePage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { userSessionId, session, posesCompleted, posesSkipped, totalElapsed, moodBefore } =
    location.state || {};

  const [moodAfter, setMoodAfter] = useState({ mood: 5, stress: 5, energy: 5, focus: 5 });
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [journalNote, setJournalNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [result, setResult] = useState(null); // what the SERVER awarded
  const [saveFailed, setSaveFailed] = useState(false);
  const { refresh: refreshNotifications } = useNotifications();

  const completedCount = posesCompleted?.length || 0;
  const xp = result?.xp ?? 50 + completedCount * 5; // estimate only until the server answers

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.post(`/api/sessions/${userSessionId || id}/complete`, {
        moodAfter,
        posesCompleted: posesCompleted || [],
        posesSkipped: posesSkipped || [],
        rating,
        journalNote,
        usedCamera: false,
        averageAccuracy: 0,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      setResult({
        xp: data?.data?.xpEarned,
        achievements: data?.achievements || { earned: [], unlocked: [] },
        levelsUnlocked: data?.levelsUnlocked || [],
        qualified: data?.qualified !== false,
      });
      refreshNotifications(); // level-ups, badges and unlocks appear in the bell right away

      // The mood log is a separate record: if it fails the session itself is still saved.
      api.post('/api/mood', { ...moodAfter, context: 'post_session', relatedSession: userSessionId }).catch((e) => {
        console.error('Failed to save mood log:', e);
      });
    } catch (err) {
      // The practice already happened — never trap the user behind a failed save.
      console.error('Failed to save session:', err);
      setSaveFailed(true);
    } finally {
      setSaving(false);
      setSaved(true);
    }
  };

  /* ============================= Saved state ============================= */
  if (saved) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-12 surface-page">
        <YogaBackground variant="auth" />

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md text-center"
        >
          {/* Animated check icon */}
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
            className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
          >
            <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="heading-display text-3xl text-body"
          >
            Practice Complete
          </motion.h1>

          {/* Session stats summary */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
            className="mx-auto mt-6 grid max-w-xs grid-cols-3 gap-3"
          >
            {[
              { icon: Clock, value: formatTime(totalElapsed), label: 'Duration' },
              { icon: Sparkles, value: `+${xp}`, label: 'XP Earned' },
              { icon: Target, value: completedCount, label: completedCount === 1 ? 'Pose' : 'Poses' },
            ].map(({ icon: Icon, value, label }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08, duration: 0.35 }}
                className="rounded-xl border border-app surface-panel p-3 text-center shadow-app"
              >
                <Icon className="mx-auto mb-1 h-4 w-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                <div className="text-lg font-bold text-body">{value}</div>
                <div className="text-[0.625rem] text-subtle">{label}</div>
              </motion.div>
            ))}
          </motion.div>

          {saveFailed && (
            <p role="alert" className="mx-auto mt-6 max-w-xs rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              We couldn't save this session to your account, so it may not appear in your progress. Your practice still counts.
            </p>
          )}

          {result && result.qualified === false && (
            <p role="status" className="mx-auto mt-6 max-w-xs rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              This session was too short to earn XP or count toward your next level. Practise at least half of a session to earn credit.
            </p>
          )}

          {(result?.achievements?.earned?.length > 0 || result?.achievements?.unlocked?.length > 0 || result?.levelsUnlocked?.length > 0) && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.4 }} className="mx-auto mt-6 max-w-xs">
              <Card padding="md" className="text-left">
                <h2 className="mb-2 text-sm font-semibold text-body">Unlocked today</h2>
                <ul className="space-y-1.5 text-sm text-muted">
                  {(result.levelsUnlocked || []).map((l) => <li key={l.key} className="flex items-center gap-2"><TrendingUp className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" /> New level: <strong className="font-semibold text-body">Level {l.level} · {l.label}</strong></li>)}
                  {result.achievements.earned.map((n) => <li key={n} className="flex items-center gap-2"><Sparkles className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" /> Badge: <strong className="font-semibold text-body">{n}</strong></li>)}
                  {result.achievements.unlocked.map((n) => <li key={n} className="flex items-center gap-2"><Target className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" /> Journey stage: <strong className="font-semibold text-body">{n}</strong></li>)}
                </ul>
              </Card>
            </motion.div>
          )}

          {/* Before/after mood */}
          {moodBefore && Object.keys(moodBefore).length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.4 }}
            >
              <Card className="mt-8 text-left" padding="md">
                <h2 className="mb-1 text-sm font-semibold text-body">Before and after</h2>
                <p className="mb-2 text-xs text-subtle">How your check-in shifted across the session.</p>

                <ul className="divide-y" style={{ borderColor: 'var(--app-border)' }}>
                  {MOOD_KEYS.filter(({ key }) => moodBefore[key] != null).map(({ key, label, betterWhen }) => (
                    <MoodDelta
                      key={key}
                      label={label}
                      before={moodBefore[key]}
                      after={moodAfter[key]}
                      betterWhen={betterWhen}
                    />
                  ))}
                </ul>

                <p className="mt-3 text-xs italic leading-relaxed text-subtle">
                  Self-reported tracking, not a medical measurement.
                </p>
              </Card>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95, duration: 0.4 }}
            className="mt-8 space-y-3"
          >
            <Button fullWidth size="lg" icon={TrendingUp} as={Link} to="/progress">
              View My Progress
            </Button>
            <Button fullWidth variant="secondary" size="lg" icon={Home} onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  /* ============================ Reflection form =========================== */
  return (
    <div className="relative min-h-dvh overflow-hidden surface-page">
      <YogaBackground variant="minimal" />

      <div className="relative mx-auto w-full max-w-lg px-5 py-10 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-8 text-center">
            <div className="mb-6 flex justify-center">
              <YogaraLogo variant="lockup" size="2xl" />
            </div>

            <motion.span
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
              className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
            >
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </motion.span>

            <h1 className="heading-display text-3xl text-body">Session complete</h1>
            <p className="mt-2 text-sm text-muted">{session?.title || 'Your yoga session'}</p>
          </div>

          {/* Stats */}
          <div className="mb-7 grid grid-cols-3 gap-3">
            {[
              { icon: Clock, value: formatTime(totalElapsed), label: 'Time' },
              { icon: Target, value: completedCount, label: completedCount === 1 ? 'Pose' : 'Poses' },
              { icon: Sparkles, value: `+${xp}`, label: 'XP' },
            ].map(({ icon: Icon, value, label }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.06 }}
              >
                <Card padding="sm" className="text-center">
                  <Icon className="mx-auto mb-1.5 h-5 w-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                  <div className="truncate text-lg font-semibold text-body">{value}</div>
                  <div className="truncate text-xs text-subtle">{label}</div>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Mood check-out */}
          <Card className="mb-4" padding="md">
            <h2 className="mb-1 text-sm font-semibold text-body">How do you feel now?</h2>
            <p className="mb-5 text-xs text-subtle">This is what makes your next session smarter.</p>

            <div className="space-y-5">
              {MOOD_KEYS.map(({ key, label }) => (
                <div key={key}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor={`after-${key}`} className="text-sm font-medium text-body">
                      {label}
                    </label>
                    <span className="rounded-md bg-primary-100 px-2 py-0.5 font-mono text-xs font-semibold text-primary-800 dark:bg-primary-500/15 dark:text-primary-200">
                      {moodAfter[key]}
                    </span>
                  </div>
                  <input
                    id={`after-${key}`}
                    type="range"
                    min="1"
                    max="10"
                    value={moodAfter[key]}
                    onChange={(e) => setMoodAfter((m) => ({ ...m, [key]: Number(e.target.value) }))}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Rating */}
          <Card className="mb-4" padding="md">
            <h2 className="mb-4 text-sm font-semibold text-body">Rate this session</h2>
            <div
              className="flex items-center justify-center gap-1.5"
              onMouseLeave={() => setHoverRating(0)}
              role="radiogroup"
              aria-label="Session rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    className="rounded-lg p-1 transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={`h-8 w-8 transition-colors ${
                        active
                          ? 'fill-accent-400 text-accent-400'
                          : 'text-surface-300 dark:text-dark-600'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Journal */}
          <Card className="mb-6" padding="md">
            <label htmlFor="journal" className="mb-3 flex items-center gap-2 text-sm font-semibold text-body">
              <BookOpen className="h-4 w-4 text-muted" aria-hidden="true" />
              Journal note
              <span className="font-normal text-subtle">(optional)</span>
            </label>
            <textarea
              id="journal"
              value={journalNote}
              onChange={(e) => setJournalNote(e.target.value)}
              placeholder="How did that feel? Anything you want to remember…"
              rows={3}
              maxLength={2000}
              className="w-full resize-none rounded-xl border border-app surface-panel px-4 py-3 text-sm leading-relaxed text-body transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
            />
            <p className="mt-1.5 text-right text-xs text-subtle">{journalNote.length}/2000</p>
          </Card>

          <Button fullWidth size="lg" loading={saving} onClick={handleSave}>
            {saving ? 'Saving' : 'Save and continue'}
          </Button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 w-full rounded py-2 text-xs font-medium text-subtle transition-colors hover:text-body"
          >
            Skip for now
          </button>
        </motion.div>
      </div>
    </div>
  );
}
