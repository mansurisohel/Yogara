import { Router } from 'express';
import { z } from 'zod';
import { getMe, getMyProgression, updateMe, saveAssessment, clearHistory, changePassword } from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  YOGA_EXPERIENCE, YOGA_GOALS, ENVIRONMENTS, PRACTICE_TIMES, SESSION_TYPES, INTENSITY_LEVELS,
} from '../config/constants.js';

const router = Router();
router.use(protect);

const updateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100).optional(),
  ageRange: z.enum(['18-24', '25-34', '35-44', '45-54', '55-64', '65+', '']).optional(),
  experience: z.enum([...YOGA_EXPERIENCE, '']).optional(),
  goals: z.array(z.enum(YOGA_GOALS)).max(YOGA_GOALS.length).optional(),
  preferredTime: z.enum([...PRACTICE_TIMES, '']).optional(),
  preferredDuration: z.number().int().min(5).max(60).optional(),
  environment: z.enum([...ENVIRONMENTS, '']).optional(),
  preferences: z
    .object({
      intensity: z.enum(INTENSITY_LEVELS).optional(),
      sessionType: z.enum(SESSION_TYPES).optional(),
      darkMode: z.boolean().optional(),
      streakReminders: z.boolean().optional(),
    })
    .optional(),
}); // unknown keys are stripped by zod

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password must be at most 72 characters'),
});

const assessmentSchema = z.object({
  experience: z.enum(YOGA_EXPERIENCE),
  goals: z.array(z.enum(YOGA_GOALS)).max(YOGA_GOALS.length).default([]),
  preferredDuration: z.number().int().min(5).max(60),
  preferredTime: z.enum(PRACTICE_TIMES),
  environment: z.enum(ENVIRONMENTS),
  sessionType: z.enum(SESSION_TYPES).default('mixed'),
  intensity: z.enum(INTENSITY_LEVELS).default('moderate'),
});

router.get('/me', getMe);
router.get('/me/progression', getMyProgression);
router.put('/me', validate(updateSchema), updateMe);
router.put('/me/password', validate(passwordSchema), changePassword);
router.put('/me/assessment', validate(assessmentSchema), saveAssessment);
router.delete('/me/history', clearHistory);

export default router;
