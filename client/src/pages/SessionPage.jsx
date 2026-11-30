import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, SkipForward, SkipBack, X, Clock, Wind,
  ChevronRight, ListChecks, Check, Sparkles,
} from 'lucide-react';
import api, { errorMessage } from '../services/api';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ImageWithFallback from '../components/media/ImageWithFallback';
import YogaraLogo from '../components/brand/YogaraLogo';
import { poseImageProps } from '../utils/imageMap';

const PHASE_LABELS = { warmup: 'Warm-up', main: 'Main practice', rest: 'Breathing reset', cooldown: 'Cooldown' };
const SIDE_LABELS = { right: 'Right side', left: 'Left side', both: 'Both sides' };

/**
 * A pose practised on both sides is ONE exercise (`side: 'both'`): the first half of its time is the
 * right side, the second half the left. Older sessions stored separate 'right' / 'left' entries.
 */
export function activeSide(exercise, timeLeft) {
  if (!exercise?.side) return '';
  if (exercise.side !== 'both') return exercise.side;
  return timeLeft > exercise.duration / 2 ? 'right' : 'left';
}

const formatTime = (s) => {
  const total = Math.max(0, Math.round(s));
  const m = Math.floor(total / 60);
  return `${m}:${String(total % 60).padStart(2, '0')}`;
};

/* Circular countdown ring drawn around the pose photo. */
function ProgressRing({ progress, size = 300, stroke = 5 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/12" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        className="text-accent-400 transition-[stroke-dashoffset] duration-1000 ease-linear"
      />
    </svg>
  );
}

