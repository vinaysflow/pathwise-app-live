/**
 * VidChatPanel — Expandable chat panel for the Vid AI Counselor.
 *
 * Right-side glassmorphism panel with message list, auto-scroll,
 * typing indicator, grade-aware starter prompts, and keyboard-aware input.
 *
 * Pattern follows VidyaCoachingPanel.tsx (essay coaching panel).
 */

import React, { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';

// ============================================
// TYPES
// ============================================

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface VidChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  onClose: () => void;
  grade?: string;
  promptVersion?: 'v1' | 'v2';
}

// ============================================
// GRADE-AWARE STARTER PROMPTS
// ============================================

const STARTER_PROMPTS: Record<string, string[]> = {
  explorer: [
    'What careers interest me?',
    'Help me explore activities',
    'What are my strengths?',
  ],
  strategist: [
    'Help me build my school list',
    'What should I do this summer?',
    'How do I strengthen my profile?',
  ],
  executor: [
    'Review my application strategy',
    'Help with essay brainstorming',
    'Am I on track with deadlines?',
  ],
};

function getStarterPrompts(grade?: string): string[] {
  if (!grade) return STARTER_PROMPTS.strategist;
  if (grade === '9th' || grade === '10th') return STARTER_PROMPTS.explorer;
  if (grade === '11th') return STARTER_PROMPTS.strategist;
  return STARTER_PROMPTS.executor; // 12th
}

// ============================================
// COMPONENT
// ============================================

const VidChatPanel: React.FC<VidChatPanelProps> = ({
  messages,
  onSendMessage,
  isLoading,
  onClose,
  grade,
}) => {
  const [input, setInput] = useState('');
  const conversationEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStarterClick = (prompt: string) => {
    if (isLoading) return;
    onSendMessage(prompt);
  };

  const starterPrompts = getStarterPrompts(grade);

  return (
    <div
      data-testid="vid-chat-panel"
      className="
        fixed right-4 bottom-24 z-50
        w-96 max-h-[600px]
        max-sm:right-0 max-sm:bottom-0 max-sm:w-full max-sm:max-h-full max-sm:rounded-none
        flex flex-col
        bg-white/10 dark:bg-gray-900/80
        backdrop-blur-xl
        border border-white/20
        rounded-2xl
        shadow-2xl shadow-black/20
        overflow-hidden
      "
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-purple-600/20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
            <span className="text-white text-sm font-bold">V</span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Vid</h3>
            <p className="text-xs text-white/50">AI Counselor</p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close chat"
          className="text-white/60 hover:text-white transition-colors p-1"
        >
          <X size={18} />
        </button>
      </div>

      {/* ── Message list ── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[200px] max-h-[420px] max-sm:max-h-[calc(100vh-140px)]">
        {/* Starter prompts when no messages */}
        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-8">
            <p className="text-white/60 text-sm text-center">
              Hi! I&apos;m Vid, your AI college counselor. How can I help you today?
            </p>
            <div className="flex flex-col gap-2 w-full max-w-[280px]">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleStarterClick(prompt)}
                  className="
                    text-left text-sm text-white/80
                    px-4 py-2.5
                    bg-white/5 hover:bg-white/10
                    border border-white/10 hover:border-white/20
                    rounded-xl
                    transition-all
                  "
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`
                max-w-[85%] rounded-2xl px-4 py-2.5
                ${msg.role === 'user'
                  ? 'bg-purple-500/20 text-white'
                  : 'bg-white/5 text-white/90'
                }
              `}
            >
              {msg.role === 'assistant' && (
                <span className="text-xs text-purple-300/70 font-medium block mb-1">Vid</span>
              )}
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 rounded-2xl px-4 py-3 flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 bg-purple-400/60 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Scroll sentinel */}
        <div ref={conversationEndRef} />
      </div>

      {/* ── Input area ── */}
      <div
        className="
          border-t border-white/10 p-3
          pb-[max(0.75rem,env(safe-area-inset-bottom))]
        "
      >
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Vid anything..."
            disabled={isLoading}
            rows={1}
            data-testid="vid-chat-input"
            className="
              flex-1
              min-h-[40px] max-h-[120px]
              resize-none
              bg-white/5
              border border-white/10
              rounded-xl
              px-3 py-2
              text-sm text-white
              placeholder:text-white/30
              focus:outline-none focus:ring-1 focus:ring-purple-500/50
              disabled:opacity-50
            "
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="
              self-end
              w-10 h-10
              flex items-center justify-center
              rounded-xl
              bg-purple-600 hover:bg-purple-500
              disabled:opacity-30 disabled:cursor-not-allowed
              transition-colors
            "
          >
            <Send size={16} className="text-white" />
          </button>
        </div>
        <p className="text-xs text-white/30 mt-1 px-1">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
};

export default VidChatPanel;
