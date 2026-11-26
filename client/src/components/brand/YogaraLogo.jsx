/**
 * YogaraLogo — renders the official Yogara logo artwork.
 *
 * variant: "full"     → lotus mark + "Yogara" wordmark (default, used in nav)
 *          "lockup"   → mark + wordmark + "Yoga That Adapts to You." tagline
 *          "icon"     → lotus mark only
 *          "wordmark" → "Yogara" only
 *
 * tone:    "auto"  → dark artwork in light mode, light artwork in dark mode
 *          "dark"  → always the light artwork (for dark/photo backgrounds)
 *          "light" → always the dark artwork (for light backgrounds)
 *
 * Both artwork tones are rendered and cross-faded with CSS so the swap is
 * instant on theme change and needs no JS state.
 */

const ART = {
  full: { src: '/brand/yogara-logo.png', light: '/brand/yogara-logo-light.png', ratio: 720 / 662 },
  lockup: { src: '/brand/yogara-logo-full.png', light: '/brand/yogara-logo-full-light.png', ratio: 848 / 788 },
  icon: { src: '/brand/yogara-mark.png', light: '/brand/yogara-mark-light.png', ratio: 512 / 411 },
  wordmark: { src: '/brand/yogara-wordmark.png', light: '/brand/yogara-wordmark-light.png', ratio: 600 / 207 },
};

// Rendered height in px, per size token.
const SIZES = {
  xs: 22,
  sm: 30,
  md: 38,
  lg: 48,
  xl: 64,
  '2xl': 88,
  '3xl': 120,
};

export default function YogaraLogo({
  variant = 'full',
  size = 'md',
  tone = 'auto',
  className = '',
  title = 'Yogara',
  // legacy prop kept so existing call sites (`<YogaraLogo dark />`) keep working
  dark,
}) {
  const art = ART[variant] || ART.full;
  const height = typeof size === 'number' ? size : SIZES[size] || SIZES.md;
  const width = Math.round(height * art.ratio);
  const resolvedTone = dark ? 'dark' : tone;

  // Same trap as the position utilities: `inline-block` and a caller-supplied
  // `hidden` / `block` / `flex` all set `display`, so with equal specificity the
  // winner comes down to Tailwind's stylesheet order rather than intent — which
  // silently defeats responsive `hidden lg:block` toggles. Only supply a default
  // display when the caller hasn't asked for one.
  const hasDisplay = /(^|\s)(hidden|block|inline-block|inline-flex|flex|grid|contents)(\s|$)/.test(className);

  // Which artwork shows in which theme.
  const showDarkArt = resolvedTone !== 'dark'; // dark ink artwork
  const showLightArt = resolvedTone !== 'light'; // pale artwork

  return (
    <span
      className={`relative ${hasDisplay ? '' : 'inline-block'} shrink-0 select-none ${className}`}
      style={{ height, width }}
      role="img"
      aria-label={title}
    >
      {showDarkArt && (
        <img
          src={art.src}
          alt=""
          aria-hidden="true"
          draggable="false"
          width={width}
          height={height}
          className={`logo-img absolute inset-0 h-full w-full transition-opacity duration-300 ${
            resolvedTone === 'auto' ? 'opacity-100 dark:opacity-0' : 'opacity-100'
          }`}
        />
      )}
      {showLightArt && (
        <img
          src={art.light}
          alt=""
          aria-hidden="true"
          draggable="false"
          width={width}
          height={height}
          className={`logo-img absolute inset-0 h-full w-full transition-opacity duration-300 ${
            resolvedTone === 'auto' ? 'opacity-0 dark:opacity-100' : 'opacity-100'
          }`}
        />
      )}
    </span>
  );
}
