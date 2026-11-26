import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Clock, Leaf, ArrowRight } from 'lucide-react';
import Button from '../ui/Button';

const PRACTICES = [
  {
    title: 'Stress Relief Flow',
    duration: '15 min',
    difficulty: 'Beginner',
    description: 'A calming sequence designed to help you slow down, release tension, and reset your mind.',
    icon: Leaf,
  },
  {
    title: 'Morning Energy',
    duration: '20 min',
    difficulty: 'Beginner',
    description: 'Wake up your body with gentle stretches and energizing poses to start your day right.',
    icon: Leaf,
  },
  {
    title: 'Flexibility Flow',
    duration: '25 min',
    difficulty: 'Intermediate',
    description: 'Open your hips, hamstrings, and shoulders with this deep stretch sequence.',
    icon: Leaf,
  },
];

/**
 * Picks a practice suggestion based on the time of day.
 */
function pickPractice() {
  const h = new Date().getHours();
  if (h < 12) return PRACTICES[1]; // Morning Energy
  if (h < 18) return PRACTICES[2]; // Flexibility Flow
  return PRACTICES[0]; // Stress Relief
}

const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
};

/**
 * TodaysPractice — homepage card for non-logged-in users showing a
 * recommended session based on time of day. Authentic design system tokens.
 */
export default function TodaysPractice() {
  const practice = pickPractice();
  const IconComp = practice.icon;

  return (
    <motion.div {...fadeInUp}>
      <div className="overflow-hidden rounded-2xl border border-app surface-panel shadow-app">
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
              <IconComp className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow mb-1">Today's Practice</p>
              <h3 className="text-xl font-semibold text-body sm:text-2xl">{practice.title}</h3>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {practice.duration}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800 dark:bg-primary-500/15 dark:text-primary-200">
              {practice.difficulty}
            </span>
          </div>

          <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">
            {practice.description}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button as={Link} to="/register" icon={Play} size="lg">
              Start Session
            </Button>
            <Button as={Link} to="/how-it-works" variant="secondary" icon={ArrowRight} iconPosition="right">
              Learn More
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
