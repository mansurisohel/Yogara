import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Save, Award, Flame, Calendar, Trash2, AlertTriangle, CheckCircle2, AlertCircle,
  Timer, Activity, Lock, LogOut, MonitorSmartphone, Trophy, RotateCcw,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api, { errorMessage } from '../services/api';
import { setTokens } from '../services/authStorage';
import { useProgression } from '../hooks/useProgression';
import LevelLadder from '../components/levels/LevelLadder';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import {
  Section, Field, ChoiceChips, Segmented, StatTile, Avatar, levelProgress, selectClass, selectChevron,
} from '../components/profile/ProfileParts';

const AGE_RANGES = ['18-24', '25-34', '35-44', '45-54', '55-64', '65+'];

const EXPERIENCE = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];
const GOALS = [
  { value: 'relaxation', label: 'Relaxation' },
  { value: 'flexibility', label: 'Flexibility' },
  { value: 'strength', label: 'Strength' },
  { value: 'balance', label: 'Balance' },
  { value: 'mobility', label: 'Mobility' },
  { value: 'mindfulness', label: 'Mindfulness' },
  { value: 'general_wellness', label: 'General wellness' },
  { value: 'consistency', label: 'Consistency' },
];
const DURATIONS = [5, 10, 15, 20, 30, 45, 60].map((m) => ({ value: m, label: `${m} min` }));
const TIMES = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'night', label: 'Night' },
  { value: 'flexible', label: 'Flexible' },
];
const ENVIRONMENTS = [
  { value: 'home', label: 'Home' },
  { value: 'office', label: 'Office' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'studio', label: 'Studio' },
  { value: 'gym', label: 'Gym' },
];
const INTENSITIES = [
  { value: 'gentle', label: 'Gentle' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'intense', label: 'Intense' },
];
const FOCUS = [
  { value: 'mixed', label: 'Balanced mix' },
  { value: 'flexibility', label: 'Flexibility' },
  { value: 'strength', label: 'Strength' },
  { value: 'mobility', label: 'Mobility' },
  { value: 'relaxation', label: 'Relaxation' },
  { value: 'meditation', label: 'Meditation' },
  { value: 'breathing', label: 'Breathwork' },
];

const formFromUser = (user) => ({
  name: user?.name || '',
  ageRange: user?.ageRange || '',
  experience: user?.experience || 'beginner',
  goals: user?.goals || [],
  preferredTime: user?.preferredTime || 'flexible',
  preferredDuration: user?.preferredDuration || 15,
  environment: user?.environment || 'home',
  intensity: user?.preferences?.intensity || 'moderate',
  sessionType: user?.preferences?.sessionType || 'mixed',
});

const sameList = (a = [], b = []) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

