import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';
import User from '../models/User.js';

/**
 * Requires a valid access token.
 *
 * Only genuine authentication failures become 401s. A database error is passed
 * through as a 5xx — otherwise a brief Atlas hiccup would look to the client
 * like "your session is invalid" and sign the user out.
 */
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (!/^Bearer$/i.test(scheme || '') || !token) {
      throw new AppError('Not authorized — please log in.', 401, 'NO_TOKEN');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new AppError('Your session has expired.', 401, 'TOKEN_EXPIRED');
      }
      throw new AppError('Not authorized — invalid token.', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.id).select('-passwordHash -refreshTokens');
    if (!user) {
      throw new AppError('This account no longer exists.', 401, 'USER_NOT_FOUND');
    }

    // Tokens issued before a password change are no longer trusted.
    if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
      throw new AppError('Your password was changed — please log in again.', 401, 'TOKEN_EXPIRED');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Not authorized for this action', 403, 'FORBIDDEN'));
    }
    next();
  };
};
