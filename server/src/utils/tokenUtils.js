import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Pin the algorithm on both sign and verify so a forged "alg: none" or
// algorithm-confusion token can never be accepted.
const ALGORITHM = 'HS256';

export const generateAccessToken = (userId) =>
  jwt.sign({ id: String(userId) }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRE,
  });

export const generateRefreshToken = (userId) =>
  jwt.sign({ id: String(userId) }, env.JWT_REFRESH_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_REFRESH_EXPIRE,
    // Unique per token: two refresh tokens minted in the same second would
    // otherwise be byte-identical and collide in the session list.
    jwtid: crypto.randomUUID(),
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });

export const verifyRefreshToken = (token, options = {}) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: [ALGORITHM], ...options });

/** Expiry of a (already verified) token as a Date. */
export const getTokenExpiry = (token) => {
  const payload = jwt.decode(token);
  return payload?.exp ? new Date(payload.exp * 1000) : null;
};

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
