import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[min(95vw,72rem)]',
};

export default function Modal({ isOpen, onClose, title, description, children, footer, size = 'md' }) {
  const panelRef = useRef(null);

  // Keep the latest onClose in a ref. It used to be an effect dependency, and since
  // callers pass an inline function it changed on EVERY parent render — re-running the
  // effect and re-focusing the dialog panel, which stole focus from any <input> inside
  // after each keystroke (you could only type one character at a time).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Lock scroll, close on Escape, and focus the panel — once per open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-dark-950/60 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.97, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className={`relative flex w-full flex-col overflow-hidden rounded-t-3xl border border-app shadow-elevated outline-none sm:rounded-3xl ${sizes[size]} surface-panel max-h-[92dvh] sm:max-h-[86dvh]`}
          >
            {/* Mobile grab handle */}
            <span className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-app sm:hidden" style={{ backgroundColor: 'var(--app-border-strong)' }} />

            {title && (
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-app px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-body sm:text-lg">{title}</h3>
                  {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="-mr-1.5 shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-200/70 hover:text-body dark:hover:bg-dark-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>

            {footer && (
              <div className="shrink-0 border-t border-app px-5 py-4 sm:px-6 safe-area-inset">{footer}</div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
