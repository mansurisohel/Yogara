import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../hooks/useTheme';

/**
 * ThemeToggle — single source of truth for the light/dark switch so every
 * surface (public nav, dashboard, auth) behaves and looks identical.
 */
export default function ThemeToggle({ className = '', onPhoto = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={[
        'relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
        onPhoto
          ? 'text-white/90 hover:bg-white/15 hover:text-white'
          : 'text-muted hover:bg-surface-200/70 hover:text-body dark:hover:bg-dark-700/70',
        className,
      ].join(' ')}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'sun' : 'moon'}
          initial={{ opacity: 0, rotate: -80, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 80, scale: 0.6 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
