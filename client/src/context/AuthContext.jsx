import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import api, { SESSION_EXPIRED_EVENT, isAuthError, revokeRefreshToken } from '../services/api';
import {
  STORAGE_KEYS, getCachedUser, setCachedUser, getRefreshToken, setTokens,
  clearSession, hasStoredSession,
} from '../services/authStorage';

export const AuthContext = createContext(null);

/**
 * Session lifecycle
 * -----------------
 *  - On load the cached user is shown immediately (no flash of "logged out")
 *    while the session is re-validated with the server in the background.
 *  - Expired access tokens are refreshed transparently by services/api.js.
 *  - The user is signed out ONLY when the server definitively rejects the
 *    session. If the server is unreachable / busy (offline, 5xx, 429, a cold
 *    Atlas cluster) the stored session is kept and `sessionError` is set so the
 *    UI can offer a retry instead of bouncing to the login page.
 *  - Logging out in one tab logs out the others (storage events).
 *
 * `authNotice` tells the router/login page WHY there is no user:
 *   'logged_out' → the user chose to sign out    'expired' → the session ended
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (hasStoredSession() ? getCachedUser() : null));
  const [loading, setLoading] = useState(() => hasStoredSession() && !getCachedUser());
  const [sessionError, setSessionError] = useState(false);
  const [authNotice, setAuthNotice] = useState(null);

  // Keep the cached copy in sync so a refresh renders instantly.
  useEffect(() => {
    if (user) setCachedUser(user);
  }, [user]);

  const clearAuthState = useCallback((notice = null) => {
    clearSession();
    setUser(null);
    setSessionError(false);
    setAuthNotice(notice);
  }, []);

  /** Validate the stored session against the server. */
  const restoreSession = useCallback(async () => {
    if (!hasStoredSession()) {
      setUser(null);
      setLoading(false);
      return;
    }
    setSessionError(false);
    try {
      const { data } = await api.get('/api/users/me');
      setUser(data.data);
      setAuthNotice(null);
    } catch (err) {
      if (isAuthError(err)) clearAuthState('expired');
      else setSessionError(true); // temporary problem — keep the session
    } finally {
      setLoading(false);
    }
  }, [clearAuthState]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // The API layer announces a definitively dead session (refresh token rejected).
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setSessionError(false);
      setAuthNotice('expired');
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // Cross-tab sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === null || e.key === STORAGE_KEYS.access || e.key === STORAGE_KEYS.refresh) {
        if (!hasStoredSession()) {
          setUser(null);
          setAuthNotice('logged_out');
        } else if (!user) {
          setUser(getCachedUser()); // signed in from another tab
        }
      } else if (e.key === STORAGE_KEYS.user && e.newValue) {
        setUser(getCachedUser());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user]);

  const startSession = useCallback((payload) => {
    const { user: userData, accessToken, refreshToken } = payload;
    setTokens({ accessToken, refreshToken });
    setCachedUser(userData);
    setUser(userData);
    setSessionError(false);
    setAuthNotice(null);
    setLoading(false);
    return userData;
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    return startSession(data.data);
  }, [startSession]);

  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post('/api/auth/register', { name, email, password });
    return startSession(data.data);
  }, [startSession]);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    clearAuthState('logged_out'); // instant UI; the server revoke is best-effort
    revokeRefreshToken(refreshToken);
  }, [clearAuthState]);

  const logoutAllDevices = useCallback(async () => {
    await api.post('/api/auth/logout-all');
    clearAuthState('logged_out');
  }, [clearAuthState]);

  const updateUser = useCallback((userData) => {
    setUser((prev) => ({ ...(prev || {}), ...userData }));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      authNotice,
      isAuthenticated: !!user,
      login,
      register,
      logout,
      logoutAllDevices,
      updateUser,
      clearAuthState,
      retrySession: restoreSession,
    }),
    [user, loading, sessionError, authNotice, login, register, logout, logoutAllDevices, updateUser, clearAuthState, restoreSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
