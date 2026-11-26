import axios from 'axios';
import {
  getAccessToken, getRefreshToken, setTokens, clearSession, isTokenExpired,
} from './authStorage';

/**
 * API base URL.
 *  - Local dev: leave VITE_API_URL unset; Vite proxies /api to the backend.
 *  - Production with a separate backend: set VITE_API_URL=https://your-api-host
 *    at BUILD time (see client/.env.example).
 */
const baseURL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const SESSION_EXPIRED_EVENT = 'yogara:session-expired';

const api = axios.create({
  baseURL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor-free client for the refresh call itself (prevents recursion).
const bare = axios.create({ baseURL, timeout: 20_000, headers: { 'Content-Type': 'application/json' } });

/** Endpoints where a 401 means "wrong credentials", not "expired session". */
const CREDENTIAL_PATHS = [
  '/api/auth/login', '/api/auth/register', '/api/auth/refresh-token',
  '/api/auth/forgot-password', '/api/auth/reset-password',
];
const isCredentialRequest = (url = '') => CREDENTIAL_PATHS.some((p) => url.includes(p));

/**
 * The server rejected the refresh token itself (expired / revoked / unknown).
 * Anything else — offline, 5xx, 429 — is a TEMPORARY problem and must NOT end
 * the session; that distinction is what stops spurious "logged out on refresh".
 */
function isDefinitiveAuthFailure(err) {
  const status = err?.response?.status;
  return status === 400 || status === 401 || status === 403;
}

function endSession(reason = 'expired') {
  clearSession();
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { reason } }));
}

// ---- Single-flight refresh ---------------------------------------------------
// Any number of concurrent callers share ONE network request and ALL settle
// (the old queue never rejected waiting requests when refresh failed, so pages
// could hang on a spinner forever).
let refreshPromise = null;

export function refreshSession() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    const err = new Error('No refresh token');
    err.noRefreshToken = true;
    return Promise.reject(err);
  }

  refreshPromise = bare
    .post('/api/auth/refresh-token', { refreshToken })
    .then(({ data }) => {
      setTokens(data.data);
      return data.data.accessToken;
    })
    .catch((err) => {
      if (isDefinitiveAuthFailure(err)) {
        // Another tab may have rotated the token while we were waiting; if so, use theirs.
        const latest = getRefreshToken();
        if (latest && latest !== refreshToken && getAccessToken()) return getAccessToken();
        endSession('expired');
      }
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// ---- Request: attach token, refreshing first if it is (nearly) expired --------
api.interceptors.request.use(async (config) => {
  if (isCredentialRequest(config.url)) return config;

  let token = getAccessToken();
  if (getRefreshToken() && isTokenExpired(token)) {
    try {
      token = await refreshSession();
    } catch {
      // Fall through with whatever token we have; the server decides. A temporary
      // failure shouldn't block the request, and a definitive one already ended the session.
    }
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---- Response: one refresh + retry on an expired-token 401 -------------------
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isCredentialRequest(original.url) && getRefreshToken()) {
      original._retry = true;
      try {
        const token = await refreshSession();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        // Session ended (event already fired) or refresh was temporarily unavailable.
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

/** Best-effort server-side logout; never throws. */
export async function revokeRefreshToken(refreshToken) {
  if (!refreshToken) return;
  try {
    await bare.post('/api/auth/logout', { refreshToken }, { timeout: 5000 });
  } catch {
    /* the token expires on its own regardless */
  }
}

/** True when an error means "the server says you are not authenticated". */
export const isAuthError = (err) => err?.response?.status === 401;

/** True when the server couldn't be reached or is having trouble (session should be kept). */
export const isTemporaryError = (err) => !err?.response || err.response.status >= 500 || err.response.status === 429;

/** Human-friendly message for any failed request. */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) return 'We could not reach the server. Check your connection and try again.';
  return err.response.data?.message || fallback;
}

export default api;
