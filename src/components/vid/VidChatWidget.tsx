/**
 * VidChatWidget — Orchestrator for the Vid AI Counselor chat.
 *
 * - Gated by useVidFeatureFlag (null when vidEnabled=false)
 * - Manages chat state: messages, session, loading, daily limit
 * - Calls CounselorService.startSession / .sendMessage
 * - Wrapped in ErrorBoundary
 * - Renders VidBubble (always when authenticated) + VidChatPanel (when open)
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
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
import { useVidProactiveEngagement } from '../../hooks/useVidProactiveEngagement';
import type { ProactiveContext } from '../../hooks/useVidProactiveEngagement';
import VidActionExecutor from './VidActionExecutor';
import { useConversationalReengineering } from '../../hooks/useConversationalReengineering';
import { updateBehavioralProfile } from '../../services/counselor/BehavioralProfileService';
import type { CounselorResult } from '../../services/counselor/CounselorService';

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

  // Build proactive context for engagement triggers
  const proactiveContext: ProactiveContext = useMemo(() => {
    const lastVisitKey = 'vid_last_visit';
    let daysSinceLastVisit = 0;
    let isFirstVisit = true;
    try {
      const lastVisit = localStorage.getItem(lastVisitKey);
      if (lastVisit) {
        isFirstVisit = false;
        daysSinceLastVisit = Math.floor(
          (Date.now() - new Date(lastVisit).getTime()) / (1000 * 60 * 60 * 24)
        );
      }
      // Mark this visit
      localStorage.setItem(lastVisitKey, new Date().toISOString());
    } catch {
      // localStorage unavailable
    }

    // Load assessment status from localStorage
    let assessmentCompleted = false;
    try {
      const raw =
        localStorage.getItem('pathwise-underclassmen_assessment_results') ||
        localStorage.getItem('underclassmen_assessment_results');
      if (raw) assessmentCompleted = true;
    } catch {
      // ignore
    }

    // Parse numeric grade for grade-bucketed triggers
    const gradeStr = String(grade || '').replace(/th$/i, '');
    const gradeNum = parseInt(gradeStr, 10);
    const currentGradeNumeric = (gradeNum >= 9 && gradeNum <= 12) ? gradeNum : undefined;

    return {
      isFirstVisit,
      daysSinceLastVisit,
      assessmentCompleted,
      currentGrade: grade ?? undefined,
      currentMonth: new Date().getMonth() + 1,     // 1-indexed (Jan=1, Dec=12)
      currentGradeNumeric,
    };
  }, [grade]);

  const proactivePrompt = useVidProactiveEngagement(proactiveContext);

  // Conversational reengineering: profile update suggestions from Vidya
  const {
    impactDiff,
    isProcessing: isReeProcessing,
    processSuggestion,
    confirmUpdate,
    dismissSuggestion,
  } = useConversationalReengineering();

  // Auto-inject proactive greeting when chat opens for the first time
  useEffect(() => {
    if (isOpen && messages.length === 0 && proactivePrompt) {
      const greeting: ChatMessage = {
        id: `proactive-${Date.now()}`,
        role: 'assistant',
        content: proactivePrompt.message,
        timestamp: new Date().toISOString(),
      };
      setMessages([greeting]);
    }
  }, [isOpen]); // Only fire when isOpen changes — intentionally exclude messages/proactivePrompt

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
      let counselorResult: CounselorResult;

      if (!CounselorService.hasActiveSession(userId)) {
        const { result } = await CounselorService.startSession(userId, text);
        counselorResult = result;
      } else {
        counselorResult = await CounselorService.sendMessage(userId, text);
      }

      // Append assistant response
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: counselorResult.response,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Increment daily count
      const newCount = dailyMessageCount + 1;
      setDailyMessageCount(newCount);
      setStoredDailyCount(newCount);

      // === NON-BLOCKING: Process metadata (fire-and-forget) ===
      const metadata = counselorResult.metadata;

      // 1. Conversational reengineering: profile update suggestion
      if (metadata?.profileUpdateSuggestion) {
        try {
          const fitProfile = {
            gpa: profile?.gpa ?? undefined,
            satScore: profile?.satScore ?? undefined,
            actScore: profile?.actScore ?? undefined,
            homeState: profile?.homeState ?? undefined,
          };
          await processSuggestion(metadata.profileUpdateSuggestion, fitProfile as any, []);
        } catch (e) {
          console.warn('[Vid] Failed to process profile suggestion:', e);
        }
      }

      // 2. Behavioral profile update
      if (metadata?.interactionSignals && userId) {
        try {
          // Fire-and-forget — do not await
          updateBehavioralProfile(userId, metadata.interactionSignals).catch((e) =>
            console.warn('[Vid] Failed to update behavioral profile:', e)
          );
        } catch (e) {
          console.warn('[Vid] Behavioral profile error:', e);
        }
      }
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
        hasProactivePrompt={!!proactivePrompt}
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

      {/* Profile update action card — appears when Vidya suggests a change */}
      {isOpen && impactDiff && (
        <VidActionExecutor
          impactDiff={impactDiff}
          onConfirm={async () => {
            if (!userId) return;
            try {
              const result = await confirmUpdate(userId);
              if (result.success) {
                const confirmMsg: ChatMessage = {
                  id: `system-${Date.now()}`,
                  role: 'assistant',
                  content: '✅ Profile updated! Your school matches will refresh shortly.',
                  timestamp: new Date().toISOString(),
                };
                setMessages((prev) => [...prev, confirmMsg]);
              }
            } catch (e) {
              console.warn('[Vid] Confirm update failed:', e);
            }
          }}
          onDismiss={dismissSuggestion}
          isProcessing={isReeProcessing}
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
