import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

/**
 * EmptyState — polished placeholder for sections with no data yet.
 * Supports an icon, title, description, and an optional CTA action.
 */
export default function EmptyState({
  icon: Icon = Sparkles,
  title = 'Nothing here yet',
  message,
  action,
  className = '',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center ${className}`}
    >
      {/* Icon container with soft background */}
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </span>

      <h3 className="mb-2 text-lg font-semibold text-body">{title}</h3>

      {message && (
        <p className="mb-6 max-w-xs text-sm leading-relaxed text-muted">{message}</p>
      )}

      {action && <div className="mt-1">{action}</div>}
    </motion.div>
  );
}
