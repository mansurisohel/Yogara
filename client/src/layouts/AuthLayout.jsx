import { Outlet, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Quote } from 'lucide-react';
import ThemeToggle from '../components/ui/ThemeToggle';
import YogaraLogo from '../components/brand/YogaraLogo';
import YogaBackground from '../components/ui/YogaBackground';
import ImageWithFallback from '../components/media/ImageWithFallback';

/**
 * AuthLayout — a dedicated, chrome-free shell for login / register / password
 * recovery. Deliberately renders no site navbar and no footer so the only
 * things on screen are the brand and the form.
 *
 * Desktop: a two-column split — brand imagery on the left, form on the right.
 * Mobile:  a single centred column; the imagery panel is dropped entirely.
 */

const PANELS = {
  '/login': {
    image: '/images/hero/slide-2.jpg',
    position: 'center 35%',
    quote: 'The practice is always waiting for you, exactly where you left it.',
    caption: 'Pick up your streak',
  },
  '/register': {
    image: '/images/hero/slide-1.jpg',
    position: 'center 40%',
    quote: 'Yoga that adapts to you — not the other way around.',
    caption: 'Begin in under a minute',
  },
  default: {
    image: '/images/hero/slide-4.jpg',
    position: 'center 38%',
    quote: 'Every breath is a chance to begin again.',
    caption: 'We’ll get you back in',
  },
};

export default function AuthLayout() {
  const { pathname } = useLocation();
  const panel = PANELS[pathname] || PANELS.default;

  return (
    <div className="relative flex min-h-dvh surface-page">
      {/* ---------------- Brand / imagery panel (desktop only) ------------- */}
      <aside className="relative hidden w-[46%] shrink-0 overflow-hidden lg:block xl:w-1/2">
        <ImageWithFallback
          src={panel.image}
          alt=""
          fit="cover"
          position={panel.position}
          eager
          className="absolute inset-0 h-full w-full"
        />

        {/* Brand-tinted scrim so the copy always reads */}
        <span
          className="absolute inset-0 bg-gradient-to-br from-primary-900/85 via-primary-800/65 to-dark-950/85"
          aria-hidden="true"
        />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Link to="/" aria-label="Yogara home" className="w-fit rounded-lg">
            <YogaraLogo variant="lockup" size="3xl" tone="dark" />
          </Link>

          <figure className="enter enter-2 max-w-md">
            <Quote className="mb-4 h-8 w-8 text-accent-300/80" aria-hidden="true" />
            <blockquote className="heading-display text-2xl leading-snug text-white xl:text-3xl">
              {panel.quote}
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3 text-sm text-white/70">
              <span className="h-px w-10 bg-accent-300/70" aria-hidden="true" />
              {panel.caption}
            </figcaption>
          </figure>

          <div className="flex items-center gap-6 text-xs text-white/60">
            <span>30+ guided poses</span>
            <span aria-hidden="true">•</span>
            <span>Adapts to your mood</span>
            <span aria-hidden="true">•</span>
            <span>Free to start</span>
          </div>
        </div>
      </aside>

      {/* ---------------------------- Form column -------------------------- */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <YogaBackground variant="auth" className="lg:hidden" />

        <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-muted transition-colors hover:text-body"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Back to site</span>
            <span className="sm:hidden">Back</span>
          </Link>
          <ThemeToggle />
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-12 pt-2 sm:px-8">
          <div className="w-full max-w-[26rem]">
            {/* Mobile-only brand lockup, since the aside is hidden there */}
            <Link to="/" aria-label="Yogara home" className="mb-8 flex justify-center lg:hidden">
              <YogaraLogo variant="lockup" size="2xl" />
            </Link>

            <div className="enter">
              <Outlet />
            </div>
          </div>
        </main>

        <footer className="relative z-10 px-5 pb-6 text-center text-xs text-subtle sm:px-8">
          &copy; {new Date().getFullYear()} Yogara · Yoga that adapts to you.
        </footer>
      </div>
    </div>
  );
}
