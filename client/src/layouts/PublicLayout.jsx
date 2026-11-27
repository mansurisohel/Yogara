import { useState, useEffect } from 'react';
import { Outlet, Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight, Mail, Phone, MapPin } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDashboardLink } from '../hooks/useDashboardLink';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';
import NotificationBell from '../components/notifications/NotificationBell';
import NotificationToasts from '../components/notifications/NotificationToasts';
import UserMenu from '../components/layout/UserMenu';
import YogaraLogo from '../components/brand/YogaraLogo';
import NewsletterSignup from '../components/marketing/NewsletterSignup';
import { SOCIAL_LINKS } from '../data/socialLinks';

const navLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/yoga', label: 'Yoga Library' },
  { to: '/blog', label: 'Blog' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

/* --------------------------------------------------------------------------
   Header
--------------------------------------------------------------------------- */
function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated } = useAuth();
  const { signedIn, goToDashboard } = useDashboardLink();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The landing page is for introducing Yogara: no notifications or account menu there, just one Dashboard button.
  const isLanding = pathname === '/';

  // The landing hero runs full-bleed photography underneath the header, so
  // until the user scrolls the header must render in light-on-photo colours.
  const overHero = pathname === '/' && !scrolled && !open;

  // Close the drawer on navigation
  useEffect(() => setOpen(false), [pathname]);

  // Lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (to) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        overHero ? 'border-b border-transparent' : 'glass border-b border-app shadow-app'
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4 lg:h-18">
          {/* Brand: icon mark + live text sets its own size per breakpoint,
              so it stays crisp and never gets oversized the way scaling a
              single flattened logo image would. */}
          <Link
            to="/"
            aria-label="Yogara home"
            className="flex shrink-0 items-center gap-2 rounded-lg sm:gap-2.5"
          >
            <YogaraLogo variant="icon" size={34} tone={overHero ? 'dark' : 'auto'} className="sm:hidden" />
            <YogaraLogo variant="icon" size={42} tone={overHero ? 'dark' : 'auto'} className="hidden sm:block" />
            <span
              className={`heading-display text-lg font-semibold leading-none tracking-tight sm:text-xl ${
                overHero ? 'text-white' : 'text-body'
              }`}
            >
              Yogara
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {navLinks.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    overHero
                      ? isActive
                        ? 'text-white'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                      : isActive
                      ? 'text-primary-700 dark:text-primary-200'
                      : 'text-muted hover:bg-surface-200/60 hover:text-body dark:hover:bg-dark-800/70'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className={`absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full ${
                          overHero ? 'bg-accent-300' : 'bg-accent-500'
                        }`}
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle onPhoto={overHero} />
            {isAuthenticated && !isLanding && <NotificationBell onPhoto={overHero} />}

            {/* Visible from small screens up (it used to be hidden below lg). */}
            {signedIn && (
              <Button size="sm" icon={ArrowRight} iconPosition="right" onClick={goToDashboard} className="hidden sm:inline-flex">
                Dashboard
              </Button>
            )}

            <div className="hidden items-center gap-2 lg:flex">
              {signedIn ? (
                isAuthenticated && !isLanding ? <UserMenu onPhoto={overHero} /> : null
              ) : (
                <>
                  <Button
                    variant={overHero ? 'glass' : 'ghost'}
                    size="sm"
                    onClick={() => go('/login')}
                  >
                    Log in
                  </Button>
                  <Button size="sm" onClick={() => go('/register')}>
                    Start free
                  </Button>
                </>
              )}
            </div>

            <button
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors lg:hidden ${
                overHero
                  ? 'text-white hover:bg-white/10'
                  : 'text-body hover:bg-surface-200/70 dark:hover:bg-dark-700/70'
              }`}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-app lg:hidden"
            style={{ backgroundColor: 'var(--app-panel)' }}
          >
            <nav className="space-y-1 px-4 py-4" aria-label="Mobile">
              {navLinks.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `block rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                        : 'text-muted hover:bg-surface-100 dark:hover:bg-dark-800'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}

              <div className="space-y-2 border-t border-app pt-4">
                {signedIn ? (
                  <Button fullWidth onClick={() => { setOpen(false); goToDashboard(); }}>
                    Dashboard
                  </Button>
                ) : (
                  <>
                    <Button fullWidth variant="secondary" onClick={() => go('/login')}>
                      Log in
                    </Button>
                    <Button fullWidth onClick={() => go('/register')}>
                      Start free
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* --------------------------------------------------------------------------
   Footer
--------------------------------------------------------------------------- */
const footerCols = [
  {
    title: 'Explore',
    links: [
      { to: '/', label: 'Home' },
      { to: '/yoga', label: 'Yoga Library' },
      { to: '/blog', label: 'Blog' },
      { to: '/how-it-works', label: 'How It Works' },
      { to: '/about', label: 'About Yogara' },
    ],
  },
  {
    title: 'Practice',
    links: [
      { to: '/register', label: 'Get Started Free', guestOnly: true },
      { to: '/login', label: 'Log In', guestOnly: true },
      { to: '/dashboard', label: 'Dashboard', memberOnly: true },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/contact', label: 'Contact Us' },
      { to: '/privacy', label: 'Privacy Policy' },
      { to: '/terms', label: 'Terms & Conditions' },
    ],
  },
];

const FOOTER_CONTACT = [
  { icon: Mail, label: 'hello@yogara.app', href: 'mailto:hello@yogara.app' },
  { icon: Phone, label: '+91 93164 34177', href: 'tel:+919316434177' },
  { icon: MapPin, label: 'Ahmadabad-Gujarat,India', href: null },
];

function Footer() {
  const { signedIn } = useDashboardLink();
  return (
    <footer className="relative mt-auto overflow-hidden bg-dark-950 text-dark-300">
      <span
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-500/10 blur-3xl"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-accent-500/8 blur-3xl"
        aria-hidden="true"
      />

      {/* Newsletter strip */}
      <div className="relative border-b border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-9 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-md">
            <h2 className="heading-display text-xl text-white sm:text-2xl">Practice tips in your inbox</h2>
            <p className="mt-1.5 text-sm text-dark-400">
              One or two emails a month — new poses, articles, and the occasional nudge to unroll your mat.
            </p>
          </div>
          <NewsletterSignup tone="dark" className="w-full lg:max-w-sm" />
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,1fr)]">
          {/* Brand column */}
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <YogaraLogo variant="icon" size={34} tone="dark" />
              <span className="heading-display text-xl font-semibold leading-none tracking-tight text-white">
                Yogara
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-dark-400">
              An adaptive yoga companion that builds every practice around how you feel today — your
              goals, your routine, your pace.
            </p>

            <ul className="mt-5 space-y-2">
              {FOOTER_CONTACT.map(({ icon: Icon, label, href }) => {
                const Wrapper = href ? 'a' : 'span';
                return (
                  <li key={label}>
                    <Wrapper
                      {...(href ? { href } : {})}
                      className={`inline-flex items-center gap-2 text-sm text-dark-400 ${
                        href ? 'transition-colors hover:text-white' : ''
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-primary-400" aria-hidden="true" />
                      {label}
                    </Wrapper>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex gap-2">
              {SOCIAL_LINKS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-dark-400 transition-colors hover:border-primary-400/50 hover:bg-white/5 hover:text-white"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {footerCols.map(({ title, links: allLinks }) => {
            const links = allLinks.filter((l) => (l.guestOnly ? !signedIn : l.memberOnly ? signedIn : true));
            return (
            <div key={title}>
              <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-accent-300">
                {title}
              </h4>
              <ul className="space-y-2.5 text-sm">
                {links.map(({ to, label }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="inline-block rounded text-dark-400 transition-colors hover:text-white"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            );
          })}
        </div>

        <hr className="rule-gold my-10 opacity-40" />

        <div className="flex flex-col gap-3 text-center text-xs text-dark-400 sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p>&copy; {new Date().getFullYear()} Yogara. All rights reserved.</p>
          <p className="max-w-lg leading-relaxed">
            Yogara is a wellness tool, not a medical product. Always consult a healthcare professional
            before starting a new practice.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* --------------------------------------------------------------------------
   Layout
--------------------------------------------------------------------------- */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);
  return null;
}

export default function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-dvh flex-col surface-page">
      <ScrollToTop />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      {pathname !== '/' && <NotificationToasts />}
      <main id="main" className="flex-1 pt-16 lg:pt-18">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
