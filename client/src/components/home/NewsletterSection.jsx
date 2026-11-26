import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Send, CheckCircle2, AlertCircle } from 'lucide-react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * NewsletterSection — a compact, reusable email-capture block.
 *
 * `tone="dark"` is meant for the footer / dark-panel context; `tone="light"`
 * fits inline on regular page backgrounds. There's no real backend for this
 * yet, so submission is simulated locally and gives honest, immediate
 * feedback rather than pretending to hit a server.
 */
export default function NewsletterSection({ tone = 'dark', className = '' }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState('');

  const dark = tone === 'dark';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus('error');
      setError('Enter a valid email address.');
      return;
    }
    setStatus('loading');
    setError('');
    // No newsletter API exists yet — simulate the round trip so the
    // component is ready to wire up to a real endpoint later.
    await new Promise((r) => setTimeout(r, 650));
    setStatus('success');
  };

  return (
    <div className={className}>
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            dark ? 'bg-white/10 text-accent-300' : 'bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300'
          }`}
        >
          <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div>
          <h4 className={`text-sm font-semibold ${dark ? 'text-white' : 'text-body'}`}>Stay in the loop</h4>
          <p className={`text-xs ${dark ? 'text-dark-400' : 'text-subtle'}`}>
            One email a month — new poses, practice tips, no noise.
          </p>
        </div>
      </div>

      {status === 'success' ? (
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
            dark ? 'bg-white/10 text-primary-200' : 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          You&rsquo;re subscribed — welcome aboard.
        </motion.p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === 'error') setStatus('idle');
              }}
              aria-invalid={status === 'error' || undefined}
              className={`h-11 min-w-0 flex-1 rounded-xl border px-4 text-sm transition-colors focus:outline-none focus:ring-4 ${
                dark
                  ? 'border-white/15 bg-white/[0.06] text-white placeholder:text-dark-500 focus:border-primary-400 focus:ring-primary-500/20'
                  : 'border-app bg-white text-body placeholder:text-subtle focus:border-primary-500 focus:ring-primary-500/15 dark:bg-dark-800'
              } ${status === 'error' ? '!border-red-400 focus:!ring-red-500/15' : ''}`}
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                dark
                  ? 'bg-accent-400 text-dark-950 hover:bg-accent-300'
                  : 'bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-300 dark:text-dark-950 dark:hover:bg-primary-200'
              }`}
            >
              {status === 'loading' ? 'Subscribing…' : 'Subscribe'}
              {status !== 'loading' && <Send className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>

          {status === 'error' && (
            <p className={`mt-2 flex items-center gap-1.5 text-xs ${dark ? 'text-red-300' : 'text-red-600 dark:text-red-400'}`}>
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <p className={`mt-2 text-[0.6875rem] leading-relaxed ${dark ? 'text-dark-500' : 'text-subtle'}`}>
            No spam, ever. Unsubscribe anytime.
          </p>
        </form>
      )}
    </div>
  );
}
