import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const result = await authService.registerUser({ name, email, password });
  res.status(201).json({ success: true, data: result });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.loginUser({ email, password });
  res.json({ success: true, data: result });
});

// Public on purpose: a user whose access token already expired must still be
// able to revoke their refresh token when logging out.
export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.body?.refreshToken);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllDevices(req.user._id);
  res.json({ success: true, message: 'Signed out of all devices' });
});

export const refreshToken = asyncHandler(async (req, res) => {
  const result = await authService.refreshUserToken(req.body?.refreshToken);
  res.json({ success: true, data: result });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  res.json({
    success: true,
    message: 'If an account with that email exists, a reset link has been sent',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await authService.resetPassword(req.params.token, req.body.password);
  res.json({ success: true, message: 'Password has been reset successfully', data: { user } });
});
