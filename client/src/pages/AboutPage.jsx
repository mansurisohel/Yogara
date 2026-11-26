import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Brain, Shield, Leaf, Eye, Users, ArrowRight, Sparkles, Compass } from 'lucide-react';
import YogaBackground from '../components/ui/YogaBackground';
import ImageWithFallback from '../components/media/ImageWithFallback';
import YogaraLogo from '../components/brand/YogaraLogo';
import Button from '../components/ui/Button';
import { getPoseImagePosition } from '../utils/imageMap';

const fadeInUp = {
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const DIFFERENTIATORS = [
  { icon: Brain, title: 'Context-aware sessions', desc: 'Mood, stress, energy, focus, goals, time, environment and history all shape what you practise next.' },
  { icon: Heart, title: 'Built for real days', desc: 'Ten minutes at a desk counts. Yogara works with the time and space you actually have.' },
  { icon: Eye, title: 'Optional, never required', desc: 'Camera-based form feedback is there if you want it, and completely absent if you don’t.' },
  { icon: Leaf, title: 'Rooted in tradition', desc: 'Sanskrit names, breath guidance and the reasoning behind each pose, not just a timer.' },
  { icon: Shield, title: 'Honest about limits', desc: 'A wellness companion, not a medical product. We say so plainly wherever it matters.' },
  { icon: Users, title: 'Your data stays yours', desc: 'Your practice history improves your own recommendations. It is not sold or shared.' },
];

const STATS = [
  { value: '30+', label: 'Guided poses' },
  { value: '4', label: 'Session types' },
  { value: '6', label: 'Practice categories' },
  { value: 'Free', label: 'To get started' },
];

const PRINCIPLES = [
  { n: '01', title: 'Remove the friction', body: 'The hardest part of a practice is starting. Every decision we make is judged by whether it gets you onto the mat faster.' },
  { n: '02', title: 'Adapt, don’t prescribe', body: 'A practice that ignores how you feel today is a practice you will abandon. Yogara meets your current state instead of a template.' },
  { n: '03', title: 'Stay out of the way', body: 'The interface should disappear once the session begins. No badges mid-pose, no noise between you and the breath.' },
];

export default function AboutPage() {
  return (
    <div className="relative">
      {/* ------------------------------- Hero ------------------------------ */}
      <section className="relative isolate overflow-hidden border-b border-app wash-primary">
        <YogaBackground variant="hero" />

        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <motion.div {...fadeInUp} className="min-w-0">
            <p className="eyebrow mb-4">About us</p>
            <h1 className="heading-display text-[2.25rem] text-body sm:text-5xl lg:text-6xl">
              Yoga that meets you where you are
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              Yogara is a modern yoga companion that pairs thoughtful design with adaptive
              recommendations, so building a consistent practice stops depending on willpower alone.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button as={Link} to="/register" size="lg" icon={ArrowRight} iconPosition="right">
                Start practising
              </Button>
              <Button as={Link} to="/how-it-works" variant="secondary" size="lg">
                How it works
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative hidden lg:block"
          >
            <ImageWithFallback
              src="/images/hero/meditation.jpg"
              alt="A woman seated in meditation in a sunlit studio"
              fit="cover"
              position="center 35%"
              className="aspect-4/5 w-full rounded-3xl border border-app shadow-elevated"
            />
            <span
              className="absolute -bottom-6 -left-6 h-28 w-28 rounded-full bg-accent-300/25 blur-2xl"
              aria-hidden="true"
            />
          </motion.div>
        </div>
      </section>

      {/* -------------------------------- Stats ----------------------------- */}
      <section className="border-b border-app py-10 sm:py-12">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.dl
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8"
          >
            {STATS.map(({ value, label }) => (
              <div key={label} className="text-center">
                <dd className="heading-display text-3xl text-primary-700 dark:text-primary-300 sm:text-4xl">
                  {value}
                </dd>
                <dt className="mt-1.5 text-xs uppercase tracking-[0.1em] text-subtle">{label}</dt>
              </div>
            ))}
          </motion.dl>
        </div>
      </section>

      {/* ------------------------------ Mission ---------------------------- */}
      <section className="relative py-16 lg:py-24">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div {...fadeInUp} className="text-center">
            <div className="mb-8 flex justify-center">
              <YogaraLogo variant="icon" size="3xl" />
            </div>

            <h2 className="heading-display text-3xl text-body sm:text-4xl">Our mission</h2>
            <hr className="rule-gold mx-auto my-7 w-40" />

            <p className="text-[1.0625rem] leading-relaxed text-muted">
              Yoga shouldn’t require scrolling through hundreds of videos to find something that fits
              your day. A good practice starts with understanding where you are — your energy, your
              mood, the time you have, and what you’re working towards.
            </p>
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
              We built Yogara to remove the distance between wanting to practise and actually
              practising. By pairing a transparent recommendation engine with a respect for yoga’s
              traditions, each session arrives already suited to the person you are right now.
            </p>
          </motion.div>
        </div>
      </section>

      {/* -------------------------------- Vision ---------------------------- */}
      <section className="relative overflow-hidden py-16 lg:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="relative order-2 lg:order-1"
            >
              <ImageWithFallback
                src="/images/poses/half-moon-pose.jpg"
                alt="A woman balancing in Half Moon pose in a sunlit room"
                fit="cover"
                position={getPoseImagePosition({ imageUrl: '/images/poses/half-moon-pose.jpg' })}
                className="aspect-[4/5] w-full rounded-3xl border border-app shadow-elevated sm:aspect-[5/4] lg:aspect-[4/5]"
              />
              <span
                className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary-300/25 blur-2xl"
                aria-hidden="true"
              />
            </motion.div>

            <motion.div {...fadeInUp} className="order-1 min-w-0 lg:order-2">
              <p className="eyebrow mb-4 inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Where we're headed
              </p>
              <h2 className="heading-display text-3xl text-body sm:text-4xl">Our vision</h2>
              <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
                We want Yogara to be the thing people reach for on their busiest days, not just their
                calmest ones — because that's when a practice matters most and is most likely to be
                skipped.
              </p>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                That means continuing to make the recommendations smarter, the library deeper, and the
                experience quieter, so the technology behind it fades into the background and what's
                left is just you, your breath, and a session that fits.
              </p>

              <ul className="mt-7 space-y-3.5">
                {[
                  'A library that keeps growing without losing its depth',
                  'Recommendations that get quietly better the more you practise',
                  'A community layer that encourages consistency without turning practice into a competition',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-muted">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------------------------- Principles --------------------------- */}
      <section className="relative overflow-hidden bg-white py-16 dark:bg-dark-900 lg:py-24">
        <YogaBackground variant="section" />
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div {...fadeInUp} className="mb-12 text-center">
            <p className="eyebrow mb-3">What guides us</p>
            <h2 className="heading-display text-3xl text-body sm:text-4xl">Three principles</h2>
          </motion.div>

          <ol className="space-y-5">
            {PRINCIPLES.map(({ n, title, body }, i) => (
              <motion.li
                key={n}
                {...fadeInUp}
                transition={{ ...fadeInUp.transition, delay: i * 0.08 }}
                className="flex flex-col gap-4 rounded-2xl border border-app surface-panel p-6 shadow-app sm:flex-row sm:gap-7 sm:p-8"
              >
                <span className="heading-display shrink-0 text-3xl text-accent-500/70 sm:text-4xl">{n}</span>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-body">{title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* -------------------------- Differentiators ------------------------ */}
      <section className="relative py-16 lg:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div {...fadeInUp} className="mb-12 text-center">
            <p className="eyebrow mb-3">The difference</p>
            <h2 className="heading-display text-3xl text-body sm:text-4xl">What makes Yogara different</h2>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DIFFERENTIATORS.map(({ icon: Icon, title, desc }, i) => (
              <motion.article
                key={title}
                {...fadeInUp}
                transition={{ ...fadeInUp.transition, delay: (i % 3) * 0.07 }}
                className="h-full rounded-2xl border border-app surface-panel p-6 shadow-app"
              >
                <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mb-2 text-base font-semibold text-body">{title}</h3>
                <p className="text-sm leading-relaxed text-muted">{desc}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------- Disclaimer --------------------------- */}
      <section className="pb-20">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            {...fadeInUp}
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-500/25 dark:bg-amber-500/10 sm:p-8"
          >
            <h2 className="mb-3 flex items-center gap-2.5 text-base font-semibold text-body">
              <Shield className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              A note on health
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Yogara is a wellness and fitness companion. It does not diagnose conditions, prescribe
              treatment, or replace professional medical advice. If you are pregnant, recovering from
              injury, or managing a health condition, please speak with a healthcare professional
              before beginning a new practice — and always work within your own limits.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
