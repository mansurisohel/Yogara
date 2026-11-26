import { lazy, Suspense, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { WifiOff, RotateCw } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';
import Spinner from './components/ui/Spinner';
import ErrorBoundary from './components/ui/ErrorBoundary';
import Button from './components/ui/Button';

// Lazy load pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const AssessmentPage = lazy(() => import('./pages/AssessmentPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SessionPage = lazy(() => import('./pages/SessionPage'));
const SessionCompletePage = lazy(() => import('./pages/SessionCompletePage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage'));
const JourneyPage = lazy(() => import('./pages/JourneyPage'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage'));
const TimeCapsulePage = lazy(() => import('./pages/TimeCapsulePage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

// New public pages
const YogaLibraryPage = lazy(() => import('./pages/YogaLibraryPage'));
const PoseDetailPage = lazy(() => import('./pages/PoseDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));

// Admin pages
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminPosesPage = lazy(() => import('./pages/admin/AdminPosesPage'));

/** Shown when we hold a saved session but the server can't be reached right now. */
function SessionUnavailable() {
  const { retrySession } = useAuth();
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await retrySession();
    setBusy(false);
  };
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center surface-page">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        <WifiOff className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mb-1.5 text-lg font-semibold text-body">We can't reach Yogara right now</h1>
      <p className="mb-6 max-w-sm text-sm leading-relaxed text-muted">
        You're still signed in — we just couldn't confirm it. Check your connection and try again.
      </p>
      <Button variant="secondary" icon={RotateCw} loading={busy} onClick={retry}>Try again</Button>
    </div>
  );
}

/**
 * Requires a session. While the session is being restored we show a spinner —
 * never a redirect — so refreshing a protected page keeps you on it. If the
 * user is genuinely signed out we remember where they were headed (`from`) so
 * logging in lands them back there.
 */
function ProtectedRoute({ children }) {
  const { user, loading, sessionError, authNotice } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullScreen />;
  if (!user) {
    if (sessionError) return <SessionUnavailable />;
    if (authNotice === 'logged_out') return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location, reason: authNotice }} />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullScreen />;
  if (user) {
    const from = location.state?.from;
    const target = from?.pathname && !['/login', '/register'].includes(from.pathname)
      ? `${from.pathname}${from.search || ''}${from.hash || ''}`
      : '/dashboard';
    return <Navigate to={target} replace />;
  }
  return children;
}

/**
 * Frontend admin route guard (UX only — backend authorization is mandatory).
 * - Unauthenticated → /login
 * - Authenticated non-admin → /dashboard
 * - Authenticated admin → render children
 */
function AdminRoute({ children }) {
  const { user, loading, sessionError, authNotice } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullScreen />;
  if (!user) {
    if (sessionError) return <SessionUnavailable />;
    if (authNotice === 'logged_out') return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location, reason: authNotice }} />;
  }
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
    <Suspense fallback={<Spinner fullScreen />}>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/yoga" element={<YogaLibraryPage />} />
          <Route path="/yoga/:id" element={<PoseDetailPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* Auth routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route path="/assessment" element={<AssessmentPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/assistant" element={<AIAssistantPage />} />
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/challenges" element={<ChallengesPage />} />
          <Route path="/time-capsule" element={<TimeCapsulePage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Admin routes — uses AdminRoute guard for frontend protection */}
        <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/poses" element={<AdminPosesPage />} />
        </Route>

        {/* Full-screen session routes */}
        <Route path="/session/:id" element={<ProtectedRoute><SessionPage /></ProtectedRoute>} />
        <Route path="/session/:id/complete" element={<ProtectedRoute><SessionCompletePage /></ProtectedRoute>} />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
