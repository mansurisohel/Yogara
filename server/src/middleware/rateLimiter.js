import rateLimit from 'express-rate-limit';

const json = (message) => ({ success: false, message, code: 'RATE_LIMITED' });

/**
 * General API limiter. Generous on purpose: a single dashboard load makes
 * several requests, and React StrictMode doubles them in development.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  message: json('Too many requests, please try again later'),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.originalUrl === '/api/health',
});

/**
 * Credential endpoints (login / register). Only FAILED attempts count, so a
 * normal user is never throttled, while password-guessing is.
 *
 * NOTE: this used to be applied to *everything* under /api/auth, including
 * /refresh-token and /logout. Once 20 token refreshes happened in 15 minutes
 * the refresh call got a 429, the client read that as "session invalid" and
 * dumped the user on the login page.
 */
export const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  message: json('Too many attempts, please try again in a few minutes'),
  standardHeaders: true,
  legacyHeaders: false,
});

/** Forgot / reset password — these send email, so keep them tight. */
export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: json('Too many password reset attempts, please try again later'),
  standardHeaders: true,
  legacyHeaders: false,
});

/** Token refresh: much looser than login, but still bounded. */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: json('Too many session refresh attempts, please try again shortly'),
  standardHeaders: true,
  legacyHeaders: false,
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: json('AI rate limit reached, please wait a moment'),
  standardHeaders: true,
  legacyHeaders: false,
});

// Kept for backwards compatibility with any external import.
export const authLimiter = credentialLimiter;
