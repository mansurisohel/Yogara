import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import AIConversation from '../models/AIConversation.js';
import UserSession from '../models/UserSession.js';
import { AppError } from '../middleware/errorHandler.js';

const SYSTEM_PROMPT = `You are Yogara, an adaptive yoga companion AI assistant. You help users with yoga-related questions, pose instructions, breathing techniques, session recommendations, and general wellness guidance related to yoga practice.

IMPORTANT GUIDELINES:
- Be warm, encouraging, and professional.
- Provide practical yoga advice based on the user's experience level.
- When discussing poses, include alignment cues and breathing guidance.
- NEVER diagnose medical conditions or claim yoga can treat diseases.
- NEVER provide unsafe medical advice.
- If a user mentions serious pain, injury, or medical concerns, recommend they consult a healthcare professional.
- Keep responses concise but helpful — aim for 2-4 paragraphs maximum.
- You can suggest session structures when asked (e.g., "Give me a 10-minute routine").
- Use the user's context (experience level, goals, preferences) when available to personalize responses.
- Do not use excessive emojis. You may use 1-2 relevant ones per response.`;

function buildUserContext(user) {
  const parts = [];
  if (user.name) parts.push(`User's name: ${user.name}`);
  if (user.experience) parts.push(`Yoga experience: ${user.experience}`);
  if (user.goals?.length) parts.push(`Goals: ${user.goals.join(', ')}`);
  if (user.preferredTime) parts.push(`Preferred practice time: ${user.preferredTime}`);
  if (user.preferredDuration) parts.push(`Preferred session duration: ${user.preferredDuration} minutes`);
  if (user.environment) parts.push(`Practice environment: ${user.environment}`);
  if (user.preferences?.intensity) parts.push(`Preferred intensity: ${user.preferences.intensity}`);
  return parts.length > 0 ? `\n\nUser Context:\n${parts.join('\n')}` : '';
}

export async function chatWithAI({ userId, user, message, conversationId }) {
  if (!env.GEMINI_API_KEY) {
    // Fallback when no API key is configured
    return getFallbackResponse(userId, message, conversationId);
  }

  try {
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await AIConversation.findOne({ _id: conversationId, user: userId });
    }

    if (!conversation) {
      conversation = await AIConversation.create({
        user: userId,
        messages: [],
        title: message.substring(0, 50),
      });
    }

    // Get recent session data for context
    const recentSessions = await UserSession.find({ user: userId, status: 'completed' })
      .populate('session', 'title type')
      .sort({ completedAt: -1 })
      .limit(3);

    const sessionContext = recentSessions.length > 0
      ? `\n\nRecent sessions: ${recentSessions.map(s => `${s.session?.title} (${s.session?.type})`).join(', ')}`
      : '';

    // Build messages for API
    const systemInstruction = SYSTEM_PROMPT + buildUserContext(user) + sessionContext;

    const chatHistory = conversation.messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const chat = model.startChat({
      history: chatHistory,
      systemInstruction,
    });

    // Timeout: 30 seconds max for the AI response
    const AI_TIMEOUT_MS = 30_000;
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI response timed out')), AI_TIMEOUT_MS)
    );

    const result = await Promise.race([
      chat.sendMessage(message),
      timeoutPromise,
    ]);

    const responseText = result.response.text();

    // Save messages
    conversation.messages.push(
      { role: 'user', content: message },
      { role: 'assistant', content: responseText }
    );
    await conversation.save();

    return {
      message: responseText,
      conversationId: conversation._id,
    };
  } catch (error) {
    // Log only the error message, never expose API keys or full stack
    console.error('AI service error:', error.message);
    return getFallbackResponse(userId, message, conversationId);
  }
}

async function getFallbackResponse(userId, message, conversationId) {
  const lowerMessage = message.toLowerCase();

  let response = "I'm here to help with your yoga practice. ";

  if (lowerMessage.includes('stress') || lowerMessage.includes('anxious')) {
    response += "For stress relief, I'd recommend starting with deep breathing exercises — try 4-7-8 breathing (inhale 4 counts, hold 7, exhale 8). Follow that with gentle forward folds and a supported Child's Pose. Even 5 minutes of mindful breathing can help.";
  } else if (lowerMessage.includes('morning') || lowerMessage.includes('wake')) {
    response += "A great morning routine includes Sun Salutations to warm up the body, followed by Warrior poses for energy, and a brief standing meditation. Start gentle and build intensity gradually.";
  } else if (lowerMessage.includes('routine') || lowerMessage.includes('session') || lowerMessage.includes('recommend')) {
    response += "Use the 'Generate Session' feature on your dashboard — tell me your current mood, available time, and goals, and I'll create a personalized session for you. You can also start a session from your recommended pick of the day.";
  } else if (lowerMessage.includes('pain') || lowerMessage.includes('injury') || lowerMessage.includes('hurt')) {
    response += "If you're experiencing pain or have an injury, please consult a healthcare professional before continuing your yoga practice. Your safety is the priority. I can suggest gentle modifications once you know what movements are safe for you.";
  } else if (lowerMessage.includes('beginner') || lowerMessage.includes('start') || lowerMessage.includes('new')) {
    response += "Welcome to your yoga journey! Start with foundational poses like Mountain Pose, Cat-Cow, Downward Dog, and Child's Pose. Focus on breathing and alignment rather than flexibility. Consistency matters more than intensity.";
  } else {
    response += "I can help you with pose instructions, breathing techniques, session recommendations, and general yoga guidance. Try asking me about a specific pose, or tell me how you're feeling and I'll suggest a practice.";
  }

  // Save to conversation
  let conversation;
  if (conversationId) {
    conversation = await AIConversation.findOne({ _id: conversationId, user: userId });
  }
  if (!conversation) {
    conversation = await AIConversation.create({
      user: userId,
      messages: [],
      title: message.substring(0, 50),
    });
  }

  conversation.messages.push(
    { role: 'user', content: message },
    { role: 'assistant', content: response }
  );
  await conversation.save();

  return {
    message: response,
    conversationId: conversation._id,
  };
}
