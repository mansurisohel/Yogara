import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/user.service.js';
import * as authService from '../services/auth.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user._id);
  res.json({ success: true, data: user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(req.user._id, req.body);
  res.json({ success: true, data: user });
});

export const saveAssessment = asyncHandler(async (req, res) => {
  const user = await userService.saveAssessment(req.user._id, req.body);
  res.json({ success: true, data: user });
});

export const clearHistory = asyncHandler(async (req, res) => {
  const user = await userService.clearHistory(req.user._id);
  res.json({ success: true, data: user, message: 'Practice history has been cleared.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const tokens = await authService.changePassword(req.user._id, currentPassword, newPassword);
  res.json({ success: true, message: 'Password updated', data: tokens });
});
