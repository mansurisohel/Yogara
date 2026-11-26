import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/user.service.js';
import * as authService from '../services/auth.service.js';
import { getProgression } from '../services/progression.service.js';

/** The user plus their (server-computed) practice-level state. */
const withProgression = async (user) => {
  const json = typeof user.toJSON === 'function' ? user.toJSON() : user;
  const { unlockedLevel, unlockedKey, tiers } = await getProgression(user._id);
  return { ...json, progression: { unlockedLevel, unlockedKey, tiers } };
};

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user._id);
  res.json({ success: true, data: await withProgression(user) });
});

export const getMyProgression = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getProgression(req.user._id) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(req.user._id, req.body);
  res.json({ success: true, data: await withProgression(user) });
});

export const saveAssessment = asyncHandler(async (req, res) => {
  const user = await userService.saveAssessment(req.user._id, req.body);
  res.json({ success: true, data: await withProgression(user) });
});

export const clearHistory = asyncHandler(async (req, res) => {
  const user = await userService.clearHistory(req.user._id);
  res.json({ success: true, data: await withProgression(user), message: 'Practice history has been cleared.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const tokens = await authService.changePassword(req.user._id, currentPassword, newPassword);
  res.json({ success: true, message: 'Password updated', data: tokens });
});
