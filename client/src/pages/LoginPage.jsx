import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ArrowRight, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { errorMessage } from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const sessionEnded = location.state?.reason === 'expired';
  const [form, setForm] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  const emailError =
    touched.email && form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
      ? 'Enter a valid email address'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(errorMessage(err, 'We could not log you in. Check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-2">Welcome back</p>
        <h1 className="heading-display text-3xl text-body sm:text-[2rem]">Return to your practice</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Log in to pick up your streak and get today’s session.
        </p>
      </header>

      {sessionEnded && !error && (
        <div role="status" className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">Your session has ended. Please log in again to continue.</span>
        </div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">{error}</span>
        </motion.div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={set('email')}
          onBlur={blur('email')}
          error={emailError}
          required
        />

        <div>
          <Input
            label="Password"
            type="password"
            icon={Lock}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={set('password')}
            required
          />
          <div className="mt-2 flex justify-end">
            <Link
              to="/forgot-password"
              className="rounded text-xs font-medium text-primary-700 transition-colors hover:text-primary-800 hover:underline dark:text-primary-300 dark:hover:text-primary-200"
            >
              Forgot your password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={loading}
          icon={ArrowRight}
          iconPosition="right"
          className="mt-6"
        >
          {loading ? 'Logging in' : 'Log in'}
        </Button>
      </form>

      <div className="my-7 flex items-center gap-3">
        <span className="h-px flex-1 bg-app" style={{ backgroundColor: 'var(--app-border)' }} />
        <span className="text-xs text-subtle">New to Yogara?</span>
        <span className="h-px flex-1" style={{ backgroundColor: 'var(--app-border)' }} />
      </div>

      <Button as={Link} to="/register" variant="secondary" fullWidth size="lg">
        Create a free account
      </Button>
    </div>
  );
}
