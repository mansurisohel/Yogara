import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, Bot, User, Sparkles, MessageCircle } from 'lucide-react';
import api from '../services/api';
import Card from '../components/ui/Card';

const SUGGESTIONS = [
  "Give me a 10-minute morning routine",
  "I'm feeling stressed, what should I practice?",
  "Explain Downward Dog pose",
  "What should I practice today?",
  "I only have a small space",
  "Give me an easier variation of Warrior II",
];

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Keep the newest message in view — but not on first load, where it would scroll the whole page.
  useEffect(() => {
    if (messages.length || loading) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  // The text box grows with what is typed (up to ~6 lines) instead of scrolling inside one line.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  const sendMessage = async (messageText) => {
    const text = messageText || input.trim();
    if (!text || loading) return;

    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/api/ai/chat', {
        message: text,
        conversationId,
      });
      setConversationId(data.data.conversationId);
      setMessages(prev => [...prev, { role: 'assistant', content: data.data.message }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting right now. You can still use the standard session generation from your dashboard.",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    // Height = the screen minus the app chrome (top bar, bottom tab bar, page padding, this heading),
    // so the input is always on screen and only the message list scrolls.
    <div className="flex h-[calc(100dvh-16rem-env(safe-area-inset-bottom,0px))] min-h-[26rem] flex-col sm:h-[calc(100dvh-17rem-env(safe-area-inset-bottom,0px))] lg:h-[calc(100dvh-13rem)]">
      <div className="mb-3 sm:mb-4">
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">AI Assistant</h1>
        <p className="mt-1.5 text-sm text-muted">Ask anything about yoga, from poses to breathing.</p>
      </div>

      {/* Messages area */}
      <Card padding="none" className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
         {/* min-h-full + my-auto: centred when there is room, and scrolls from the top when there is
             not (a plain "justify-center" would clip the top and bottom on short screens). */}
         <div className="flex min-h-full flex-col space-y-4">
          {messages.length === 0 ? (
            <div className="my-auto flex flex-col items-center py-2 text-center sm:px-4">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-500/15 sm:mb-4 sm:h-16 sm:w-16">
                <MessageCircle className="h-6 w-6 text-primary-500 sm:h-8 sm:w-8" aria-hidden="true" />
              </div>
              <h2 className="mb-1 text-lg font-medium text-body">How can I help?</h2>
              <p className="mb-4 max-w-sm text-sm text-muted sm:mb-6">
                Ask me about poses, routines, breathing techniques, or anything yoga-related.
              </p>
              <div className="flex max-w-lg flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => sendMessage(s)}
                    className={`${i >= 4 ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-9 items-center rounded-xl surface-muted px-3 py-1.5 text-left text-[0.8125rem] leading-snug text-muted transition-colors hover:bg-surface-200 hover:text-body dark:hover:bg-dark-600`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="h-4 w-4 text-primary-600 dark:text-primary-300" />
                  </div>
                )}
                <div className={`min-w-0 max-w-[85%] break-words px-3.5 py-2.5 [overflow-wrap:anywhere] sm:max-w-[75%] sm:px-4 sm:py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary-500 text-white rounded-br-md'
                    : 'surface-muted text-body rounded-bl-md'
                }`}>
                  {msg.content.split('\n').map((line, j) => (
                    <p key={j} className={j > 0 ? 'mt-2' : ''}>{line}</p>
                  ))}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-dark-200 dark:bg-dark-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="h-4 w-4 text-dark-500 dark:text-dark-300" />
                  </div>
                )}
              </motion.div>
            ))
          )}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-500/15 flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-primary-600 dark:text-primary-300" />
              </div>
              <div className="surface-muted rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
         </div>
        </div>

        {/* Input */}
        <div className="border-t border-app p-2.5 sm:p-3">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              aria-label="Message the assistant"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about yoga..."
              rows={1}
              className="min-w-0 flex-1 resize-none rounded-xl border border-app surface-panel px-3.5 py-2.5 text-base leading-snug dark:text-dark-100 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 sm:px-4 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[0.6875rem] leading-snug text-subtle sm:text-xs">
            Yogara provides yoga guidance, not medical advice. Consult a professional for health concerns.
          </p>
        </div>
      </Card>
    </div>
  );
}
