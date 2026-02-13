/**
 * VidChatWidget — Orchestrator for the Vid AI Counselor chat.
 *
 * - Gated by useVidFeatureFlag (null when vidEnabled=false)
 * - Manages chat state: messages, session, loading, daily limit
 * - Calls CounselorService.startSession / .sendMessage
 * - Wrapped in ErrorBoundary
 * - Renders VidBubble (always when authenticated) + VidChatPanel (when open)
 */

import React, { useState, useCallback, useEffect } from 'react';
import ErrorBoundary from '../error/ErrorBoundary';
import VidBubble from './VidBubble';
import VidChatPanel from './VidChatPanel';
import type { ChatMessage } from './VidChatPanel';
import { useVidFeatureFlag } from '../../hooks/useVidFeatureFlag';
import { useAuth } from '../../contexts/AuthContext';
import { useProfile } from '../../hooks/useProfile';
import { useFeatureGate } from '../../hooks/useFeatureGate';
import { CounselorService } from '../../services/counselor/CounselorService';
import { UpgradeModal } from '../UpgradeModal';

// ============================================
// DAILY COUNT PERSISTENCE (localStorage)
// ============================================

function getDailyCountKey(): string {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  return `vid_daily_count_${today}`;
}

function getStoredDailyCount(): number {
  try {
    const val = localStorage.getItem(getDailyCountKey());
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function setStoredDailyCount(count: number): void {
  try {
    localStorage.setItem(getDailyCountKey(), String(count));
  } catch {
    // localStorage unavailable — silently ignore
  }
}

// ============================================
// INNER WIDGET (unwrapped by ErrorBoundary)
// ============================================

const VidChatWidgetInner: React.FC = () => {
  const { vidEnabled, promptVersion } = useVidFeatureFlag();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { checkCounselorLimit } = useFeatureGate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dailyMessageCount, setDailyMessageCount] = useState(getStoredDailyCount);
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Sync daily count from localStorage on mount (handles date rollover)
  useEffect(() => {
    setDailyMessageCount(getStoredDailyCount());
  }, []);

  const userId = user?.id;
  const grade = profile?.grade;

  // ── Send message handler ──
  const handleSendMessage = useCallback(async (text: string) => {
    if (!userId || isLoading) return;

    // Check daily limit
    const gate = checkCounselorLimit(dailyMessageCount);
    if (!gate.allowed) {
      setShowUpgrade(true);
      return;
    }

    // Optimistically append user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      let response: string;

      if (!CounselorService.hasActiveSession(userId)) {
        // Start new session
        const { result } = await CounselorService.startSession(userId, text);
        response = result.response;
      } else {
        // Continue existing session
        const result = await CounselorService.sendMessage(userId, text);
        response = result.response;
      }

      // Append assistant response
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Increment daily count
      const newCount = dailyMessageCount + 1;
      setDailyMessageCount(newCount);
      setStoredDailyCount(newCount);
    } catch (error) {
      // Append error message to chat
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [userId, isLoading, dailyMessageCount, checkCounselorLimit]);

  // ── Gate: feature flag off → render nothing ──
  if (!vidEnabled) return null;

  // ── Gate: not authenticated → render nothing ──
  if (!userId) return null;

  return (
    <>
      <VidBubble
        onClick={() => setIsOpen((prev) => !prev)}
      />

      {isOpen && (
        <VidChatPanel
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onClose={() => setIsOpen(false)}
          grade={grade}
          promptVersion={promptVersion}
        />
      )}

      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="counselor"
        currentCount={dailyMessageCount}
        limit={checkCounselorLimit(dailyMessageCount).limit}
      />
    </>
  );
};

// ============================================
// EXPORTED COMPONENT (ErrorBoundary-wrapped)
// ============================================

const VidChatWidget: React.FC = () => {
  return (
    <ErrorBoundary>
      <VidChatWidgetInner />
    </ErrorBoundary>
  );
};

export default VidChatWidget;
