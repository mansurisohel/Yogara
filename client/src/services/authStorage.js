/**
 * Token + cached-user persistence (localStorage, as before).
 * Every access is wrapped: Safari private mode / locked-down browsers can throw.
 */
const KEYS = {
  access: 'yogara_token',
  refresh: 'yogara_refresh_token',
  user: 'yogara_user',
};

export const STORAGE_KEYS = KEYS;

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value == null || value === '') localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — session just won't persist */
  }
};

export const getAccessToken = () => read(KEYS.access);
export const getRefreshToken = () => read(KEYS.refresh);

export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) write(KEYS.access, accessToken);
  if (refreshToken) write(KEYS.refresh, refreshToken);
}

export function getCachedUser() {
  try {
    const raw = read(KEYS.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export const setCachedUser = (user) => write(KEYS.user, user ? JSON.stringify(user) : null);

export function clearSession() {
  write(KEYS.access, null);
  write(KEYS.refresh, null);
  write(KEYS.user, null);
}

export const hasStoredSession = () => Boolean(getAccessToken() || getRefreshToken());

/** Expiry (ms since epoch) of a JWT, read WITHOUT verifying it. Null if unreadable. */
export function getTokenExpiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

/** True if the token is missing, unreadable, or expires within `skewMs`. */
export function isTokenExpired(token, skewMs = 30_000, now = Date.now()) {
  if (!token) return true;
  const exp = getTokenExpiry(token);
  return exp == null ? false : exp - skewMs <= now;
}
