import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Mail, MapPin, Phone, Send, User, MessageSquare, AlertCircle, CheckCircle2, Clock,
} from 'lucide-react';
import api from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import YogaBackground from '../components/ui/YogaBackground';
import { SOCIAL_LINKS } from '../data/socialLinks';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CONTACT_INFO = [
  { icon: Mail, label: 'Email us', value: 'hello@yogara.app', href: 'mailto:hello@yogara.app' },
  { icon: Phone, label: 'Call us', value: '+91-93164-34177', href: 'tel:+919316434177' },
  { icon: MapPin, label: 'Studio', value: 'Ahmadabad Gujarat, India', href: null },
  { icon: Clock, label: 'Support hours', value: 'Mon–Fri, 9am–6pm PT', href: null },
];

const initialForm = { name: '', email: '', subject: '', message: '' };

export default function ContactPage() {
  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  const errors = {
    name: touched.name && !form.name.trim() ? 'Name is required' : '',
    email:
      touched.email && !EMAIL_RE.test(form.email.trim())
        ? 'Enter a valid email address'
        : '',
    subject: touched.subject && !form.subject.trim() ? 'Subject is required' : '',
    message:
      touched.message && form.message.trim().length < 10
        ? 'Message should be at least 10 characters'
        : '',
  };

  const isValid =
    form.name.trim() &&
    EMAIL_RE.test(form.email.trim()) &&
    form.subject.trim() &&
    form.message.trim().length >= 10;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, subject: true, message: true });
    if (!isValid) return;

    setStatus('loading');
    setErrorMsg('');
    try {
      await api.post('/api/contact', form);
      setStatus('success');
      setForm(initialForm);
      setTouched({});
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="relative">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-app wash-primary">
        <YogaBackground variant="hero" />
        <div className="mx-auto w-full max-w-3xl px-4 py-14 text-center sm:px-6 lg:py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="eyebrow mb-3">Get in touch</p>
            <h1 className="heading-display text-[2rem] text-body sm:text-5xl">We'd love to hear from you</h1>
            <p className="mx-auto mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-muted sm:text-base">
              Questions about your practice, feedback on the app, or a partnership idea — send it over
              and a real person will get back to you.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-10">
          {/* Info column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5 }}
            className="space-y-5"
          >
            <div>
              <h2 className="heading-display text-xl text-body sm:text-2xl">Contact information</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Prefer not to fill out a form? Reach us directly through any of these.
              </p>
            </div>

            <ul className="space-y-3">
              {CONTACT_INFO.map(({ icon: Icon, label, value, href }) => {
                const Wrapper = href ? 'a' : 'div';
                return (
                  <li key={label}>
                    <Wrapper
                      {...(href ? { href } : {})}
                      className={`flex items-center gap-3.5 rounded-2xl border border-app surface-panel p-4 shadow-app ${
                        href ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40' : ''
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-subtle">{label}</span>
                        <span className="block truncate text-sm font-medium text-body">{value}</span>
                      </span>
                    </Wrapper>
                  </li>
                );
              })}
            </ul>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-body">Follow along</h3>
              <div className="flex gap-2">
                {SOCIAL_LINKS.map(({ icon: Icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-app surface-panel text-muted transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-700 hover:shadow-app dark:hover:border-primary-500/40 dark:hover:text-primary-300"
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Form column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.08 }}
          >
            <Card padding="lg">
              {status === 'success' ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-8 text-center"
                >
                  <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-semibold text-body">Message sent</h2>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                    Thanks for reaching out — we typically reply within one to two business days.
                  </p>
                  <Button variant="secondary" size="sm" className="mt-6" onClick={() => setStatus('idle')}>
                    Send another message
                  </Button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <h2 className="text-lg font-semibold text-body">Send a message</h2>

                  {status === 'error' && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="leading-relaxed">{errorMsg}</span>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Name"
                      icon={User}
                      placeholder="Your name"
                      value={form.name}
                      onChange={set('name')}
                      onBlur={blur('name')}
                      error={errors.name}
                      required
                    />
                    <Input
                      label="Email address"
                      type="email"
                      icon={Mail}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={set('email')}
                      onBlur={blur('email')}
                      error={errors.email}
                      required
                    />
                  </div>

                  <Input
                    label="Subject"
                    icon={MessageSquare}
                    placeholder="What's this about?"
                    value={form.subject}
                    onChange={set('subject')}
                    onBlur={blur('subject')}
                    error={errors.subject}
                    required
                  />

                  <div>
                    <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-body">
                      Message
                    </label>
                    <textarea
                      id="message"
                      value={form.message}
                      onChange={set('message')}
                      onBlur={blur('message')}
                      placeholder="Tell us what's on your mind…"
                      rows={5}
                      maxLength={4000}
                      aria-invalid={errors.message ? true : undefined}
                      className={`w-full resize-none rounded-xl border px-4 py-3 text-sm leading-relaxed text-body transition-colors focus:outline-none focus:ring-4 ${
                        errors.message
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                          : 'border-app surface-panel focus:border-primary-500 focus:ring-primary-500/15'
                      }`}
                    />
                    <div className="mt-1.5 flex items-center justify-between">
                      {errors.message ? (
                        <p className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.message}
                        </p>
                      ) : (
                        <span />
                      )}
                      <p className="text-xs text-subtle">{form.message.length}/4000</p>
                    </div>
                  </div>

                  <Button type="submit" size="lg" icon={Send} loading={status === 'loading'} className="mt-2">
                    {status === 'loading' ? 'Sending' : 'Send message'}
                  </Button>
                </form>
              )}
            </Card>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
