import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, AlertCircle, ArrowRight, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { errorMessage } from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

/** Cheap, dependency-free password strength read-out. */
function scorePassword(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

const STRENGTH = [
  { label: '', bar: '' },
  { label: 'Weak', bar: 'bg-red-500' },
  { label: 'Fair', bar: 'bg-amber-500' },
  { label: 'Good', bar: 'bg-primary-400' },
  { label: 'Strong', bar: 'bg-primary-600 dark:bg-primary-400' },
];

const PERKS = ['Sessions built around your mood', 'Track streaks and progress', 'Always free to start'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  const strength = useMemo(() => scorePassword(form.password), [form.password]);

  const emailError =
    touched.email && form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
      ? 'Enter a valid email address'
      : '';

  const passwordError =
    touched.password && form.password && form.password.length < 6
      ? 'Use at least 6 characters'
      : '';

  const confirmError =
    touched.confirmPassword && form.confirmPassword && form.confirmPassword !== form.password
      ? 'Passwords do not match'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true, confirmPassword: true });
    setError('');

    if (form.password !== form.confirmPassword) return setError('Your passwords do not match.');
    if (form.password.length < 6) return setError('Your password must be at least 6 characters.');

    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/assessment');
    } catch (err) {
      setError(errorMessage(err, 'We could not create your account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <header className="mb-7">
        <p className="eyebrow mb-2">Get started</p>
        <h1 className="heading-display text-3xl text-body sm:text-[2rem]">Create your account</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Tell us a little about yourself and we’ll shape your first practice.
        </p>
      </header>

      <ul className="mb-7 space-y-2">
        {PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-2.5 text-sm text-muted">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            {perk}
          </li>
        ))}
      </ul>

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
          label="Full name"
          icon={User}
          autoComplete="name"
          placeholder="Your name"
          value={form.name}
          onChange={set('name')}
          onBlur={blur('name')}
          required
        />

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
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={form.password}
            onChange={set('password')}
            onBlur={blur('password')}
            error={passwordError}
            required
          />

          {form.password && !passwordError && (
            <div className="mt-2.5 flex items-center gap-2.5">
              <div className="flex flex-1 gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                      i <= strength ? STRENGTH[strength].bar : 'bg-surface-300 dark:bg-dark-700'
                    }`}
                  />
                ))}
              </div>
              <span className="w-12 shrink-0 text-right text-[0.6875rem] font-medium text-subtle">
                {STRENGTH[strength].label}
              </span>
            </div>
          )}
        </div>

        <Input
          label="Confirm password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          onBlur={blur('confirmPassword')}
          error={confirmError}
          success={Boolean(form.confirmPassword && form.confirmPassword === form.password)}
          required
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={loading}
          icon={ArrowRight}
          iconPosition="right"
          className="mt-6"
        >
          {loading ? 'Creating account' : 'Create account'}
        </Button>

        <p className="text-center text-xs leading-relaxed text-subtle">
          By creating an account you agree to practise mindfully and within your own limits.
        </p>
      </form>

      <p className="mt-7 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          className="rounded font-semibold text-primary-700 transition-colors hover:underline dark:text-primary-300"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
