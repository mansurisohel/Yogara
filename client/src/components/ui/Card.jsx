import { motion } from 'framer-motion';

const motionCache = new Map();
function getMotion(As) {
  if (typeof As === 'string' && motion[As]) return motion[As];
  if (!motionCache.has(As)) motionCache.set(As, (motion.create || motion)(As));
  return motionCache.get(As);
}

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
  xl: 'p-7 sm:p-10',
};

const tones = {
  default: 'surface-panel border',
  muted: 'surface-muted border border-app',
  outline: 'bg-transparent border border-app',
  primary:
    'bg-primary-50/70 border border-primary-200/70 dark:bg-primary-500/10 dark:border-primary-500/25',
  accent:
    'bg-accent-50/70 border border-accent-200/70 dark:bg-accent-500/10 dark:border-accent-500/25',
};

export default function Card({
  children,
  className = '',
  hover = false,
  padding = 'md',
  tone = 'default',
  as: As = 'div',
  ...props
}) {
  const Component = hover ? getMotion(As) : As;
  const motionProps = hover
    ? {
        whileHover: { y: -4 },
        transition: { type: 'spring', stiffness: 300, damping: 24 },
      }
    : {};

  return (
    <Component
      className={[
        'rounded-2xl shadow-app overflow-hidden',
        tones[tone] || tones.default,
        hover ? 'transition-shadow duration-300 hover:shadow-elevated' : '',
        paddings[padding] ?? paddings.md,
        className,
      ].join(' ')}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}
