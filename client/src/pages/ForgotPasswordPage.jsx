import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, MailCheck, AlertCircle, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
          <MailCheck className="h-8 w-8" aria-hidden="true" />
        </span>
        <h1 className="heading-display text-2xl text-body">Check your inbox</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          If an account exists for <span className="font-medium text-body">{email}</span>, we’ve sent a
          link to reset your password. It expires in one hour.
        </p>

        <div className="mt-8 space-y-3">
          <Button as={Link} to="/login" fullWidth size="lg">
            Back to log in
          </Button>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="rounded text-xs font-medium text-muted transition-colors hover:text-body hover:underline"
          >
            Use a different email address
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-2">Password help</p>
        <h1 className="heading-display text-3xl text-body sm:text-[2rem]">Reset your password</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Enter the email you signed up with and we’ll send you a reset link.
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Button type="submit" fullWidth size="lg" loading={loading} icon={Send} className="mt-6">
          {loading ? 'Sending link' : 'Send reset link'}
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
