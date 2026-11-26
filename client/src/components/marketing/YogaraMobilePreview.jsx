import { motion } from 'framer-motion';
import {
  Bell,
  Flame,
  Target,
  ChevronRight,
  Play,
} from 'lucide-react';
import YogaraLogo from '../brand/YogaraLogo';
import ImageWithFallback from '../media/ImageWithFallback';

/**
 * YogaraMobilePreview — a realistic smartphone mockup displaying a compact
 * Yogara dashboard. Mirrors the actual app's design tokens so it looks like
 * a genuine screenshot rather than a generic mock.
 *
 * Fully responsive: scales naturally with its container, never overflows.
 */
export default function YogaraMobilePreview({ className = '' }) {
  return (
    <div className={`relative mx-auto w-full max-w-[260px] sm:max-w-[280px] ${className}`}>
      {/* Phone frame */}
      <div className="relative aspect-[9/19.2] w-full rounded-[2.4rem] border-[3px] border-dark-700 bg-dark-900 p-1.5 shadow-elevated ring-1 ring-white/[0.06] sm:rounded-[2.6rem]">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[2rem] bg-dark-950 sm:rounded-[2.2rem]">
          {/* Status bar */}
          <div className="flex shrink-0 items-center justify-between px-5 pb-1 pt-3">
            <span className="text-[0.55rem] font-medium text-white/60">9:41</span>
            <span className="h-[3px] w-16 rounded-full bg-white/20" aria-hidden="true" />
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
            </div>
          </div>

          {/* App header */}
          <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-1">
            <div className="flex items-center gap-2">
              <YogaraLogo variant="icon" size={16} tone="dark" />
              <span className="text-[0.65rem] font-semibold text-white/90">Yogara</span>
            </div>
            <div className="flex items-center gap-2">
              <Bell className="h-3 w-3 text-white/50" aria-hidden="true" />
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-[0.45rem] font-bold text-white">
                S
              </span>
            </div>
          </div>

          {/* Greeting */}
          <div className="shrink-0 px-4 pb-3">
            <p className="text-[0.55rem] text-primary-300/80">Good morning</p>
            <p className="text-[0.75rem] font-semibold text-white">Sohel</p>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 space-y-2.5 overflow-hidden px-3.5 pb-4">
            {/* Today's Practice card */}
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[0.5rem] font-semibold uppercase tracking-wider text-primary-300/80">
                  Today's Practice
                </span>
                <ChevronRight className="h-2.5 w-2.5 text-white/30" aria-hidden="true" />
              </div>
              <p className="text-[0.7rem] font-semibold leading-snug text-white">Morning Flow</p>
              <p className="mt-0.5 text-[0.5rem] text-white/50">20 min · Beginner</p>
              <button
                type="button"
                className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg bg-primary-600 py-1.5 text-[0.55rem] font-semibold text-white"
              >
                <Play className="h-2.5 w-2.5" aria-hidden="true" />
                Start Practice
              </button>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { icon: Flame, value: '7', label: 'Day Streak', color: 'text-accent-300' },
                { icon: Target, value: '4/7', label: 'Weekly', color: 'text-primary-300' },
                { icon: null, value: 'Rk4', label: 'Rank', color: 'text-violet-300' },
              ].map(({ icon: Icon, value, label, color }) => (
                <div
                  key={label}
                  className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-1.5 py-2 text-center"
                >
                  {Icon && <Icon className={`mx-auto mb-0.5 h-3 w-3 ${color}`} aria-hidden="true" />}
                  {!Icon && (
                    <span className={`block text-center text-[0.55rem] font-bold ${color}`}>{value}</span>
                  )}
                  {Icon && <span className="block text-[0.6rem] font-bold text-white">{value}</span>}
                  <span className="block text-[0.4rem] text-white/40">{label}</span>
                </div>
              ))}
            </div>

            {/* Weekly activity mini */}
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5">
              <span className="mb-2 block text-[0.5rem] font-semibold uppercase tracking-wider text-white/50">
                This Week
              </span>
              <div className="flex items-end justify-between gap-1 px-1">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
                  const heights = [14, 18, 10, 20, 16, 8, 0];
                  const active = i < 5;
                  return (
                    <div key={day + i} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-2.5 rounded-sm ${active ? 'bg-primary-400' : 'bg-white/[0.06]'}`}
                        style={{ height: `${heights[i]}px` }}
                      />
                      <span className={`text-[0.4rem] ${active ? 'text-white/60' : 'text-white/25'}`}>
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommended pose */}
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5">
              <span className="mb-2 block text-[0.5rem] font-semibold uppercase tracking-wider text-white/50">
                Recommended
              </span>
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                  <ImageWithFallback
                    src="/images/poses/warrior-ii.jpg"
                    alt="Warrior II"
                    fit="cover"
                    position="center 25%"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.6rem] font-semibold text-white">Warrior II</p>
                  <p className="text-[0.45rem] text-white/40">10 min · Intermediate</p>
                </div>
                <ChevronRight className="h-2.5 w-2.5 shrink-0 text-white/25" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Bottom nav */}
          <div className="flex shrink-0 items-center justify-around border-t border-white/[0.06] px-2 py-2">
            {['Home', 'Library', 'Practice', 'Profile'].map((tab, i) => (
              <div key={tab} className="flex flex-col items-center gap-0.5">
                <span
                  className={`h-1 w-1 rounded-full ${i === 0 ? 'bg-primary-400' : 'bg-transparent'}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[0.4rem] font-medium ${i === 0 ? 'text-primary-300' : 'text-white/30'}`}
                >
                  {tab}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating rating chip */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="absolute -left-3 top-12 flex items-center gap-1.5 rounded-full border border-white/10 bg-dark-900/90 px-2.5 py-1.5 shadow-elevated backdrop-blur-sm sm:-left-5"
      >
        <svg className="h-3.5 w-3.5 fill-accent-400 text-accent-400" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
        <span className="text-[0.65rem] font-semibold text-white">4.9</span>
      </motion.div>

      {/* Floating streak chip */}
      <motion.div
        initial={{ opacity: 0, x: 12 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="absolute -right-2 bottom-28 flex items-center gap-1.5 rounded-full border border-white/10 bg-dark-900/90 px-2.5 py-1.5 shadow-elevated backdrop-blur-sm sm:-right-4"
      >
        <Flame className="h-3 w-3 text-accent-300" aria-hidden="true" />
        <span className="text-[0.65rem] font-semibold text-white">7 day streak</span>
      </motion.div>
    </div>
  );
}
