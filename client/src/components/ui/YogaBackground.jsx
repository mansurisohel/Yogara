/**
 * YogaBackground — subtle mandala / lotus line-art washes.
 *
 * Everything is absolutely positioned inside an `overflow-hidden`, `inset-0`
 * wrapper and sits behind content via a negative z-index, so decorations can
 * never add to the page's scroll width. The parent must be `relative`.
 */

const CONFIGS = {
  hero: { opacity: 0.1, scale: 1.25, corners: true, orb: true },
  auth: { opacity: 0.085, scale: 1.0, corners: true, orb: true },
  dashboard: { opacity: 0.05, scale: 0.85, corners: true, orb: false },
  journey: { opacity: 0.08, scale: 1.05, corners: true, orb: true },
  library: { opacity: 0.055, scale: 0.8, corners: true, orb: false },
  minimal: { opacity: 0.045, scale: 0.7, corners: false, orb: false },
  section: { opacity: 0.06, scale: 0.9, corners: true, orb: false },
};

function Mandala({ className, size, opacity, style }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 240 240"
      fill="none"
      style={{ opacity, ...style }}
      aria-hidden="true"
    >
      <g className="text-primary-600 dark:text-primary-300" stroke="currentColor" fill="none">
        {/* Eight lotus petals radiating from the centre */}
        {Array.from({ length: 8 }).map((_, i) => (
          <path
            key={i}
            d="M120 120 C104 92 104 60 120 34 C136 60 136 92 120 120Z"
            strokeWidth="0.9"
            transform={`rotate(${i * 45} 120 120)`}
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <path
            key={`i${i}`}
            d="M120 120 C111 102 111 82 120 66 C129 82 129 102 120 120Z"
            strokeWidth="0.5"
            transform={`rotate(${i * 45 + 22.5} 120 120)`}
          />
        ))}
        <circle cx="120" cy="120" r="14" strokeWidth="0.7" />
        <circle cx="120" cy="120" r="30" strokeWidth="0.5" />
        <circle cx="120" cy="120" r="58" strokeWidth="0.4" />
        <circle cx="120" cy="120" r="96" strokeWidth="0.3" />
      </g>
      <g className="text-accent-500 dark:text-accent-300" stroke="currentColor" fill="none">
        <circle cx="120" cy="120" r="112" strokeWidth="0.5" strokeDasharray="3 7" />
      </g>
    </svg>
  );
}

export default function YogaBackground({ variant = 'minimal', className = '' }) {
  const c = CONFIGS[variant] || CONFIGS.minimal;

  return (
    <div
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {c.corners && (
        <>
          <Mandala
            className="absolute -right-24 -top-28 sm:-right-16 sm:-top-20"
            size={340 * c.scale}
            opacity={c.opacity}
            style={{ animation: 'float 16s ease-in-out infinite' }}
          />
          <Mandala
            className="absolute -bottom-28 -left-28 hidden sm:block"
            size={300 * c.scale}
            opacity={c.opacity * 0.85}
            style={{ animation: 'float 22s ease-in-out infinite reverse' }}
          />
        </>
      )}

      {c.orb && (
        <>
          <span className="absolute -top-32 right-1/4 h-80 w-80 rounded-full bg-primary-300/20 blur-3xl dark:bg-primary-500/10" />
          <span className="absolute bottom-0 -left-20 h-72 w-72 rounded-full bg-accent-300/18 blur-3xl dark:bg-accent-500/8" />
        </>
      )}
    </div>
  );
}
