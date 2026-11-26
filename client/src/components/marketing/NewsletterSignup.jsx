import { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '../../services/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * NewsletterSignup — self-contained subscribe form.
 *
 * tone="dark"  → for the near-black footer (light input, light text)
 * tone="light" → for panels on the regular page background
 */
export default function NewsletterSignup({ tone = 'dark', className = '' }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [feedback, setFeedback] = useState('');

  const dark = tone === 'dark';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const value = email.trim();

    if (!EMAIL_RE.test(value)) {
      setStatus('error');
      setFeedback('Enter a valid email address.');
      return;
    }

    setStatus('loading');
    try {
      const { data } = await api.post('/api/newsletter/subscribe', { email: value });
      setStatus('success');
      setFeedback(data?.message || "You're subscribed!");
      setEmail('');
    } catch (err) {
      setStatus('error');
      setFeedback(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5 sm:flex-row sm:gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <div className="relative min-w-0 flex-1">
          <Mail
            className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
              dark ? 'text-dark-400' : 'text-subtle'
            }`}
            aria-hidden="true"
          />
          <input
            id="newsletter-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status !== 'idle') setStatus('idle');
            }}
            disabled={status === 'loading' || status === 'success'}
            aria-invalid={status === 'error' || undefined}
            aria-describedby="newsletter-feedback"
            className={`h-11 w-full rounded-xl border pl-10 pr-4 text-sm transition-colors focus:outline-none focus:ring-4 disabled:opacity-60 ${
              dark
                ? 'border-white/15 bg-white/[0.06] text-white placeholder:text-dark-400 focus:border-primary-400 focus:ring-primary-400/15'
                : 'border-app surface-panel text-body focus:border-primary-500 focus:ring-primary-500/15'
            }`}
          />
        </div>

        <button
          type="submit"
          disabled={status === 'loading' || status === 'success'}
          className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
            dark
              ? 'bg-primary-400 text-dark-950 hover:bg-primary-300'
              : 'bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-300 dark:text-dark-950 dark:hover:bg-primary-200'
          }`}
        >
          {status === 'loading' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : status === 'success' ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{status === 'success' ? 'Subscribed' : 'Subscribe'}</span>
        </button>
      </form>

      <p
        id="newsletter-feedback"
        role={status === 'error' ? 'alert' : undefined}
        aria-live="polite"
        className={`mt-2 flex min-h-[1.1rem] items-center gap-1.5 text-xs leading-relaxed ${
          status === 'error'
            ? 'text-red-400'
            : status === 'success'
            ? dark
              ? 'text-primary-300'
              : 'text-primary-700 dark:text-primary-300'
            : dark
            ? 'text-dark-400'
            : 'text-subtle'
        }`}
      >
        {feedback ? (
          <>
            {status === 'error' && <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />}
            {status === 'success' && <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />}
            {feedback}
          </>
        ) : (
          'One or two emails a month. No spam, unsubscribe anytime.'
        )}
      </p>
    </div>
  );
}
