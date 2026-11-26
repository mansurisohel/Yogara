import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import ContactMessage from '../models/ContactMessage.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public — send a message from the Contact page
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      throw new AppError('Name, email, subject and message are all required', 400);
    }
    if (!EMAIL_RE.test(email.trim())) {
      throw new AppError('Enter a valid email address', 400);
    }
    if (message.trim().length < 10) {
      throw new AppError('Message is too short', 400);
    }

    const contactMessage = await ContactMessage.create({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      data: { id: contactMessage._id },
      message: "Thanks — we've received your message and will reply soon.",
    });
  })
);

export default router;
