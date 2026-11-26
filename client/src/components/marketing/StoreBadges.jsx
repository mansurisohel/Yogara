/**
 * App Store / Google Play badges.
 *
 * Built as real markup (an <a> with an inline SVG mark plus live text) rather
 * than one big SVG with <text>, so they:
 *   - render identically everywhere (no dependency on SVG font fallback),
 *   - keep the two badges exactly the same size and baseline,
 *   - scale down gracefully on narrow phones (each badge flexes to fill its
 *     half of the row; text never wraps or clips).
 *
 * Replace the default `href`s with your real store listings before launch.
 */

// Apple logo (Simple Icons, 24x24 viewBox).
const APPLE_PATH =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';

function AppleMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d={APPLE_PATH} fill="#fff" />
    </svg>
  );
}

// Google Play mark: four coloured facets of the play triangle (viewBox 0 0 24 26).
function PlayMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 26" className={className} aria-hidden="true" focusable="false">
      <path d="M1.1 1.2C.8 1.6.6 2.1.6 2.8v20.4c0 .7.2 1.2.5 1.6L12.6 13 1.1 1.2z" fill="#00A0FF" />
      <path d="M16.4 16.8 12.6 13l3.8-3.8 4.9 2.8c1.4.8 1.4 2 0 2.8l-4.9 2z" fill="#FFCE00" />
      <path d="M16.4 16.8 12.6 13 1.1 24.8c.4.5 1.1.5 1.9.1l13.4-8.1z" fill="#F03A4A" />
      <path d="M16.4 9.2 3 1.1c-.8-.4-1.5-.4-1.9.1L12.6 13l3.8-3.8z" fill="#00D26A" />
    </svg>
  );
}

const base =
  'group inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2.5 rounded-xl border border-white/25 bg-black px-3.5 ' +
  'text-left text-white shadow-[0_1px_0_rgba(255,255,255,0.06)_inset] transition-all duration-200 ' +
  'hover:-translate-y-0.5 hover:border-white/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-dark-950 sm:flex-none sm:w-44';

const small = 'block text-[0.5625rem] font-medium uppercase leading-none tracking-[0.06em] text-white/75 sm:text-[0.625rem]';
const large = 'block whitespace-nowrap text-[1.0625rem] font-semibold leading-none tracking-tight sm:text-[1.1875rem]';
const fontStack = { fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" };

export function AppStoreBadge({ href = 'https://apps.apple.com', className = '' }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Download Yogara on the App Store" className={`${base} ${className}`} style={fontStack}>
      <AppleMark className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
      <span className="min-w-0 space-y-1">
        <span className={small} style={{ textTransform: 'none', letterSpacing: '0.02em' }}>Download on the</span>
        <span className={large}>App Store</span>
      </span>
    </a>
  );
}

export function GooglePlayBadge({ href = 'https://play.google.com/store', className = '' }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Get Yogara on Google Play" className={`${base} ${className}`} style={fontStack}>
      <PlayMark className="h-6 w-auto shrink-0 sm:h-7" />
      <span className="min-w-0 space-y-1">
        <span className={small}>Get it on</span>
        <span className={large}>Google Play</span>
      </span>
    </a>
  );
}
