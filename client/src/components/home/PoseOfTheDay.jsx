import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sunrise, Clock, ArrowRight, Sparkles, Heart, Shield, Eye } from 'lucide-react';
import ImageWithFallback from '../media/ImageWithFallback';
import Button from '../ui/Button';
import { DifficultyBadge } from '../media/YogaPoseCard';
import api from '../../services/api';
import { getPoseImage, getPoseImagePosition } from '../../utils/imageMap';

/**
 * Deterministically pick a "pose of the day" from the fetched list.
 * Same pose all day, different one tomorrow.
 */
function pickDaily(poses) {
  if (!poses.length) return null;
  const dayIndex = Math.floor(Date.now() / 86400000);
  return poses[dayIndex % poses.length];
}

const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
};

const stagger = (i) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-30px' },
  transition: { duration: 0.45, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] },
});

/**
 * PoseOfTheDay — a premium, visually rich daily wellness feature for the homepage.
 * Two-column layout with properly contained image and rich content.
 */
export default function PoseOfTheDay() {
  const [poses, setPoses] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/api/yoga/poses')
      .then(({ data }) => {
        if (!cancelled) {
          setPoses(Array.isArray(data.data) ? data.data : []);
          setLoaded(true);
        }
      })
      .catch(() => setLoaded(true));
    return () => { cancelled = true; };
  }, []);

  const pose = useMemo(() => pickDaily(poses), [poses]);

  if (!loaded || !pose) return null;

  const benefits = pose.benefits?.slice(0, 4) || [];
  const targetAreas = pose.targetAreas?.slice(0, 3) || [];

  // Benefit icons for visual variety
  const benefitIcons = [Sparkles, Heart, Shield, Eye];

  return (
    <motion.div {...fadeInUp}>
      <div className="overflow-hidden rounded-3xl border border-app shadow-app surface-panel">
        <div className="grid lg:grid-cols-[1fr_1.1fr] lg:items-stretch">
          {/* Image — contained, properly sized, fully visible */}
          <Link
            to={`/yoga/${pose._id || pose.slug}`}
            className="group relative block overflow-hidden bg-surface-100 dark:bg-dark-800"
          >
            {/* Fixed-height container with object-contain to show the full pose */}
            <div className="relative h-[280px] sm:h-[340px] lg:h-full lg:min-h-[420px]">
              <ImageWithFallback
                src={getPoseImage(pose)}
                alt={`${pose.name} — full pose demonstration`}
                fit="cover"
                position={getPoseImagePosition(pose)}
                className="absolute inset-0 h-full w-full"
                imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {/* Subtle gradient overlays for depth */}
              <span
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-950/50 via-transparent to-transparent"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-dark-950/20 via-transparent to-transparent lg:bg-gradient-to-l"
                aria-hidden="true"
              />

              {/* Floating badge on image */}
              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 shadow-sm backdrop-blur-md dark:bg-dark-800/90">
                <Sunrise className="h-3.5 w-3.5 text-accent-500" aria-hidden="true" />
                <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-accent-700 dark:text-accent-300">
                  Pose of the Day
                </span>
              </div>

              {/* Difficulty + duration on image */}
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <DifficultyBadge level={pose.difficulty} />
                {pose.defaultDuration && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-dark-950/60 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {pose.defaultDuration}s hold
                  </span>
                )}
              </div>
            </div>
          </Link>

          {/* Content — rich info panel */}
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
            {/* Pose name + sanskrit */}
            <div>
              <h3 className="heading-display text-2xl text-body sm:text-3xl lg:text-[2rem]">
                {pose.name}
              </h3>
              {pose.sanskritName && (
                <p className="mt-1.5 font-serif text-sm italic text-primary-600 dark:text-primary-300">
                  {pose.sanskritName}
                </p>
              )}
            </div>

            {/* Description */}
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">
              {pose.description
                ? pose.description.length > 200
                  ? pose.description.slice(0, 200).replace(/\s+\S*$/, '') + '…'
                  : pose.description
                : 'Improve balance, focus, and stability with today\'s mindful practice. Each day brings a new opportunity to explore and grow.'}
            </p>

            {/* Target areas tags */}
            {targetAreas.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {targetAreas.map((area) => (
                  <span
                    key={area}
                    className="rounded-full bg-primary-100/80 px-3 py-1 text-xs font-medium capitalize text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                  >
                    {area.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            )}

            {/* Benefits list */}
            {benefits.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5">
                {benefits.map((b, i) => {
                  const Icon = benefitIcons[i % benefitIcons.length];
                  return (
                    <motion.div
                      key={b}
                      {...stagger(i)}
                      className="flex items-start gap-2 text-sm text-muted"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-100 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="capitalize leading-snug">{b.replace(/_/g, ' ')}</span>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Separator */}
            <div className="my-6 border-t border-app" />

            {/* CTAs */}
            <div className="flex flex-wrap gap-3">
              <Button
                as={Link}
                to={`/yoga/${pose._id || pose.slug}`}
                icon={ArrowRight}
                iconPosition="right"
              >
                Explore this Pose
              </Button>
              <Button
                as={Link}
                to="/register"
                variant="secondary"
              >
                Start Practicing
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
