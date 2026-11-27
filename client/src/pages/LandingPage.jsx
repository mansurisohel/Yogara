import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Brain, Camera, BarChart3, Map, Trophy, ChevronRight, ChevronDown,
  ArrowRight, Star, Heart, Quote, ShieldCheck, Leaf,
} from 'lucide-react';
import Button from '../components/ui/Button';
import ImageWithFallback from '../components/media/ImageWithFallback';
import YogaBackground from '../components/ui/YogaBackground';
import HeroSlider from '../components/home/HeroSlider';
import AppDownloadBanner from '../components/marketing/AppDownloadBanner';
import PoseOfTheDay from '../components/home/PoseOfTheDay';

import { getPoseImagePosition } from '../utils/imageMap';
import { useDashboardLink } from '../hooks/useDashboardLink';

const fadeInUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const stagger = (i, base = 0.07) => ({
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5, delay: i * base, ease: [0.16, 1, 0.3, 1] },
});

/* Shared section shell keeps rhythm and container widths identical everywhere */
function Section({ children, className = '', tone = 'page', id }) {
  const tones = {
    page: '',
    panel: 'bg-white dark:bg-dark-900',
    muted: 'bg-surface-100/70 dark:bg-dark-900/60',
    ink: 'bg-dark-950 text-dark-200',
  };
  return (
    <section id={id} className={`relative overflow-hidden py-18 sm:py-20 lg:py-28 ${tones[tone]} ${className}`}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, subtitle, align = 'center', onInk = false }) {
  return (
    <motion.div
      {...fadeInUp}
      className={`mb-12 max-w-2xl lg:mb-16 ${align === 'center' ? 'mx-auto text-center' : ''}`}
    >
      {eyebrow && <p className={`eyebrow mb-3 ${onInk ? '!text-accent-300' : ''}`}>{eyebrow}</p>}
      <h2 className={`heading-display text-[1.75rem] sm:text-4xl ${onInk ? 'text-white' : 'text-body'}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-[0.9375rem] leading-relaxed sm:text-base ${onInk ? 'text-dark-400' : 'text-muted'}`}>
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}

/* ==========================================================================
   Hero — the photography now covers the full width and height of the section.
   ========================================================================== */
function HeroSection() {
  const navigate = useNavigate();
  const { signedIn, goToDashboard } = useDashboardLink();

  return (
    <section className="relative isolate -mt-16 flex min-h-[min(100svh,46rem)] items-center overflow-hidden lg:-mt-18">
      <HeroSlider />

      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pb-28 lg:pt-36">
        <div className="max-w-2xl">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-300" aria-hidden="true" />
            Adaptive yoga, guided by AI
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="heading-display text-[2.6rem] leading-[1.03] text-white sm:text-6xl lg:text-7xl"
          >
            Yoga that adapts
            <span className="block text-accent-300">to you.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="mt-6 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg"
          >
            Stop scrolling through endless videos. Tell Yogara how you feel today and get a session
            built around your mood, your energy and the minutes you actually have.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            {signedIn ? (
              <Button size="lg" icon={ArrowRight} iconPosition="right" onClick={goToDashboard}>
                Go to Dashboard
              </Button>
            ) : (
              <Button size="lg" icon={ArrowRight} iconPosition="right" onClick={() => navigate('/register')}>
                Start your practice
              </Button>
            )}
            <Button variant="glass" size="lg" onClick={() => navigate('/yoga')}>
              Explore the library
            </Button>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.42 }}
            className="mt-12 flex flex-wrap gap-x-10 gap-y-5 border-t border-white/15 pt-7"
          >
            {[
              { value: '30+', label: 'Guided poses' },
              { value: '7', label: 'Session types' },
              { value: 'Free', label: 'To get started' },
            ].map(({ value, label }) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="heading-display text-2xl text-white sm:text-3xl">{value}</dd>
                <dd className="mt-1 text-xs uppercase tracking-[0.12em] text-white/60">{label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
function HowItWorksSection() {
  const steps = [
    { step: '01', title: 'Tell us how you feel', description: 'Share your mood, stress, energy and the time you have. Yogara meets you where you are today.', icon: Heart },
    { step: '02', title: 'Get your session', description: 'A practice is assembled for you — the right poses, the right order, the right intensity.', icon: Sparkles },
    { step: '03', title: 'Practise with guidance', description: 'Follow along pose by pose with timing, breath cues and clear instructions at every step.', icon: Camera },
    { step: '04', title: 'Watch it compound', description: 'Every session sharpens your recommendations. Consistency becomes the easy part.', icon: BarChart3 },
  ];

  return (
    <Section id="how-it-works" tone="panel">
      <YogaBackground variant="section" />
      <SectionHeading
        eyebrow="How it works"
        title="Four steps to a practice that fits"
        subtitle="No more guessing which video to pick. Yogara does the choosing so you can do the practising."
      />

      <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {steps.map((item, i) => (
          <motion.li key={item.step} {...stagger(i)} className="relative h-full">
            <div className="flex h-full flex-col rounded-2xl border border-app bg-surface-50 p-6 transition-colors duration-300 hover:border-primary-300 dark:bg-dark-800 dark:hover:border-primary-500/40">
              <div className="mb-5 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold text-accent-800 dark:text-accent-300">
                  {item.step}
                </span>
              </div>
              <h3 className="mb-2 text-base font-semibold text-body">{item.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{item.description}</p>
            </div>

            {i < steps.length - 1 && (
              <ChevronRight
                className="absolute -right-4 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-surface-400 lg:block dark:text-dark-600"
                aria-hidden="true"
              />
            )}
          </motion.li>
        ))}
      </ol>

      <div className="mt-12 text-center">
        <Button as={Link} to="/how-it-works" variant="secondary" icon={ArrowRight} iconPosition="right">
          See the full process
        </Button>
      </div>
    </Section>
  );
}

/* ========================================================================== */
function FeaturesSection() {
  const features = [
    { icon: Brain, title: 'Sessions built for today', description: 'Mood, energy, goals, available time and your history all feed into what you practise next.' },
    { icon: Sparkles, title: 'An assistant that knows yoga', description: 'Ask about a pose, a modification or a routine and get a clear, grounded answer.' },
    { icon: Camera, title: 'Optional form feedback', description: 'Turn on your camera for alignment cues. Entirely optional — every session works without it.' },
    { icon: BarChart3, title: 'Progress worth watching', description: 'Flexibility, balance, consistency and time on the mat, tracked without the spreadsheet.' },
    { icon: Map, title: 'A journey with a map', description: 'Travel from Rishikesh to Kerala, unlocking practices and cultural context as you go.' },
    { icon: Trophy, title: 'Streaks that stick', description: 'Earn XP, keep your streak alive and take on weekly challenges that keep momentum going.' },
  ];

  return (
    <Section id="features">
      <YogaBackground variant="minimal" />
      <SectionHeading
        eyebrow="Features"
        title="Everything your practice needs"
        subtitle="Thoughtful tools that stay out of the way, so the practice stays the point."
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {features.map((feature, i) => (
          <motion.article
            key={feature.title}
            {...stagger(i, 0.06)}
            className="group h-full rounded-2xl border border-app surface-panel p-6 shadow-app transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40"
          >
            <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-500/15 dark:text-primary-300 dark:group-hover:bg-primary-500 dark:group-hover:text-dark-950">
              <feature.icon className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
            <h3 className="mb-2 text-base font-semibold text-body">{feature.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{feature.description}</p>
          </motion.article>
        ))}
      </div>
    </Section>
  );
}

/* ========================================================================== */
function ExploreSection() {
  const poses = [
    { name: 'Mountain Pose', sanskrit: 'Tadasana', img: '/images/poses/mountain-pose.jpg' },
    { name: 'Tree Pose', sanskrit: 'Vrksasana', img: '/images/poses/tree-pose.jpg' },
    { name: 'Warrior II', sanskrit: 'Virabhadrasana II', img: '/images/poses/warrior-ii.jpg' },
    { name: 'Downward Dog', sanskrit: 'Adho Mukha Svanasana', img: '/images/poses/downward-facing-dog.jpg' },
  ];

  return (
    <Section tone="panel">
      <SectionHeading
        eyebrow="The library"
        title="Explore the pose collection"
        subtitle="From Mountain Pose to Warrior III — each entry carries instructions, breath guidance, benefits and the mistakes to watch for."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {poses.map((pose, i) => (
          <motion.div key={pose.name} {...stagger(i)}>
            <Link
              to="/yoga"
              className="group relative block overflow-hidden rounded-2xl border border-app shadow-app transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated"
            >
              <ImageWithFallback
                src={pose.img}
                alt={pose.name}
                fit="cover"
                position={getPoseImagePosition({ imageUrl: pose.img })}
                className="aspect-[3/4] w-full"
                imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                sizes="(max-width: 1024px) 50vw, 25vw"
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-950/85 via-dark-950/15 to-transparent" aria-hidden="true" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="text-sm font-semibold text-white sm:text-base">{pose.name}</h3>
                <p className="mt-0.5 font-serif text-xs italic text-white/70">{pose.sanskrit}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Button as={Link} to="/yoga" icon={ArrowRight} iconPosition="right">
          Browse all poses
        </Button>
      </div>
    </Section>
  );
}

/* ========================================================================== */
function TestimonialsSection() {
  const testimonials = [
    { name: 'Priya M.', role: 'Practises daily', content: 'It changed how I approach my morning. I stopped deciding what to do and just started doing it.', rating: 5 },
    { name: 'James K.', role: 'Software engineer', content: 'The ten-minute desk sessions are the whole reason I kept going. Small space, small window, still effective.', rating: 5 },
    { name: 'Sarah L.', role: 'Returning to the mat', content: 'Coming back after an injury was daunting. Starting gentle and building up made it feel possible again.', rating: 5 },
  ];

  return (
    <Section tone="muted">
      <YogaBackground variant="minimal" />
      <SectionHeading
        eyebrow="Community"
        title="What practitioners say"
        subtitle="A few words from people who found their rhythm."
      />

      <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
        {testimonials.map((t, i) => (
          <motion.figure
            key={t.name}
            {...stagger(i)}
            className="flex h-full flex-col rounded-2xl border border-app surface-panel p-6 shadow-app"
          >
            <Quote className="mb-4 h-7 w-7 text-accent-400/70" aria-hidden="true" />
            <blockquote className="flex-1 text-[0.9375rem] leading-relaxed text-body">{t.content}</blockquote>
            <figcaption className="mt-5 border-t border-app pt-4">
              <div className="mb-2 flex gap-0.5" aria-label={`${t.rating} out of 5`}>
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} className="h-3.5 w-3.5 fill-accent-400 text-accent-400" aria-hidden="true" />
                ))}
              </div>
              <div className="text-sm font-semibold text-body">{t.name}</div>
              <div className="text-xs text-subtle">{t.role}</div>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </Section>
  );
}

/* ========================================================================== */
function FAQSection() {
  const [open, setOpen] = useState(0);

  const faqs = [
    { question: 'Is Yogara suitable for complete beginners?', answer: 'Yes. Yogara adapts to your experience level — beginners get gentle, foundational poses, and new shapes are introduced only as your confidence and mobility build.' },
    { question: 'How does the personalisation actually work?', answer: 'Yogara weighs your current mood, stress, energy, available time, environment, goals and practice history, then scores every pose in the library to assemble the session that fits your state right now.' },
    { question: 'Does pose detection need special equipment?', answer: 'No — a standard webcam or phone camera is enough. It identifies body landmarks to offer alignment cues, and it is entirely optional. Every session works fully without it.' },
    { question: 'Is Yogara a medical product?', answer: 'No. Yogara is a wellness companion. It does not diagnose conditions, prescribe treatment or replace medical advice. If you have an injury or health concern, speak to a healthcare professional first.' },
    { question: 'Can I practise at my desk?', answer: 'Yes. Set your environment to “office” and Yogara selects poses that work in a chair or a small space — seated breathing, neck and shoulder mobility, and gentle stretches.' },
    { question: 'What happens to my data?', answer: 'It is stored securely and used only to improve your own recommendations. We do not sell or share your personal information with third parties.' },
  ];

  return (
    <Section id="faq" tone="panel">
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow="Questions" title="Frequently asked" />

        <div className="space-y-3">
          {faqs.map((faq, i) => {
            const isOpen = open === i;
            return (
              <motion.div
                key={faq.question}
                {...stagger(i, 0.04)}
                className={`overflow-hidden rounded-2xl border transition-colors duration-300 ${
                  isOpen ? 'border-primary-300 dark:border-primary-500/40' : 'border-app'
                }`}
              >
                <h3>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-surface-100/70 dark:hover:bg-dark-800/60"
                  >
                    <span className="text-[0.9375rem] font-semibold text-body">{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

/* ========================================================================== */
/* ========================================================================== */
function PoseOfTheDaySection() {
  return (
    <Section>
      <SectionHeading
        eyebrow="Daily inspiration"
        title="Today's featured pose"
        subtitle="A daily dose of mindful movement — explore a new pose each day and deepen your practice."
      />
      <PoseOfTheDay />
    </Section>
  );
}



/* ========================================================================== */
function AppDownloadSection() {
  return (
    <Section tone="panel">
      <AppDownloadBanner />
    </Section>
  );
}

/* ========================================================================== */
function CTASection() {
  const { signedIn: signedInCta, goToDashboard: goToDashboardCta } = useDashboardLink();
  return (
    <section className="relative isolate overflow-hidden">
      <ImageWithFallback
        src="/images/hero/slide-3.jpg"
        alt=""
        fit="cover"
        position="center 55%"
        className="absolute inset-0 h-full w-full"
      />
      <span className="absolute inset-0 bg-dark-950/80" aria-hidden="true" />
      <span className="absolute inset-0 bg-primary-900/35 mix-blend-multiply" aria-hidden="true" />

      <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:py-28">
        <motion.div {...fadeInUp}>
          <Leaf className="mx-auto mb-6 h-8 w-8 text-accent-300" aria-hidden="true" />
          <h2 className="heading-display text-[1.875rem] text-white sm:text-4xl lg:text-5xl">
            Begin your practice today
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[0.9375rem] leading-relaxed text-white/75 sm:text-base">
            One session is all it takes to feel the difference between practising and just watching.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            {signedInCta ? (
              <Button size="xl" icon={ArrowRight} iconPosition="right" onClick={goToDashboardCta}>
                Go to Dashboard
              </Button>
            ) : (
              <Button as={Link} to="/register" size="xl" icon={ArrowRight} iconPosition="right">
                Start free
              </Button>
            )}
            <Button as={Link} to="/how-it-works" variant="glass" size="xl">
              How it works
            </Button>
          </div>

          <p className="mt-7 inline-flex items-center gap-2 text-xs text-white/55">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            No card required · Your data stays yours
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <ExploreSection />
      <PoseOfTheDaySection />

      <TestimonialsSection />
      <AppDownloadSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
