import { Bell, Flame, Trophy, TrendingUp, Award, Map, Target, Lightbulb, Info, Sparkles } from 'lucide-react';

/** Icon + colour treatment for each notification type. */
export const TYPE_META = {
  welcome: { icon: Sparkles, tone: 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200' },
  reminder: { icon: Bell, tone: 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200' },
  streak: { icon: Flame, tone: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300' },
  milestone: { icon: Trophy, tone: 'bg-accent-100 text-accent-800 dark:bg-accent-500/20 dark:text-accent-200' },
  level_up: { icon: TrendingUp, tone: 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200' },
  badge: { icon: Award, tone: 'bg-accent-100 text-accent-800 dark:bg-accent-500/20 dark:text-accent-200' },
  journey: { icon: Map, tone: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' },
  challenge: { icon: Target, tone: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300' },
  tip: { icon: Lightbulb, tone: 'bg-surface-200 text-muted dark:bg-dark-700 dark:text-dark-200' },
  system: { icon: Info, tone: 'bg-surface-200 text-muted dark:bg-dark-700 dark:text-dark-200' },
};

export const metaFor = (type) => TYPE_META[type] || TYPE_META.system;