function Notice({ tone = 'success', children }) {
  const styles =
    tone === 'success'
      ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300'
      : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300';
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div role={tone === 'success' ? 'status' : 'alert'} className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser, logout, logoutAllDevices } = useAuth();
  const navigate = useNavigate();
  const { progression, reload: reloadProgression } = useProgression();

  /* ------------------------- Details & preferences ------------------------- */
  const [form, setForm] = useState(() => formFromUser(user));
  const [baseline, setBaseline] = useState(() => formFromUser(user));
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState(null); // { ok, message }
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const dirty = useMemo(
    () => Object.keys(form).some((k) => (Array.isArray(form[k]) ? !sameList(form[k], baseline[k]) : form[k] !== baseline[k])),
    [form, baseline]
  );

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) {
      setSaveState({ ok: false, message: 'Please enter your name.' });
      return;
    }
    setSaving(true);
    setSaveState(null);
    try {
      const { name, intensity, sessionType, ...rest } = form;
      const payload = { ...rest, name: name.trim(), preferences: { intensity, sessionType } };
      if (!payload.ageRange) delete payload.ageRange;
      const { data } = await api.put('/api/users/me', payload);
      updateUser(data.data);
      const next = formFromUser(data.data);
      setForm(next);
      setBaseline(next);
      setSaveState({ ok: true, message: 'Your profile has been saved.' });
      reloadProgression();
    } catch (err) {
      setSaveState({ ok: false, message: errorMessage(err, 'We could not save your changes.') });
    } finally {
      setSaving(false);
    }
  };

  const levelHint = 'Sets which poses are used and how long they are held. Higher levels unlock as you practise.';

  const discard = () => { setForm(baseline); setSaveState(null); };

  useEffect(() => {
    if (!saveState?.ok) return undefined;
    const t = setTimeout(() => setSaveState(null), 4000);
    return () => clearTimeout(t);
  }, [saveState]);

  /* ------------------------------ Password ------------------------------- */
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwState, setPwState] = useState(null);

  const pwError = pw.next && pw.next.length < 6 ? 'Use at least 6 characters.' : pw.confirm && pw.next !== pw.confirm ? 'Passwords do not match.' : '';
  const pwReady = pw.current && pw.next.length >= 6 && pw.next === pw.confirm && !pwBusy;

  const handlePassword = async (e) => {
    e.preventDefault();
    if (!pwReady) return;
    setPwBusy(true);
    setPwState(null);
    try {
      const { data } = await api.put('/api/users/me/password', { currentPassword: pw.current, newPassword: pw.next });
      setTokens(data.data); // this device gets a fresh session; others are signed out
      setPw({ current: '', next: '', confirm: '' });
      setPwState({ ok: true, message: 'Password updated. Other devices have been signed out.' });
    } catch (err) {
      setPwState({ ok: false, message: errorMessage(err, 'We could not update your password.') });
    } finally {
      setPwBusy(false);
    }
  };

  /* ------------------------------ Sign out ------------------------------- */
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/');
  }, [logout, navigate]);

  const handleLogoutAll = async () => {
    setSigningOutAll(true);
    setSignOutError('');
    try {
      await logoutAllDevices();
      navigate('/');
    } catch (err) {
      setSignOutError(errorMessage(err, 'We could not sign you out of all devices.'));
      setSigningOutAll(false);
    }
  };

  /* --------------------------- Start fresh (danger) ----------------------- */
  const [showClearModal, setShowClearModal] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [clearError, setClearError] = useState('');

  const closeClear = useCallback(() => { setShowClearModal(false); setConfirmText(''); setClearError(''); }, []);

  const handleClearHistory = async () => {
    if (confirmText !== 'START FRESH') return;
    setClearing(true);
    setClearError('');
    try {
      const { data } = await api.delete('/api/users/me/history');
      updateUser(data.data);
      reloadProgression();
      setCleared(true);
      closeClear();
      localStorage.removeItem('yogara_dismissed_notifs'); // notifications are derived from history
      setTimeout(() => setCleared(false), 5000);
    } catch (err) {
      setClearError(errorMessage(err, 'We could not clear your history.'));
    } finally {
      setClearing(false);
    }
  };

  /* -------------------------------- Derived ------------------------------- */
  const g = user?.gamification || {};
  const progress = levelProgress(g.xp || 0, g.level || 1);
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;
  const badges = (g.badges || []).filter((b) => b && typeof b === 'object' && b.name);
  const hours = (g.totalMinutes || 0) >= 120 ? `${Math.round((g.totalMinutes / 60) * 10) / 10}` : null;

  return (
    <div className="space-y-6">
      <header className="enter">
        <p className="eyebrow mb-2">Your account</p>
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">Profile</h1>
        <p className="mt-1.5 text-sm text-muted">Your details, practice preferences and account security.</p>
      </header>

      {cleared && (
        <Notice>Your practice history has been cleared. Start fresh and enjoy the journey! 🌱</Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start">
        {/* ============================ Left: identity ============================ */}
        <aside className="enter enter-1 space-y-6 lg:sticky lg:top-8">
          <section className="overflow-hidden rounded-2xl border border-app shadow-app surface-panel" aria-label="Profile summary">
            <div className="h-20 bg-gradient-to-r from-primary-500 via-primary-400 to-accent-400 dark:from-primary-700 dark:via-primary-600 dark:to-accent-600" aria-hidden="true" />
            <div className="px-5 pb-5 sm:px-6">
              <div className="-mt-10 flex items-end gap-4">
                <Avatar name={user?.name} />
              </div>
              <h2 className="mt-3 break-words text-lg font-semibold text-body">{user?.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 break-all text-sm text-muted">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {user?.email}
              </p>
              {memberSince && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-subtle">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Practising since {memberSince}
                </p>
              )}

              <div className="mt-5 rounded-xl bg-primary-50 p-4 dark:bg-primary-500/10">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-primary-700 dark:text-primary-300" aria-hidden="true" />
                    <span className="text-sm font-semibold text-primary-900 dark:text-primary-100">
                      Rank {progress.current.level} · {progress.current.name}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-primary-700 dark:text-primary-300">{(g.xp || 0).toLocaleString()} XP</span>
                </div>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-primary-100 dark:bg-primary-500/20"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.percent}
                  aria-label="Progress to next rank"
                >
                  <div className="h-full rounded-full bg-primary-600 transition-[width] duration-700 dark:bg-primary-300" style={{ width: `${progress.percent}%` }} />
                </div>
                <p className="mt-2 text-xs text-primary-800/80 dark:text-primary-200/80">
                  {progress.next ? `${progress.toNext.toLocaleString()} XP to ${progress.next.name}` : 'You have reached the highest level 🌌'}
                </p>
              </div>
            </div>
          </section>

          <section aria-label="Practice stats">
            <h2 className="sr-only">Practice stats</h2>
            <div className="grid grid-cols-2 gap-3">
              <StatTile icon={Flame} label="Current streak" value={g.streak || 0} suffix={g.streak === 1 ? 'day' : 'days'} />
              <StatTile icon={Award} label="Longest streak" value={g.longestStreak || 0} suffix={g.longestStreak === 1 ? 'day' : 'days'} />
              <StatTile icon={Activity} label="Sessions" value={g.totalSessions || 0} />
              <StatTile icon={Timer} label="Time practised" value={hours ?? (g.totalMinutes || 0)} suffix={hours ? 'hrs' : 'min'} />
            </div>
          </section>

          <section className="rounded-2xl border border-app p-5 shadow-app surface-panel" aria-label="Badges">
            <h2 className="mb-3 text-sm font-semibold text-body">Badges{badges.length > 0 && <span className="ml-1.5 font-normal text-subtle">({badges.length})</span>}</h2>
            {badges.length ? (
              <ul className="flex flex-wrap gap-2">
                {badges.slice(0, 12).map((b) => (
                  <li key={b._id || b.name} title={b.description} className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1.5 text-xs font-medium text-accent-800 dark:bg-accent-500/15 dark:text-accent-200">
                    {b.icon && <span aria-hidden="true">{b.icon}</span>}
                    {b.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Complete sessions to earn your first badge.</p>
            )}
          </section>
        </aside>

        {/* ============================ Right: settings =========================== */}
        <div className="enter enter-2 min-w-0 space-y-6">
          <form onSubmit={handleSave} className="space-y-6" noValidate>
            <Section id="details" title="Personal details" description="How you appear in Yogara.">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Full name" value={form.name} onChange={(e) => set('name')(e.target.value)} maxLength={100} autoComplete="name" required />
                <Input label="Email" value={user?.email || ''} disabled readOnly hint="Your email is used to sign in and can't be changed here." />
                <Field label="Age range" htmlFor="age-range">
                  <select id="age-range" value={form.ageRange} onChange={(e) => set('ageRange')(e.target.value)} className={selectClass} style={selectChevron}>
                    <option value="">Prefer not to say</option>
                    {AGE_RANGES.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </Field>
              </div>
            </Section>

            <Section
              id="practice"
              title="Practice preferences"
              description="Yogara uses these as the defaults when it builds your sessions. You can still change them for any single session."
            >
              <div className="space-y-6">
                <Segmented
                  label="Your level"
                  hint={levelHint}
                  options={EXPERIENCE.map((o) => {
                    const tier = progression?.tiers?.find((t) => t.key === o.value);
                    const locked = tier && !tier.unlocked;
                    return {
                      ...o,
                      disabled: locked,
                      disabledReason: locked ? `Unlocks after ${tier.remaining.sessions} more sessions and ${tier.remaining.xp} XP` : undefined,
                    };
                  })}
                  value={form.experience}
                  onChange={set('experience')}
                />
                {progression?.tiers?.some((t) => !t.unlocked) && <LevelLadder progression={progression} compact />}
                <ChoiceChips label="Goals" hint="Choose all that apply." multiple options={GOALS} value={form.goals} onChange={set('goals')} />
                <ChoiceChips label="Preferred session length" options={DURATIONS} value={form.preferredDuration} onChange={set('preferredDuration')} />
                <Segmented label="Intensity" hint="Gentle holds poses a little shorter and favours calming poses." options={INTENSITIES} value={form.intensity} onChange={set('intensity')} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Session focus" htmlFor="focus">
                    <select id="focus" value={form.sessionType} onChange={(e) => set('sessionType')(e.target.value)} className={selectClass} style={selectChevron}>
                      {FOCUS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </Field>
                </div>
                <ChoiceChips label="Best time to practise" options={TIMES} value={form.preferredTime} onChange={set('preferredTime')} />
                <ChoiceChips label="Where you usually practise" options={ENVIRONMENTS} value={form.environment} onChange={set('environment')} />
              </div>
            </Section>

            {/* Save bar: appears with edits, stays reachable above the mobile nav */}
            <div
              className={`sticky bottom-24 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-app p-3.5 shadow-elevated surface-panel transition-all lg:bottom-6 ${
                dirty || saveState ? 'opacity-100' : 'pointer-events-none h-0 overflow-hidden border-0 p-0 opacity-0'
              }`}
              aria-live="polite"
            >
              <div className="min-w-0 flex-1 text-sm">
                {saveState ? (
                  <span className={`inline-flex items-center gap-2 ${saveState.ok ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                    {saveState.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
                    {saveState.message}
                  </span>
                ) : (
                  <span className="text-muted">You have unsaved changes.</span>
                )}
              </div>
              {dirty && (
                <Button type="button" variant="ghost" size="sm" icon={RotateCcw} onClick={discard} disabled={saving}>Discard</Button>
              )}
              <Button type="submit" size="sm" icon={Save} loading={saving} disabled={!dirty}>Save changes</Button>
            </div>
          </form>

          <Section id="security" title="Password & sessions" description="Keep your account secure.">
            <form onSubmit={handlePassword} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input className="sm:col-span-2" label="Current password" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" icon={Lock} />
                <Input label="New password" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" hint="At least 6 characters." />
                <Input label="Confirm new password" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" error={pw.confirm && pw.next !== pw.confirm ? pwError : undefined} />
              </div>
              {pwError && pw.next && pw.next.length < 6 && <p className="text-xs text-red-600 dark:text-red-400">{pwError}</p>}
              {pwState && <Notice tone={pwState.ok ? 'success' : 'error'}>{pwState.message}</Notice>}
              <Button type="submit" variant="secondary" size="sm" loading={pwBusy} disabled={!pwReady}>Update password</Button>
            </form>

            <div className="mt-6 flex flex-col gap-3 border-t border-app pt-5 sm:flex-row sm:flex-wrap">
              <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>Sign out</Button>
              <Button variant="ghost" size="sm" icon={MonitorSmartphone} loading={signingOutAll} onClick={handleLogoutAll}>Sign out of all devices</Button>
            </div>
            {signOutError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{signOutError}</p>}
          </Section>

          <Section
            id="danger"
            tone="danger"
            title="Start fresh"
            description="Clear your practice history, session records, streak and XP to start from a clean slate. Your account and preferences are kept."
          >
            <Button variant="danger" size="sm" icon={Trash2} onClick={() => setShowClearModal(true)}>Clear practice history</Button>
          </Section>
        </div>
      </div>

      <Modal isOpen={showClearModal} onClose={closeClear} title="Clear practice history?" size="sm">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-3.5 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">This can't be undone.</p>
              <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-red-700/90 dark:text-red-200/80">
                <li>All completed sessions and time capsule entries</li>
                <li>XP, rank, badges, your streak and unlocked levels</li>
                <li>Recommendation history</li>
              </ul>
            </div>
          </div>
          <Input label="Type START FRESH to confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="START FRESH" autoComplete="off" autoCapitalize="characters" />
          {clearError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{clearError}</p>}
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={closeClear} disabled={clearing}>Cancel</Button>
            <Button variant="danger" icon={Trash2} loading={clearing} disabled={confirmText !== 'START FRESH'} onClick={handleClearHistory}>Clear everything</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
