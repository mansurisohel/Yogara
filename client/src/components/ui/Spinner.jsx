/**
 * Spinner — a breathing lotus mark rather than a generic ring, so loading
 * states stay on-brand.
 */
export default function Spinner({ fullScreen = false, label = 'Loading', size = 'md', className = '' }) {
  const px = { sm: 28, md: 44, lg: 64 }[size] || 44;

  const mark = (
    <span className="inline-flex flex-col items-center gap-3">
      <span className="relative inline-flex items-center justify-center" style={{ width: px, height: px }}>
        <span
          className="absolute inset-0 rounded-full bg-primary-400/25"
          style={{ animation: 'breathe 2.4s ease-in-out infinite' }}
        />
        <svg width={px * 0.62} height={px * 0.62} viewBox="0 0 48 48" fill="none" className="relative animate-spin [animation-duration:1.6s]" aria-hidden="true">
          <circle cx="24" cy="24" r="19" stroke="currentColor" strokeWidth="4" className="text-primary-500/20" />
          <path d="M43 24a19 19 0 0 0-19-19" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-500" />
        </svg>
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center surface-page" role="status" aria-live="polite">
        {mark}
      </div>
    );
  }

  return (
    <div className={`flex w-full items-center justify-center py-20 ${className}`} role="status" aria-live="polite">
      {mark}
    </div>
  );
}
