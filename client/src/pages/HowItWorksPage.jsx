import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Heart, Sparkles, Camera, BarChart3, Target, RefreshCw, ArrowRight, ShieldCheck,
} from 'lucide-react';
import Button from '../components/ui/Button';
import YogaBackground from '../components/ui/YogaBackground';
import ImageWithFallback from '../components/media/ImageWithFallback';

const fadeInUp = {
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const steps = [
  { step: '01', icon: Heart, title: 'Tell us how you feel', description: 'Share your mood, stress, energy and focus. Yogara responds to your state right now rather than a generic template.' },
  { step: '02', icon: Target, title: 'Set your focus and time', description: 'Pick what you are working towards — flexibility, balance, relaxation, strength or mindfulness — then tell us how long you have and where you are.' },
  { step: '03', icon: Sparkles, title: 'Your practice is assembled', description: 'The recommendation engine scores every pose in the library and selects the sequence, duration and intensity that fit your answers.' },
  { step: '04', icon: Camera, title: 'Practise with guidance', description: 'Follow along with per-pose timers, breath cues and clear instructions. Enable your camera for alignment feedback, or leave it off entirely.' },
  { step: '05', icon: BarChart3, title: 'Check in afterwards', description: 'A short reflection captures how the session landed. Mood shifts, consistency and time on the mat all get tracked without a spreadsheet.' },
  { step: '06', icon: RefreshCw, title: 'It gets better each time', description: 'Your history feeds the next recommendation — avoiding repetition, favouring what you enjoy, and introducing new shapes at your pace.' },
];

export default function HowItWorksPage() {
  return (
    <div className="relative">
      {/* ------------------------------- Hero ------------------------------ */}
      <section className="relative isolate overflow-hidden border-b border-app wash-primary">
        <YogaBackground variant="hero" />

        <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
          <motion.div {...fadeInUp}>
            <p className="eyebrow mb-4">The process</p>
            <h1 className="heading-display text-[2.25rem] text-body sm:text-5xl lg:text-6xl">
              How Yogara works
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              From a thirty-second check-in to a session built for the day you are actually having —
              here is every step, start to finish.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------- Steps ----------------------------- */}
      <section className="relative py-16 lg:py-24">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
          <ol className="relative">
            {/* Connector rail, hidden on mobile where the numbers sit inline */}
            <span
              className="absolute bottom-6 left-6 top-6 hidden w-px bg-gradient-to-b from-primary-300 via-accent-300 to-transparent md:block dark:from-primary-500/50 dark:via-accent-500/40"
              aria-hidden="true"
            />

            <div className="space-y-6 md:space-y-8">
              {steps.map((item, i) => (
                <motion.li
                  key={item.step}
                  initial={{ opacity: 0, x: -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="relative md:pl-20"
                >
                  {/* Desktop step marker */}
                  <span
                    className="absolute left-0 top-6 z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-primary-600 font-mono text-sm font-bold text-white shadow-md md:flex dark:bg-primary-300 dark:text-dark-950"
                    aria-hidden="true"
                  >
                    {item.step}
                  </span>

                  <div className="rounded-2xl border border-app surface-panel p-6 shadow-app transition-colors duration-300 hover:border-primary-300 dark:hover:border-primary-500/40">
                    <div className="mb-4 flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 font-mono text-xs font-bold text-white md:hidden dark:bg-primary-300 dark:text-dark-950"
                        aria-hidden="true"
                      >
                        {item.step}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>

                    <h2 className="mb-2 text-lg font-semibold text-body">{item.title}</h2>
                    <p className="text-[0.9375rem] leading-relaxed text-muted">{item.description}</p>
                  </div>
                </motion.li>
              ))}
            </div>
          </ol>
        </div>
      </section>

      {/* -------------------------------- CTA ------------------------------ */}
      <section className="relative isolate overflow-hidden">
        <ImageWithFallback
          src="/images/hero/slide-4.jpg"
          alt=""
          fit="cover"
          position="center 35%"
          className="absolute inset-0 h-full w-full"
        />
        <span className="absolute inset-0 bg-dark-950/82" aria-hidden="true" />
        <span className="absolute inset-0 bg-primary-900/30 mix-blend-multiply" aria-hidden="true" />

        <div className="relative mx-auto w-full max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8 lg:py-28">
          <motion.div {...fadeInUp}>
            <h2 className="heading-display text-3xl text-white sm:text-4xl">
              Ready to start your practice?
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[0.9375rem] leading-relaxed text-white/75 sm:text-base">
              Setup takes under two minutes. Your first session is waiting on the other side.
            </p>

            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button as={Link} to="/register" size="xl" icon={ArrowRight} iconPosition="right">
                Start free
              </Button>
              <Button as={Link} to="/yoga" variant="glass" size="xl">
                Browse the library
              </Button>
            </div>

            <p className="mt-7 inline-flex items-center gap-2 text-xs text-white/55">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              No card required
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
