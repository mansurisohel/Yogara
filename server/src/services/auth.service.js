import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getTokenExpiry,
  hashToken,
} from '../utils/tokenUtils.js';
import { classifySession, MAX_SESSIONS, REFRESH_GRACE_MS } from '../utils/refreshSessions.js';
import { sendPasswordResetEmail } from '../utils/emailUtils.js';
import { AppError } from '../middleware/errorHandler.js';
import { notify } from './notification.service.js';

// A well-formed bcrypt hash of nothing in particular. Comparing against it when
// the email is unknown makes "no such user" take as long as "wrong password".
const DUMMY_HASH = '$2a$12$nRwEHKsFZCJ1zGcJ0FNaFwEaDPjzQNlVLWtKGFY90m54skdVdIk9p';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

/** Persist a refresh token (hashed) as one signed-in session for this user. */
async function storeRefreshSession(userId, refreshToken) {
  const now = new Date();
  // Housekeeping first (separate updates: Mongo can't $pull and $push one path together).
  await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { expiresAt: { $lte: now } } } });
  await User.updateOne(
    { _id: userId },
    { $pull: { refreshTokens: { rotatedAt: { $lte: new Date(now.getTime() - REFRESH_GRACE_MS) } } } }
  );
  await User.updateOne(
    { _id: userId },
    {
      $push: {
        refreshTokens: {
          $each: [{ tokenHash: hashToken(refreshToken), createdAt: now, expiresAt: getTokenExpiry(refreshToken) }],
          $slice: -MAX_SESSIONS,
        },
      },
    }
  );
}

async function issueTokens(userId) {
  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken(userId);
  await storeRefreshSession(userId, refreshToken);
  return { accessToken, refreshToken };
}

export const registerUser = async ({ name, email, password }) => {
  const cleanEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN');
  }

  const user = await User.create({
    name, email: cleanEmail, passwordHash: password,
    experience: 'beginner',
    progression: { unlockedLevel: 1, updatedAt: new Date() }, // everyone starts at Level 1
  });
  const tokens = await issueTokens(user._id);
  await notify(user._id, {
    key: 'welcome', type: 'welcome', title: `Welcome to Yogara, ${String(name).trim().split(/\s+/)[0]}`,
    body: 'Tell us how you feel and we will build a session just for you. Your first one takes about 10 minutes.',
    actionLabel: 'Build my first session', actionUrl: '/dashboard',
  });
  return { user: user.toJSON(), ...tokens };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+passwordHash');
  const isMatch = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokens(user._id);
  return { user: user.toJSON(), ...tokens };
};

/** Revoke one device's session. Never throws for a bad token — logging out must always "work". */
export const logoutUser = async (refreshToken) => {
  if (!refreshToken || typeof refreshToken !== 'string') return;
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken, { ignoreExpiration: true });
  } catch {
    return;
  }
  await User.updateOne(
    { _id: decoded.id },
    { $pull: { refreshTokens: { tokenHash: hashToken(refreshToken) } } }
  );
};

/** Sign out of every device. */
export const logoutAllDevices = async (userId) => {
  await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
};

export const refreshUserToken = async (token) => {
  if (!token || typeof token !== 'string') {
    throw new AppError('Refresh token is required', 400, 'NO_REFRESH_TOKEN');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Your session has expired. Please log in again.', 401, 'REFRESH_TOKEN_EXPIRED');
    }
    throw new AppError('Invalid session. Please log in again.', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user) throw new AppError('This account no longer exists.', 401, 'USER_NOT_FOUND');

  const tokenHash = hashToken(token);
  const { status } = classifySession(user.refreshTokens, tokenHash);

  if (status === 'reused') {
    // An already-rotated token came back after the grace window: drop it.
    console.warn(`Refresh token reuse detected for user ${user._id}`);
    await User.updateOne({ _id: user._id }, { $pull: { refreshTokens: { tokenHash } } });
  }
  if (status !== 'valid' && status !== 'grace') {
    throw new AppError('Invalid session. Please log in again.', 401, 'INVALID_REFRESH_TOKEN');
  }

  if (status === 'valid') {
    await User.updateOne(
      { _id: user._id, 'refreshTokens.tokenHash': tokenHash },
      { $set: { 'refreshTokens.$.rotatedAt': new Date() } }
    );
  }

  return issueTokens(user._id);
};

export const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError('This account no longer exists.', 401, 'USER_NOT_FOUND');

  // 400 (not 401) on purpose: a 401 would make the client think the session died.
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Your current password is incorrect.', 400, 'WRONG_PASSWORD');
  }
  if (currentPassword === newPassword) {
    throw new AppError('Choose a new password that is different from your current one.', 400, 'SAME_PASSWORD');
  }

  user.passwordHash = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();

  // Sign out every other device, then hand THIS device a fresh session.
  await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
  return issueTokens(userId);
};

export const forgotPassword = async (email) => {
  const user = await User.findOne({ email: normalizeEmail(email) });
  if (!user) return; // don't reveal whether a user exists

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  await sendPasswordResetEmail(user.email, resetToken);
};

export const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });
  if (!user) throw new AppError('Invalid or expired reset token', 400, 'INVALID_RESET_TOKEN');

  user.passwordHash = newPassword;
  user.passwordChangedAt = new Date();
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
  return user.toJSON();
};