export default function SessionPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState(location.state?.session || null);
  const [reasoningFromState] = useState(location.state?.reasoning || '');
  const reasoning = reasoningFromState || session?.reasoning || '';
  const [moodBefore] = useState(location.state?.moodBefore || {});

  const [userSessionId, setUserSessionId] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);
  const [currentPoseIndex, setCurrentPoseIndex] = useState(-1); // -1 = intro
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [posesCompleted, setPosesCompleted] = useState([]);
  const [posesSkipped, setPosesSkipped] = useState([]);
  const [showPlan, setShowPlan] = useState(false);

  const exercises = useMemo(() => session?.exercises || [], [session]);
  const currentExercise = currentPoseIndex >= 0 ? exercises[currentPoseIndex] : null;
  const currentPose = currentExercise?.pose;
  const nextPose = exercises[currentPoseIndex + 1]?.pose;
  const isRunning = currentPoseIndex >= 0 && !finishing;

  // Guards against a pose being advanced twice — React 18 StrictMode double
  // invocation used to make the old timer skip poses.
  const advancing = useRef(false);

  /* ------------------------------------------------------------------ *
   * If the page was opened directly (no generated session in router
   * state) there is nothing to run, so send the user back.
   * ------------------------------------------------------------------ */
  // Opened directly (e.g. after a browser refresh): router state is gone, so
  // load the generated session from the server by its id instead of bouncing away.
  useEffect(() => {
    if (session) return undefined;
    let cancelled = false;
    api
      .get(`/api/sessions/${id}`)
      .then(({ data }) => { if (!cancelled) setSession(data.data); })
      .catch(() => { if (!cancelled) navigate('/dashboard', { replace: true }); });
    return () => { cancelled = true; };
  }, [session, id, navigate]);

  /* ------------------------------------------------------------------ *
   * Advancing between poses
   * ------------------------------------------------------------------ */
  const goToIndex = useCallback(
    (nextIndex) => {
      if (nextIndex >= exercises.length) {
        setFinishing(true);
        return;
      }
      setCurrentPoseIndex(nextIndex);
      setTimeLeft(exercises[nextIndex]?.duration || 30);
      advancing.current = false;
    },
    [exercises]
  );

  const recordCompletion = useCallback(
    (index) => {
      const ex = exercises[index];
      if (!ex) return;
      const poseId = ex.pose?._id || ex.pose;
      // Sessions saved before the 7-9 pose rule may list a pose several times (left/right sides): add the time up.
      setPosesCompleted((prev) =>
        prev.some((p) => p.pose === poseId)
          ? prev.map((p) => (p.pose === poseId ? { ...p, duration: (p.duration || 0) + ex.duration } : p))
          : [...prev, { pose: poseId, accuracy: 0, feedback: [], completed: true, duration: ex.duration }]
      );
    },
    [exercises]
  );

  const advance = useCallback(() => {
    if (advancing.current) return;
    advancing.current = true;
    recordCompletion(currentPoseIndex);
    goToIndex(currentPoseIndex + 1);
  }, [currentPoseIndex, goToIndex, recordCompletion]);

  const skipPose = useCallback(() => {
    if (advancing.current) return;
    advancing.current = true;
    const ex = exercises[currentPoseIndex];
    if (ex) setPosesSkipped((prev) => [...prev, ex.pose?._id || ex.pose]);
    goToIndex(currentPoseIndex + 1);
  }, [currentPoseIndex, exercises, goToIndex]);

  const previousPose = useCallback(() => {
    if (currentPoseIndex <= 0) return;
    advancing.current = false;
    const prevIndex = currentPoseIndex - 1;
    setCurrentPoseIndex(prevIndex);
    setTimeLeft(exercises[prevIndex]?.duration || 30);
    // Stepping back un-records that pose so it can be completed again.
    const prevEx = exercises[prevIndex];
    const poseId = prevEx?.pose?._id || prevEx?.pose;
    setPosesCompleted((prev) =>
      prev.flatMap((p) => {
        if (p.pose !== poseId) return [p];
        const left = (p.duration || 0) - (prevEx?.duration || 0);
        return left > 0 ? [{ ...p, duration: left }] : [];
      })
    );
  }, [currentPoseIndex, exercises]);

  /* ------------------------------------------------------------------ *
   * The clock. A single interval owns both counters; hitting zero sets
   * a flag that a separate effect reacts to, so no state setter is ever
   * called from inside another setter's updater.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (!isRunning || isPaused) return;
    const tick = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
      setTotalElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(tick);
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (isRunning && !isPaused && timeLeft === 0) advance();
  }, [timeLeft, isRunning, isPaused, advance]);

  /* Keyboard controls: space to pause, arrows to move between poses. */
  useEffect(() => {
    if (!isRunning) return;
    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.code === 'ArrowRight') skipPose();
      else if (e.code === 'ArrowLeft') previousPose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isRunning, skipPose, previousPose]);

  /* ------------------------------------------------------------------ *
   * Wrap up — hand the results to the completion page.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (!finishing) return;
    navigate(`/session/${userSessionId || id}/complete`, {
      replace: true,
      state: { userSessionId, session, posesCompleted, posesSkipped, totalElapsed, moodBefore },
    });
  }, [finishing]); // eslint-disable-line react-hooks/exhaustive-deps

  const startSession = async () => {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const { data } = await api.post(`/api/sessions/${id}/start`, { moodBefore });
      setUserSessionId(data.data._id);
      advancing.current = false;
      setCurrentPoseIndex(0);
      setTimeLeft(exercises[0]?.duration || 30);
    } catch (err) {
      // Don't run a session that can never be saved: without a registered start the completion
      // would have nothing to attach to and the user's progress would silently be lost.
      console.error('Failed to register session start:', err);
      setStartError(errorMessage(err, 'We could not start this session. Please try again.'));
    } finally {
      setStarting(false);
    }
  };

  const endSession = () => {
    recordCompletion(currentPoseIndex);
    setFinishing(true);
  };

  if (!session) return <Spinner fullScreen />;

  const totalPlanned = exercises.reduce((sum, ex) => sum + (ex.duration || 0), 0);
  const phaseTotals = exercises.reduce((acc, ex) => {
    if (ex.phase) acc[ex.phase] = (acc[ex.phase] || 0) + (ex.duration || 0);
    return acc;
  }, {});

  /* ================================================================== *
   * Intro screen
   * ================================================================== */
  if (currentPoseIndex < 0) {
    return (
      <div className="relative flex min-h-dvh flex-col overflow-y-auto bg-dark-950 text-dark-100">
        <ImageWithFallback
          {...poseImageProps(exercises[0]?.pose)}
          sizes="100vw"
          className="absolute inset-0 h-full w-full opacity-25"
        />
        <span className="absolute inset-0 bg-gradient-to-b from-dark-950/80 via-dark-950/92 to-dark-950" aria-hidden="true" />

        <div className="relative mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mb-8 flex justify-center">
              <YogaraLogo variant="lockup" size="2xl" tone="dark" />
            </div>

            <div className="text-center">
              <p className="mb-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-accent-300">
                Today’s practice
              </p>
              <h1 className="heading-display text-3xl text-white sm:text-4xl">{session.title}</h1>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm text-subtle">
                <span className="capitalize">{session.type}</span>
                <span aria-hidden="true">·</span>
                <span>{session.estimatedDuration} min</span>
                <span aria-hidden="true">·</span>
                <span>{exercises.length} poses</span>
              </div>
            </div>

            {reasoning && (
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
                <div className="mb-2 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent-300" aria-hidden="true" />
                  <span className="text-sm font-semibold text-accent-200">Why this session</span>
                </div>
                <p className="text-sm leading-relaxed text-dark-300">{reasoning}</p>
              </div>
            )}

            {/* The plan up front, so nothing is a surprise mid-practice */}
            {exercises.length > 0 && (
              <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
                <button
                  onClick={() => setShowPlan((v) => !v)}
                  aria-expanded={showPlan}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-dark-200">
                    <ListChecks className="h-4 w-4 text-primary-300" aria-hidden="true" />
                    View the full sequence
                  </span>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 text-dark-400 transition-transform duration-300 ${showPlan ? 'rotate-90' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {showPlan && (
                    <motion.ol
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden border-t border-white/10"
                    >
                      {exercises.map((ex, i) => (
                        <li key={i} className="not-last:border-b not-last:border-white/5">
                          {ex.phase && ex.phase !== exercises[i - 1]?.phase && (
                            <div className="flex items-center justify-between bg-white/[0.04] px-4 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-primary-300">
                              <span>{PHASE_LABELS[ex.phase] || ex.phase}</span>
                              <span className="font-mono normal-case tracking-normal text-dark-400">
                                {formatTime(phaseTotals[ex.phase] || 0)}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-dark-300">
                            <span className="w-5 shrink-0 font-mono text-xs text-dark-500">{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate">
                              {ex.pose?.name || `Pose ${i + 1}`}
                              {ex.side && <span className="ml-1.5 text-xs text-dark-500">· {SIDE_LABELS[ex.side]}</span>}
                            </span>
                            <span className="shrink-0 font-mono text-xs text-dark-500">{ex.duration}s</span>
                          </div>
                        </li>
                      ))}
                    </motion.ol>
                  )}
                </AnimatePresence>
              </div>
            )}

            <div className="mt-8 space-y-3">
              {startError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {startError}
                </p>
              )}
              <Button size="xl" fullWidth icon={Play} loading={starting} onClick={startSession}>
                {starting ? 'Preparing' : startError ? 'Try again' : 'Begin session'}
              </Button>
              <Button variant="glass" fullWidth onClick={() => navigate('/dashboard')}>
                Back to dashboard
              </Button>
            </div>

            <p className="mt-6 text-center text-xs leading-relaxed text-dark-500">
              Move at your own pace. Skip anything that doesn’t feel right today.
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  /* ================================================================== *
   * Active session
   * ================================================================== */
  const poseDuration = currentExercise?.duration || 1;
  const poseProgress = 1 - timeLeft / poseDuration;
  const overallProgress = exercises.length ? (currentPoseIndex + poseProgress) / exercises.length : 0;

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-dark-950 text-dark-100">
      {/* Ambient backdrop of the current pose */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`bg-${currentPoseIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.18 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="absolute inset-0"
        >
          <ImageWithFallback
            {...poseImageProps(currentPose)}
            alt=""
            sizes="320px"
            className="h-full w-full blur-2xl"
          />
        </motion.div>
      </AnimatePresence>
      <span className="absolute inset-0 bg-dark-950/70" aria-hidden="true" />

      {/* ---------------------------- Top bar ---------------------------- */}
      <header className="relative z-10 shrink-0 safe-top">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-dark-200 backdrop-blur-sm">
            Pose {currentPoseIndex + 1} of {exercises.length}
          </span>

          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-sm text-dark-300 xs:inline-flex">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatTime(totalElapsed)}
            <span className="text-dark-600">/ {formatTime(totalPlanned)}</span>
          </span>

          <button
            onClick={endSession}
            aria-label="End session"
            className="shrink-0 rounded-xl p-2 text-dark-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Overall progress */}
        <div className="h-1 w-full bg-white/10">
          <motion.div
            className="h-full rounded-r-full bg-gradient-to-r from-primary-400 to-accent-400"
            animate={{ width: `${Math.min(100, overallProgress * 100)}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </header>

      {/* ----------------------------- Stage -----------------------------
          `overflow-y-auto` is the safety net: the pose circle and text block
          are sized to fit a typical viewport, but on unusually short screens
          (a laptop with browser chrome, a phone in landscape) content now
          scrolls within the stage instead of being silently clipped behind
          the footer — which is what the fixed-height, no-overflow version
          did. */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto px-5">
        <div className="mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center gap-2 py-2 text-center sm:gap-4 sm:py-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPoseIndex}
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.97 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-2 sm:gap-4"
            >
              {/* Pose photo, ringed by the countdown. `contain`-style framing
                  keeps the whole posture visible rather than cropping to the
                  torso. Sized with `vh` so it shrinks on short viewports
                  instead of forcing the page to overflow. */}
              <div
                className="relative aspect-square w-full shrink-0"
                style={{ width: 'clamp(6rem, min(42vw, 24vh), 16rem)' }}
              >
                <ProgressRing progress={poseProgress} />
                <div className="absolute inset-[6%] overflow-hidden rounded-full bg-dark-900/70 ring-1 ring-white/10">
                  <ImageWithFallback
                    {...poseImageProps(currentPose)}
                    alt={currentPose?.name || 'Current pose'}
                    sizes="(max-width: 640px) 45vw, 256px"
                    className={`h-full w-full transition-all duration-500 ${isPaused ? 'scale-100 grayscale' : 'scale-105'}`}
                  />
                </div>

                {isPaused && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-[6%] flex items-center justify-center rounded-full bg-dark-950/65 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-sm"
                  >
                    Paused
                  </motion.span>
                )}
              </div>

              {/* Name + timer */}
              <div className="w-full min-w-0">
                {currentExercise?.phase && (
                  <p className="mb-1.5 flex items-center justify-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary-300">
                    <span>{PHASE_LABELS[currentExercise.phase] || currentExercise.phase}</span>
                    {currentExercise.side && (
                      <span
                        key={activeSide(currentExercise, timeLeft)}
                        className="rounded-full bg-white/10 px-2 py-0.5 normal-case tracking-normal text-dark-200"
                        aria-live="polite"
                      >
                        {SIDE_LABELS[activeSide(currentExercise, timeLeft)]}
                        {currentExercise.side === 'both' && activeSide(currentExercise, timeLeft) === 'left' && ' · switched'}
                      </span>
                    )}
                  </p>
                )}
                <h2 className="heading-display text-lg text-white sm:text-2xl lg:text-3xl">
                  {currentPose?.name || `Pose ${currentPoseIndex + 1}`}
                </h2>
                {currentPose?.sanskritName && (
                  <p className="mt-1 font-serif text-sm italic text-primary-300">{currentPose.sanskritName}</p>
                )}

                <div
                  className={`mt-1 font-mono text-3xl tabular-nums transition-colors duration-300 sm:mt-3 sm:text-5xl lg:text-6xl ${
                    timeLeft <= 5 && !isPaused ? 'text-accent-300' : 'text-white'
                  }`}
                  aria-live="off"
                >
                  {formatTime(timeLeft)}
                </div>
              </div>

              {/* Cue */}
              {(currentExercise?.instructions || currentPose?.breathingGuidance) && (
                <p className="mx-auto flex w-full max-w-sm items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2 text-left text-sm leading-relaxed text-dark-300 backdrop-blur-sm sm:py-3">
                  <Wind className="mt-0.5 h-4 w-4 shrink-0 text-primary-300" aria-hidden="true" />
                  <span>{currentExercise?.instructions || currentPose?.breathingGuidance}</span>
                </p>
              )}

              {/* What's coming */}
              <p className="text-xs text-dark-500">
                {nextPose ? (
                  <>
                    Next: <span className="text-dark-300">{nextPose.name}</span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-primary-300">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Final pose
                  </span>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* --------------------------- Controls ---------------------------- */}
      <footer className="relative z-10 shrink-0 border-t border-white/10 bg-dark-950/70 backdrop-blur-md safe-area-inset">
        {/* Per-pose step markers */}
        <div className="flex justify-center gap-1 px-5 pt-2.5 sm:pt-3">
          {exercises.map((ex, i) => (
            <span
              key={i}
              className={`h-1 max-w-8 flex-1 rounded-full transition-colors duration-500 ${
                i < currentPoseIndex ? 'bg-primary-400' : i === currentPoseIndex ? 'bg-accent-400' : 'bg-white/15'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-3 px-5 py-3 sm:gap-6 sm:py-4">
          <button
            onClick={previousPose}
            disabled={currentPoseIndex === 0}
            aria-label="Previous pose"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dark-300 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30 sm:h-12 sm:w-12"
          >
            <SkipBack className="h-5 w-5" />
          </button>

          <button
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume session' : 'Pause session'}
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-300 text-dark-950 shadow-lg transition-all hover:bg-primary-200 active:scale-95 sm:h-18 sm:w-18"
          >
            {isPaused ? <Play className="ml-1 h-6 w-6 sm:h-7 sm:w-7" /> : <Pause className="h-6 w-6 sm:h-7 sm:w-7" />}
          </button>

          <button
            onClick={skipPose}
            aria-label="Skip to next pose"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dark-300 transition-colors hover:bg-white/10 hover:text-white sm:h-12 sm:w-12"
          >
            <SkipForward className="h-5 w-5" />
          </button>
        </div>

        <p className="hidden pb-2.5 text-center text-[0.6875rem] text-dark-600 sm:block sm:pb-3">
          Space to pause · ← → to move between poses
        </p>
      </footer>
    </div>
  );
}
