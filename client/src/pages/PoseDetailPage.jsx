import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Clock, Target, AlertTriangle, CheckCircle2, Wind,
  ChevronRight, Layers, Info, Bookmark,
} from 'lucide-react';
import api from '../services/api';
import ImageWithFallback from '../components/media/ImageWithFallback';
import VideoPlayer from '../components/media/VideoPlayer';
import YogaPoseCard, { DifficultyBadge } from '../components/media/YogaPoseCard';
import YogaBackground from '../components/ui/YogaBackground';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import Button from '../components/ui/Button';
import { getPoseImage, getPoseImagePosition } from '../utils/imageMap';

function Panel({ icon: Icon, title, tone = 'default', children, className = '' }) {
  const tones = {
    default: 'border-app surface-panel',
    caution: 'border-red-200 bg-red-50/70 dark:border-red-500/30 dark:bg-red-500/10',
    note: 'border-primary-200 bg-primary-50/70 dark:border-primary-500/25 dark:bg-primary-500/10',
  };
  const iconTones = {
    default: 'bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300',
    caution: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
    note: 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200',
  };

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${tones[tone]} ${className}`}>
      <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold text-body">
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconTones[tone]}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function PoseDetailPage() {
  const { id } = useParams();
  const [pose, setPose] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);

  const fetchPose = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/api/yoga/poses/${id}`);
      const current = data.data;
      setPose(current);

      const { data: all } = await api.get('/api/yoga/poses');
      setRelated(
        (all.data || [])
          .filter(
            (p) =>
              p._id !== id &&
              (p.difficulty === current.difficulty ||
                p.categories?.some((c) => current.categories?.includes(c)))
          )
          .slice(0, 4)
      );
    } catch {
      setError('We could not load this pose.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPose();
    window.scrollTo(0, 0);
  }, [fetchPose]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={fetchPose} />;
  if (!pose) return null;

  const targets = pose.targetAreas?.map((a) => a.replace(/_/g, ' ')) || [];

  return (
    <div className="relative">
      <YogaBackground variant="minimal" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <Link
          to="/yoga"
          className="mb-6 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted transition-colors hover:text-body"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to library
        </Link>

        {/* ================= Hero: photo + summary ================= */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
          {/* Photo.
              The frame has a fixed aspect ratio and the image is `contain`,
              so the full posture stays visible — the previous fixed-height
              `object-cover` box cropped every pose to the torso. A blurred
              copy of the same photo fills the letterbox gutters. */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <figure className="relative isolate overflow-hidden rounded-3xl border border-app shadow-app">
              <div className="relative aspect-[4/5] w-full sm:aspect-square lg:aspect-[4/5]">
                {/* Ambient fill so the contained image never sits on a flat slab */}
                <ImageWithFallback
                  src={getPoseImage(pose)}
                  alt=""
                  fit="cover"
                  position={getPoseImagePosition(pose)}
                  className="absolute inset-0 h-full w-full scale-110 blur-2xl"
                  imgClassName="opacity-45 dark:opacity-25"
                />
                <span className="absolute inset-0 bg-surface-50/55 dark:bg-dark-950/65" aria-hidden="true" />

                <ImageWithFallback
                  src={getPoseImage(pose)}
                  alt={`${pose.name} demonstrated in full`}
                  fit="contain"
                  eager
                  className="absolute inset-0 h-full w-full !bg-transparent"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </figure>

            {pose.videoUrl && (
              <div className="mt-4">
                <h2 className="mb-2.5 text-sm font-semibold text-body">Video demonstration</h2>
                <VideoPlayer
                  src={pose.videoUrl}
                  poster={getPoseImage(pose) || undefined}
                  alt={`${pose.name} video demonstration`}
                  className="aspect-video w-full overflow-hidden rounded-2xl"
                />
              </div>
            )}
          </motion.div>

          {/* Summary */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0"
          >
            <div className="flex items-center gap-3">
              <DifficultyBadge level={pose.difficulty} />
              <button
                type="button"
                onClick={() => setBookmarked((v) => !v)}
                aria-label={bookmarked ? `Remove ${pose.name} from favorites` : `Save ${pose.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-app transition-all hover:border-primary-300 hover:shadow-sm dark:hover:border-primary-500/40"
              >
                <Bookmark
                  className={`h-4 w-4 transition-colors ${bookmarked ? 'fill-primary-600 text-primary-600 dark:fill-primary-300 dark:text-primary-300' : 'text-muted'}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <h1 className="heading-display mt-4 text-[2rem] text-body sm:text-4xl">{pose.name}</h1>
            {pose.sanskritName && (
              <p className="mt-1.5 font-serif text-lg italic text-primary-600 dark:text-primary-300">
                {pose.sanskritName}
              </p>
            )}

            {pose.description && (
              <p className="mt-5 text-[0.9375rem] leading-relaxed text-muted">{pose.description}</p>
            )}

            {/* Quick facts */}
            <dl className="mt-7 grid grid-cols-2 gap-3">
              {pose.defaultDuration && (
                <div className="rounded-xl border border-app surface-muted p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-subtle">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Hold for
                  </dt>
                  <dd className="mt-1.5 text-lg font-semibold text-body">{pose.defaultDuration}s</dd>
                </div>
              )}

              {pose.categories?.length > 0 && (
                <div className="rounded-xl border border-app surface-muted p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-subtle">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    Type
                  </dt>
                  <dd className="mt-1.5 truncate text-lg font-semibold capitalize text-body">
                    {pose.categories[0].replace(/_/g, ' ')}
                  </dd>
                </div>
              )}
            </dl>

            {targets.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-subtle">
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  Targets
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {targets.map((t) => (
                    <li
                      key={t}
                      className="rounded-lg bg-surface-100 px-2.5 py-1 text-xs capitalize text-muted dark:bg-dark-800"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {pose.categories?.length > 1 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {pose.categories.slice(1).map((c) => (
                  <li
                    key={c}
                    className="rounded-lg border border-app px-2.5 py-1 text-xs capitalize text-muted"
                  >
                    {c.replace(/_/g, ' ')}
                  </li>
                ))}
              </ul>
            )}

            {pose.breathingGuidance && (
              <Panel icon={Wind} title="Breathing" tone="note" className="mt-7">
                <p className="text-sm leading-relaxed text-muted">{pose.breathingGuidance}</p>
              </Panel>
            )}

            <Button as={Link} to="/register" size="lg" className="mt-7" icon={ChevronRight} iconPosition="right">
              Practise this in a session
            </Button>
          </motion.div>
        </div>

        {/* ================= Detail sections ================= */}
        <div className="mt-12 grid gap-5 lg:mt-16 lg:grid-cols-2 lg:gap-6">
          {pose.instructions?.length > 0 && (
            <Panel icon={CheckCircle2} title="Step by step" className="lg:col-span-2">
              <ol className="grid gap-3 sm:grid-cols-2">
                {pose.instructions.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-app surface-muted p-4"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-600 text-xs font-semibold text-white dark:bg-primary-300 dark:text-dark-950">
                      {i + 1}
                    </span>
                    <p className="min-w-0 text-sm leading-relaxed text-muted">{step}</p>
                  </li>
                ))}
              </ol>
            </Panel>
          )}

          {pose.benefits?.length > 0 && (
            <Panel icon={CheckCircle2} title="Benefits">
              <ul className="space-y-2.5">
                {pose.benefits.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-start gap-1.5 text-xs italic leading-relaxed text-subtle">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                General wellness observations, not medical claims.
              </p>
            </Panel>
          )}

          {pose.commonMistakes?.length > 0 && (
            <Panel icon={AlertTriangle} title="Common mistakes">
              <ul className="space-y-2.5">
                {pose.commonMistakes.map((m, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden="true" />
                    <span className="min-w-0">{m}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {pose.contraindications?.length > 0 && (
            <Panel icon={AlertTriangle} title="Take care if…" tone="caution" className="lg:col-span-2">
              <ul className="space-y-2.5">
                {pose.contraindications.map((c, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-red-700 dark:text-red-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                    <span className="min-w-0">{c}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-red-600/80 dark:text-red-400/80">
                Skip or modify this pose if any of the above apply, and speak with a healthcare
                professional if you are unsure.
              </p>
            </Panel>
          )}
        </div>

        {/* ================= Related ================= */}
        {related.length > 0 && (
          <section className="mt-14 lg:mt-18">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">Keep exploring</p>
                <h2 className="heading-display text-2xl text-body">Related poses</h2>
              </div>
              <Link
                to="/yoga"
                className="inline-flex shrink-0 items-center gap-1 rounded text-sm font-medium text-primary-700 transition-colors hover:underline dark:text-primary-300"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
              {related.map((p) => (
                <YogaPoseCard key={p._id} pose={p} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
