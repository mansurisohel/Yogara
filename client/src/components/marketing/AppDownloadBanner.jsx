import { motion } from 'framer-motion';
import { Smartphone, Star, Download, Shield } from 'lucide-react';
import YogaraMobilePreview from './YogaraMobilePreview';
import { AppStoreBadge, GooglePlayBadge } from './StoreBadges';

/** Stats pill for social proof */
function StatPill({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 backdrop-blur-sm">
      <Icon className="h-3.5 w-3.5 text-accent-300" aria-hidden="true" />
      <span className="text-sm font-semibold text-white">{value}</span>
      <span className="text-xs text-dark-400">{label}</span>
    </div>
  );
}

/**
 * AppDownloadBanner — redesigned as a two-column promotional section with
 * real App Store and Google Play badges and a realistic Yogara mobile preview.
 */
export default function AppDownloadBanner({ className = '' }) {
  return (
    <section
      className={`relative isolate overflow-hidden rounded-3xl bg-dark-950 ${className}`}
    >
      {/* Ambient glows — subtle, per design guidelines */}
      <span
        className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-primary-500/10 blur-[80px]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-accent-500/8 blur-[80px]"
        aria-hidden="true"
      />

      <div className="relative grid gap-10 px-5 py-12 sm:px-10 sm:py-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-center md:gap-8 lg:gap-14 lg:px-14 lg:py-16">
        {/* ---- Left: Copy ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Eyebrow */}
          <div className="mb-5 flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-primary-300" aria-hidden="true" />
            <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary-300/80">
              Take Yogara With You
            </span>
          </div>

          {/* Headline */}
          <h2 className="heading-display text-[1.75rem] leading-[1.1] text-white sm:text-4xl lg:text-[2.5rem]">
            Your yoga practice,
            <span className="block text-accent-300">wherever you are.</span>
          </h2>

          {/* Description */}
          <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-dark-300 sm:text-base">
            Take Yogara with you and build a healthier daily routine with guided yoga sessions,
            personalized recommendations, progress tracking, and mindful practices — all in the
            palm of your hand.
          </p>

          {/* Social proof pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            <StatPill icon={Star} value="4.9" label="Rating" />
            <StatPill icon={Download} value="50K+" label="Downloads" />
            <StatPill icon={Shield} value="Free" label="To Start" />
          </div>

          {/* Official store badges */}
          <div className="mt-8 flex w-full max-w-sm items-center gap-3 sm:max-w-none">
            <AppStoreBadge />
            <GooglePlayBadge />
          </div>

          {/* Supporting text */}
          <p className="mt-5 text-xs leading-relaxed text-dark-400">
            Available on iOS and Android · Free to get started · No credit card required
          </p>
        </motion.div>

        {/* ---- Right: Phone mockup ---- */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto w-full max-w-[15rem] sm:max-w-[16.5rem] md:mx-0 md:justify-self-center lg:justify-self-end"
        >
          <YogaraMobilePreview />
        </motion.div>
      </div>
    </section>
  );
}
