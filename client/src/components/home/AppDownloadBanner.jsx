import { motion } from 'framer-motion';
import { Star, Smartphone, Wifi, Bell } from 'lucide-react';
import ImageWithFallback from '../media/ImageWithFallback';
import YogaBackground from '../ui/YogaBackground';

const PERKS = [
  { icon: Wifi, label: 'Practice offline' },
  { icon: Bell, label: 'Gentle reminders' },
  { icon: Smartphone, label: 'Pose detection on the go' },
];

/** Google Play "badge" — drawn as SVG so no external asset or trademark image is embedded. */
function GooglePlayButton({ className = '' }) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      aria-label="Get it on Google Play"
      className={`inline-flex h-14 items-center gap-3 rounded-xl bg-black px-4 text-white transition-transform hover:-translate-y-0.5 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M3.6 2.6c-.4.3-.6.8-.6 1.4v16c0 .6.2 1.1.6 1.4l.1.1L13 12.5 3.7 2.5l-.1.1Z" opacity=".9" />
        <path d="M13 12.5 3.7 21.9c.3.2.7.2 1.1 0l11-6.3-2.8-3.1Z" opacity=".65" />
        <path d="M13 12.5l2.8-3.1L4.8 3.1c-.4-.2-.8-.2-1.1 0L13 12.5Z" opacity=".75" />
        <path d="m15.8 9.4 3.6 2.1c.5.3.5 1 0 1.3l-3.6 2.1-2.8-2.75 2.8-2.75Z" opacity="1" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[0.625rem] uppercase tracking-wide text-white/70">Get it on</span>
        <span className="block font-serif text-lg leading-tight">Google Play</span>
      </span>
    </a>
  );
}

/** App Store "badge", same rationale — SVG glyph, no third-party artwork. */
function AppStoreButton({ className = '' }) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      aria-label="Download on the App Store"
      className={`inline-flex h-14 items-center gap-3 rounded-xl border border-white/25 bg-white/5 px-4 text-white backdrop-blur-sm transition-transform hover:-translate-y-0.5 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M17.05 12.34c-.03-2.16 1.77-3.2 1.85-3.25-1.01-1.47-2.58-1.67-3.14-1.7-1.34-.13-2.6.79-3.28.79-.68 0-1.72-.77-2.83-.75-1.46.02-2.8.85-3.55 2.15-1.51 2.62-.39 6.51 1.09 8.64.72 1.03 1.58 2.2 2.72 2.16 1.09-.04 1.5-.7 2.82-.7 1.31 0 1.68.7 2.83.68 1.17-.02 1.91-1.05 2.62-2.09.83-1.19 1.17-2.35 1.19-2.41-.03-.01-2.27-.87-2.32-3.52Z" />
        <path d="M14.99 5.9c.6-.73 1-1.73.89-2.73-.86.03-1.9.57-2.51 1.29-.55.64-1.03 1.66-.9 2.63.95.08 1.92-.48 2.52-1.19Z" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[0.625rem] uppercase tracking-wide text-white/70">Download on the</span>
        <span className="block font-serif text-lg leading-tight">App Store</span>
      </span>
    </a>
  );
}

export default function AppDownloadBanner() {
  return (
    <section className="relative isolate overflow-hidden bg-dark-950 text-dark-100">
      <YogaBackground variant="section" />
      <span
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary-500/15 blur-3xl"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-accent-400/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-3 flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-accent-300">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Yogara mobile
          </p>
          <h2 className="heading-display text-[1.875rem] text-white sm:text-4xl">
            Take your practice with you
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-dark-300 sm:text-base">
            The Yogara app keeps your sessions, streaks and pose library in your pocket — download it
            for quick practices between meetings, on the road, or anywhere your mat can unroll.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-accent-400 text-accent-400" aria-hidden="true" />
              ))}
            </div>
            <span className="text-xs text-dark-400">4.8 average from early testers</span>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5">
            {PERKS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm text-dark-300">
                <Icon className="h-4 w-4 shrink-0 text-primary-300" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <GooglePlayButton />
            <AppStoreButton />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative mx-auto w-full max-w-xs lg:max-w-sm"
        >
          {/* Phone mockup frame around a session screenshot-style image */}
          <div className="relative mx-auto aspect-[9/18.5] w-full max-w-[260px] rounded-[2.5rem] border-[6px] border-dark-800 bg-dark-900 p-1.5 shadow-2xl ring-1 ring-white/10">
            <div className="h-full w-full overflow-hidden rounded-[1.9rem]">
              <ImageWithFallback
                src="/images/poses/warrior-ii.jpg"
                alt="A preview of a Yogara practice session on a phone"
                fit="cover"
                position="center 30%"
                className="h-full w-full"
              />
            </div>
            <span className="absolute left-1/2 top-2.5 h-1.5 w-16 -translate-x-1/2 rounded-full bg-dark-800" aria-hidden="true" />
          </div>
          <span
            className="pointer-events-none absolute -bottom-6 left-1/2 h-10 w-40 -translate-x-1/2 rounded-full bg-primary-500/20 blur-2xl"
            aria-hidden="true"
          />
        </motion.div>
      </div>
    </section>
  );
}
