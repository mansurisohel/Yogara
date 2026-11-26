import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import Challenge from '../models/Challenge.js';
import UserChallenge from '../models/UserChallenge.js';

const router = Router();
router.use(protect);

// Get all active challenges
router.get('/', asyncHandler(async (req, res) => {
  const challenges = await Challenge.find({ isActive: true }).sort({ type: 1 });
  const userChallenges = await UserChallenge.find({ user: req.user._id });

  const joinedMap = {};
  userChallenges.forEach(uc => { joinedMap[uc.challenge.toString()] = uc; });

  const data = challenges.map(c => ({
    ...c.toObject(),
    userStatus: joinedMap[c._id.toString()] || null,
  }));

  res.json({ success: true, data });
}));

// Join a challenge
router.post('/:id/join', asyncHandler(async (req, res) => {
  // 1. Verify the challenge exists
  const challenge = await Challenge.findById(req.params.id);
  if (!challenge) {
    return res.status(404).json({ success: false, message: 'Challenge not found' });
  }

  // 2. Verify it is active
  if (!challenge.isActive) {
    return res.status(400).json({ success: false, message: 'This challenge is no longer active' });
  }

  // 3. Verify not already joined
  const existing = await UserChallenge.findOne({
    user: req.user._id,
    challenge: req.params.id,
  });

  if (existing) {
    return res.status(409).json({ success: false, message: 'Already joined this challenge' });
  }

  // 4. Create the UserChallenge record
  const userChallenge = await UserChallenge.create({
    user: req.user._id,
    challenge: req.params.id,
  });

  // 5. Return clear response
  res.status(201).json({ success: true, data: userChallenge });
}));

// Get my challenges
router.get('/my-challenges', asyncHandler(async (req, res) => {
  const userChallenges = await UserChallenge.find({ user: req.user._id })
    .populate('challenge')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: userChallenges });
}));

export default router;
