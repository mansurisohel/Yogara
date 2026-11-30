import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { HERO_SLIDES } from '../../utils/imageMap';

const INTERVAL = 6000;

/**
 * HeroSlider — full-bleed background carousel for the landing hero.
 *
 * The images are absolutely positioned across the *entire* hero box (not a
 * column beside the copy), cross-fade on a timer with no interaction needed,
 * and sit under a two-axis gradient scrim so the headline keeps AA contrast
 * over any frame. Ken Burns drift is disabled for reduced-motion users.
 */
export default function HeroSlider({ className = '' }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();
  const timer = useRef(null);

  const advance = useCallback(() => setIndex((i) => (i + 1) % HERO_SLIDES.length), []);

  useEffect(() => {
    // Warm the next image so the cross-fade never shows a blank frame.
    const slide = HERO_SLIDES[(index + 1) % HERO_SLIDES.length];
    const next = new Image();
    next.sizes = '100vw';
    if (slide.srcSet) next.srcset = slide.srcSet; // fetch the same WebP size the real <img> will pick
    next.src = slide.src;
  }, [index]);

  // People on Data Saver / very slow links keep the first slide: no background downloads.
  const saveData = typeof navigator !== 'undefined' && (navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || ''));

  useEffect(() => {
    if (saveData) return undefined;
    timer.current = setInterval(advance, INTERVAL);
    return () => clearInterval(timer.current);
  }, [advance, saveData]);

  // Pause the rotation while the tab is hidden, so returning users don't land
  // mid-transition on a stale frame.
  useEffect(() => {
    const onVisibility = () => {
      clearInterval(timer.current);
      if (!document.hidden && !saveData) timer.current = setInterval(advance, INTERVAL);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [advance, saveData]);

  const goTo = (i) => {
    setIndex(i);
    clearInterval(timer.current);
    timer.current = setInterval(advance, INTERVAL);
  };

  return (
    <div className={`absolute inset-0 -z-10 overflow-hidden bg-dark-900 ${className}`} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
        >
          <img
            src={HERO_SLIDES[index].src}
            srcSet={HERO_SLIDES[index].srcSet}
            sizes="100vw"
            alt=""
            fetchPriority={index === 0 ? 'high' : 'low'}
            decoding="async"
            onLoad={() => setReady(true)}
            className="h-full w-full object-cover"
            style={{
              objectPosition: HERO_SLIDES[index].position,
              animation: reduceMotion ? 'none' : 'ken-burns 8s ease-out both',
              willChange: 'transform',
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Scrim: vertical for the copy, horizontal to anchor the left column,
          plus a warm brand tint that ties the photo to the palette. */}
      <div className="absolute inset-0 bg-gradient-to-t from-dark-950/92 via-dark-950/55 to-dark-950/35" />
      <div className="absolute inset-0 bg-gradient-to-r from-dark-950/80 via-dark-950/35 to-transparent" />
      <div className="absolute inset-0 bg-primary-900/25 mix-blend-multiply" />

      {/* Slide indicators */}
      <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center gap-2 sm:bottom-8">
        {HERO_SLIDES.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            className="pointer-events-auto group relative h-8 px-0.5"
          >
            <span
              className={`block h-1 rounded-full transition-all duration-500 ${
                i === index ? 'w-8 bg-white' : 'w-4 bg-white/45 group-hover:bg-white/75'
              }`}
            />
          </button>
        ))}
      </div>

      {!ready && <div className="absolute inset-0 skeleton opacity-40" />}
    </div>
  );
}
