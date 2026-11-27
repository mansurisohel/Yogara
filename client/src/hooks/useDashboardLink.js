import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

/**
 * One place that decides how a "Dashboard" button behaves:
 *  - signed in            -> /dashboard
 *  - session restoring    -> /dashboard (ProtectedRoute shows a spinner, never a wrong redirect)
 *  - signed out           -> /login, remembering /dashboard so login lands there
 */
export function useDashboardLink() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const signedIn = Boolean(user) || loading;

  const goToDashboard = useCallback(() => {
    if (signedIn) navigate('/dashboard');
    else navigate('/login', { state: { from: { pathname: '/dashboard' } } });
  }, [signedIn, navigate]);

  return { signedIn, goToDashboard };
}
