import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import AIConversation from '../models/AIConversation.js';
import { chatWithAI } from '../services/ai.service.js';

const router = Router();
router.use(protect);

// Send a message to AI assistant
router.post('/chat', asyncHandler(async (req, res) => {
  const { message, conversationId } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  const result = await chatWithAI({
    userId: req.user._id,
    user: req.user,
    message: message.trim(),
    conversationId,
  });

  res.json({ success: true, data: result });
}));

// Get conversations
router.get('/conversations', asyncHandler(async (req, res) => {
  const conversations = await AIConversation.find({ user: req.user._id, isActive: true })
    .select('title updatedAt messages')
    .sort({ updatedAt: -1 })
    .limit(20);

  // Only return last message preview
  const data = conversations.map(c => ({
    _id: c._id,
    title: c.title,
    updatedAt: c.updatedAt,
    lastMessage: c.messages[c.messages.length - 1]?.content?.substring(0, 100) || '',
    messageCount: c.messages.length,
  }));

  res.json({ success: true, data });
}));

// Get single conversation
router.get('/conversations/:id', asyncHandler(async (req, res) => {
  const conversation = await AIConversation.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!conversation) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  res.json({ success: true, data: conversation });
}));

export default router;
