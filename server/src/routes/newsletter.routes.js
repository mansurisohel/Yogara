import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public — subscribe from the footer / newsletter section
router.post(
  '/subscribe',
  asyncHandler(async (req, res) => {
    const email = req.body?.email?.trim().toLowerCase();

    if (!email || !EMAIL_RE.test(email)) {
      throw new AppError('Enter a valid email address', 400);
    }

    const existing = await NewsletterSubscriber.findOne({ email });
    if (existing) {
      if (!existing.active) {
        existing.active = true;
        await existing.save();
      }
      return res.json({ success: true, message: "You're already on the list — thanks for sticking around!" });
    }

    await NewsletterSubscriber.create({ email });
    res.status(201).json({ success: true, message: 'Subscribed! Watch your inbox for practice tips and updates.' });
  })
);

export default router;
