/**
 * Vidya Coaching Panel Component
 * 
 * Interactive Socratic coaching interface powered by the Vidya API.
 * Shows AI-generated guiding questions, essay readiness score,
 * strengths/gaps analysis, and supports conversational follow-up.
 * 
 * This replaces CriticalReasoningPanel for premium users.
 * Free users see a teaser with an upgrade prompt.
 */

import React, { useState, useEffect, useRef } from 'react';
import type { VidyaCoachingResult, EssayBinding } from '../../services/essays/vidya';
import { VidyaService } from '../../services/essays/vidya';

interface VidyaCoachingPanelProps {
  essayContent: string;
  essayPrompt: string;
  essayType?: string;
  wordLimit?: number;
  essayId?: string;
  /** School/prompt binding for school-anchored advice */
  binding?: EssayBinding;
  isEnabled: boolean;
  onUpgradeClick?: () => void;
}

export const VidyaCoachingPanel: React.FC<VidyaCoachingPanelProps> = ({
  essayContent,
  essayPrompt,
  essayType = 'personal_statement',
  wordLimit,
  essayId,
  binding,
  isEnabled,
  onUpgradeClick
}) => {
  const [coaching, setCoaching] = useState<VidyaCoachingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [followUpInput, setFollowUpInput] = useState('');
  const [conversationHistory, setConversationHistory] = useState<Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }>>([]);
  const [error, setError] = useState<string | null>(null);
  const conversationEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory]);

  // Get initial coaching when essay content changes significantly
  const handleGetCoaching = async () => {
    if (!essayContent || essayContent.trim().length < 50) {
      setError('Please write at least 50 words before requesting coaching.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await VidyaService.getCoaching(
        essayContent,
        essayPrompt,
        essayType,
        wordLimit,
        essayId,
        binding
      );

      setCoaching(result);
      setConversationHistory([{
        role: 'assistant',
        content: result.response,
        timestamp: new Date()
      }]);
    } catch (err) {
      setError('Failed to get coaching. Please try again.');
      console.error('Vidya coaching error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Send a follow-up message
  const handleSendFollowUp = async () => {
    if (!followUpInput.trim()) return;

    const sessionId = essayId 
      ? VidyaService.getActiveSessionId(essayId)
      : undefined;

    if (!sessionId) {
      // No active session — treat as a new coaching request with the follow-up as context
      setFollowUpInput('');
      setConversationHistory(prev => [...prev, {
        role: 'user',
        content: followUpInput,
        timestamp: new Date()
      }]);

      setIsLoading(true);
      try {
        const result = await VidyaService.getCoaching(
          `${essayContent}\n\n---\nStudent's response: ${followUpInput}`,
          essayPrompt,
          essayType,
          wordLimit,
          essayId,
          binding
        );
        setCoaching(result);
        setConversationHistory(prev => [...prev, {
          role: 'assistant',
          content: result.response,
          timestamp: new Date()
        }]);
      } catch {
        setError('Failed to send message. Please try again.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const userMessage = followUpInput.trim();
    setFollowUpInput('');
    setConversationHistory(prev => [...prev, {
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    }]);

    setIsLoading(true);
    try {
      const result = await VidyaService.sendFollowUp(sessionId, userMessage);
      setCoaching(result);
      setConversationHistory(prev => [...prev, {
        role: 'assistant',
        content: result.response,
        timestamp: new Date()
      }]);
    } catch {
      setError('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendFollowUp();
    }
  };

  // Teaser for non-premium users
  if (!isEnabled) {
    return (
      <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-lg p-6 border border-purple-500/20">
        <div className="text-center py-8">
          <div className="text-4xl mb-4">&#x1F393;</div>
          <h3 className="text-xl font-bold text-white mb-2">AI Essay Coach</h3>
          <p className="text-white/70 mb-4 max-w-md mx-auto">
            Get personalized Socratic coaching powered by Vidya AI. 
            Instead of telling you what to write, our AI asks the right questions 
            to help you discover your best essay.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
              Guided questions
            </span>
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
              Readiness scoring
            </span>
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
              Strength analysis
            </span>
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
              Never writes for you
            </span>
          </div>
          <button
            onClick={onUpgradeClick}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-indigo-600 transition-all shadow-lg shadow-purple-500/25"
          >
            Upgrade to Premium
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-lg p-6 border border-purple-500/20">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <span>&#x1F393;</span>
          <span>AI Essay Coach</span>
          <span className="text-xs bg-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full">
            Powered by Vidya
          </span>
        </h3>
        {coaching && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/60">Readiness</span>
            <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  coaching.readiness >= 85 ? 'bg-green-500' :
                  coaching.readiness >= 60 ? 'bg-yellow-500' :
                  coaching.readiness >= 30 ? 'bg-orange-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${coaching.readiness}%` }}
              />
            </div>
            <span className={`text-sm font-bold ${
              coaching.readiness >= 85 ? 'text-green-400' :
              coaching.readiness >= 60 ? 'text-yellow-400' :
              'text-orange-400'
            }`}>
              {coaching.readiness}%
            </span>
          </div>
        )}
      </div>

      {/* Initial coaching button */}
      {!coaching && !isLoading && (
        <div className="text-center py-8">
          <p className="text-white/70 mb-4">
            Ready to get Socratic coaching on your essay? The AI will read your draft 
            and ask guiding questions to help you improve it.
          </p>
          <button
            onClick={handleGetCoaching}
            disabled={!essayContent || essayContent.trim().length < 50}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-indigo-600 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Start Coaching Session
          </button>
          {essayContent && essayContent.trim().length < 50 && (
            <p className="text-sm text-white/50 mt-2">
              Write at least 50 words to start coaching
            </p>
          )}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-6">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-400"></div>
          <p className="text-white/60 text-sm mt-2">Your AI coach is reading your essay...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-4">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Coaching content */}
      {coaching && (
        <>
          {/* Strengths & Gaps */}
          {(coaching.strengths.length > 0 || coaching.gaps.length > 0) && (
            <div className="grid grid-cols-2 gap-3 mb-4">
              {coaching.strengths.length > 0 && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                  <h5 className="text-green-300 font-semibold text-sm mb-2">Strengths</h5>
                  <ul className="text-sm text-white/70 space-y-1">
                    {coaching.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-1">
                        <span className="text-green-400 mt-0.5">+</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {coaching.gaps.length > 0 && (
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
                  <h5 className="text-orange-300 font-semibold text-sm mb-2">Areas to Explore</h5>
                  <ul className="text-sm text-white/70 space-y-1">
                    {coaching.gaps.map((g, i) => (
                      <li key={i} className="flex items-start gap-1">
                        <span className="text-orange-400 mt-0.5">-</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Suggested focus */}
          {coaching.suggestedFocus && (
            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-3 mb-4">
              <p className="text-sm text-indigo-300">
                <span className="font-semibold">Focus area:</span> {coaching.suggestedFocus}
              </p>
            </div>
          )}

          {/* Conversation */}
          <div className="bg-white/5 rounded-lg border border-white/10 mb-4">
            <div className="max-h-80 overflow-y-auto p-4 space-y-4">
              {conversationHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-lg p-3 ${
                    msg.role === 'user'
                      ? 'bg-purple-500/20 text-white'
                      : 'bg-white/5 text-white/90'
                  }`}>
                    {msg.role === 'assistant' && (
                      <div className="text-xs text-purple-300 mb-1 font-medium">AI Coach</div>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              {isLoading && conversationHistory.length > 0 && (
                <div className="flex justify-start">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={conversationEndRef} />
            </div>

            {/* Follow-up input */}
            <div className="border-t border-white/10 p-3">
              <div className="flex gap-2">
                <textarea
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Respond to your coach's question..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-white text-sm placeholder-white/30 focus:outline-none focus:border-purple-400 resize-none min-h-[40px] max-h-[120px]"
                  rows={1}
                  disabled={isLoading}
                />
                <button
                  onClick={handleSendFollowUp}
                  disabled={!followUpInput.trim() || isLoading}
                  className="px-4 py-2 bg-purple-500 text-white text-sm font-medium rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed self-end"
                >
                  Send
                </button>
              </div>
              <p className="text-xs text-white/40 mt-1">
                Press Enter to send, Shift+Enter for new line
              </p>
            </div>
          </div>

          {/* Celebration state */}
          {coaching.isReady && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 text-center">
              <div className="text-2xl mb-2">&#x1F389;</div>
              <h4 className="text-green-300 font-bold mb-1">Your essay is looking great!</h4>
              <p className="text-sm text-white/70">
                Your readiness score is {coaching.readiness}%. Consider doing a final proofread 
                and having a trusted person review it.
              </p>
            </div>
          )}

          {/* Re-analyze button */}
          <div className="text-center mt-4">
            <button
              onClick={handleGetCoaching}
              className="text-sm text-purple-300 hover:text-purple-200 transition-colors underline"
            >
              Re-analyze with latest changes
            </button>
          </div>
        </>
      )}
    </div>
  );
};
