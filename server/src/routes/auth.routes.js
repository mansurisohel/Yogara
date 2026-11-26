import { Router } from 'express';
import {
  register, login, logout, logoutAll, refreshToken, forgotPassword, resetPassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { credentialLimiter, passwordResetLimiter, refreshLimiter } from '../middleware/rateLimiter.js';
import { z } from 'zod';

const router = Router();

const email = z.string().trim().toLowerCase().email('Invalid email');
// bcrypt only uses the first 72 bytes, so longer passwords would be silently truncated.
const newPassword = z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password must be at most 72 characters');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email,
  password: newPassword,
});
const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') });
const forgotPasswordSchema = z.object({ email });
const resetPasswordSchema = z.object({ password: newPassword });

router.post('/register', credentialLimiter, validate(registerSchema), register);
router.post('/login', credentialLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.post('/logout-all', protect, logoutAll);
router.post('/refresh-token', refreshLimiter, refreshToken);
router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password/:token', passwordResetLimiter, validate(resetPasswordSchema), resetPassword);

export default router;
