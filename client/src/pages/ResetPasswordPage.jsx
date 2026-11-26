import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Lock, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  const passwordError =
    touched.password && form.password && form.password.length < 6 ? 'Use at least 6 characters' : '';
  const confirmError =
    touched.confirmPassword && form.confirmPassword && form.confirmPassword !== form.password
      ? 'Passwords do not match'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ password: true, confirmPassword: true });
    if (form.password !== form.confirmPassword) return setError('Your passwords do not match.');
    if (form.password.length < 6) return setError('Your password must be at least 6 characters.');

    setLoading(true);
    setError('');
    try {
      await api.post(`/api/auth/reset-password/${token}`, { password: form.password });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <header className="mb-8">
        <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="heading-display text-3xl text-body sm:text-[2rem]">Set a new password</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Choose something you’ll remember. You’ll use it next time you log in.
        </p>
      </header>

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
          label="New password"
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
        <Input
          label="Confirm new password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          onBlur={blur('confirmPassword')}
          error={confirmError}
          success={Boolean(form.confirmPassword && form.confirmPassword === form.password)}
          required
        />
        <Button type="submit" fullWidth size="lg" loading={loading} className="mt-6">
          {loading ? 'Updating' : 'Update password'}
        </Button>
      </form>

      <p className="mt-7 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted transition-colors hover:text-body"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to log in
        </Link>
      </p>
    </div>
  );
}
