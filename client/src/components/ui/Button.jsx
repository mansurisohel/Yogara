import { motion } from 'framer-motion';

/**
 * `motion(Link)` creates a brand-new component type. Doing that inside render
 * (as this used to) gives React a different component on every render, so
 * every `<Button as={Link}>` was unmounted and remounted each time its parent
 * re-rendered — losing hover/focus state. Cache one per element type instead.
 */
const motionCache = new WeakMap();
function getMotionComponent(As) {
  if (!As) return motion.button;
  let Component = motionCache.get(As);
  if (!Component) {
    Component = (motion.create || motion)(As);
    motionCache.set(As, Component);
  }
  return Component;
}

const variants = {
  primary:
    'bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white shadow-sm hover:shadow-md ' +
    'dark:bg-primary-300 dark:hover:bg-primary-200 dark:active:bg-primary-400 dark:text-dark-950',
  secondary:
    'bg-white text-primary-700 border border-surface-300 hover:bg-surface-100 hover:border-surface-400 ' +
    'dark:bg-dark-800 dark:text-primary-200 dark:border-dark-600 dark:hover:bg-dark-700 dark:hover:border-dark-500',
  ghost:
    'bg-transparent text-body hover:bg-surface-200/70 dark:hover:bg-dark-700/70',
  outline:
    'bg-transparent border border-primary-500 text-primary-700 hover:bg-primary-50 ' +
    'dark:border-primary-400 dark:text-primary-200 dark:hover:bg-primary-500/15',
  accent:
    'bg-accent-500 hover:bg-accent-600 active:bg-accent-700 text-accent-900 shadow-sm hover:shadow-md ' +
    'dark:bg-accent-300 dark:hover:bg-accent-200 dark:text-dark-950',
  danger:
    'bg-red-600 hover:bg-red-700 text-white shadow-sm dark:bg-red-500 dark:hover:bg-red-600',
  /* For use on photography / dark hero overlays */
  glass:
    'bg-white/12 text-white border border-white/30 backdrop-blur-md hover:bg-white/22 hover:border-white/50',
};

const sizes = {
  sm: 'h-9 px-3.5 text-[0.8125rem] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-13 px-7 text-[0.9375rem] gap-2 rounded-xl',
  xl: 'h-15 px-8 text-base gap-2.5 rounded-2xl',
};

const iconSizes = { sm: 'h-4 w-4', md: 'h-4 w-4', lg: 'h-[18px] w-[18px]', xl: 'h-5 w-5' };

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon,
  iconPosition = 'left',
  as: As,
  ...props
}) {
  const isDisabled = disabled || loading;
  const Component = getMotionComponent(As);

  return (
    <Component
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { y: 0, scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={[
        'relative inline-flex items-center justify-center whitespace-nowrap font-semibold',
        'transition-colors duration-200 select-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        fullWidth ? 'w-full' : 'max-w-full',
        isDisabled ? 'opacity-55 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
        className,
      ].join(' ')}
      disabled={As ? undefined : isDisabled}
      aria-busy={loading || undefined}
      aria-disabled={isDisabled || undefined}
      {...props}
    >
      {loading && (
        <svg className={`animate-spin ${iconSizes[size]}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path
            className="opacity-90"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {Icon && iconPosition === 'left' && !loading && <Icon className={iconSizes[size]} aria-hidden="true" />}
      {children && <span className="truncate">{children}</span>}
      {Icon && iconPosition === 'right' && !loading && <Icon className={iconSizes[size]} aria-hidden="true" />}
    </Component>
  );
}
