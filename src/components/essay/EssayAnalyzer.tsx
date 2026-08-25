/**
 * EssayAnalyzer Component
 *
 * Analyzes college essays and provides real-time feedback on:
 * - Authenticity (natural voice vs overly formal)
 * - Insight (reflection and personal growth)
 * - Structure (strong opening and closing)
 *
 * Features debounced analysis and loading states for better UX.
 *
 * @component
 * @example
 * ```tsx
 * <EssayAnalyzer
 *   essayText={text}
 *   onTextChange={setText}
 * />
 * ```
 */

import React, { useState, useEffect } from 'react';
import { analyzeEssay } from './analyzeEssay';
import type { EssayAnalyzerProps, EssayAnalysis } from './EssayAnalyzer.types';
import { DEFAULTS, SCORE_THRESHOLDS } from './EssayAnalyzer.types';
import { EssayAnalyzer as EssayAnalyzerService } from '../../services/essays/core/EssayAnalyzer';
import { EssayAIService } from '../../services/essays/ai/EssayAIService';
import { CriticalReasoningService } from '../../services/essays/reasoning/CriticalReasoningService';
import { CriticalReasoningPanel } from './CriticalReasoningPanel';
import { VidyaCoachingPanel } from './VidyaCoachingPanel';
import { VidyaService } from '../../services/essays/vidya';
import type { Essay } from '../../services/essays/types/Essay.types';
import { useFeatureGate } from '../../hooks/useFeatureGate';
import { UpgradeModal } from '../UpgradeModal';

/**
 * Get color class for score
 */
const getScoreColor = (score: number): string => {
  if (score >= SCORE_THRESHOLDS.excellent) return 'text-green-400';
  if (score >= SCORE_THRESHOLDS.good) return 'text-yellow-400';
  return 'text-red-400';
};

/**
 * Get background color class for score
 */
const getScoreBg = (score: number): string => {
  if (score >= SCORE_THRESHOLDS.excellent) return 'bg-green-500/20';
  if (score >= SCORE_THRESHOLDS.good) return 'bg-yellow-500/20';
  return 'bg-red-500/20';
};

/**
 * Get progress bar color class for score
 */
const getProgressColor = (score: number): string => {
  if (score >= SCORE_THRESHOLDS.excellent) return 'bg-green-500';
  if (score >= SCORE_THRESHOLDS.good) return 'bg-yellow-500';
  return 'bg-red-500';
};

/**
 * EssayAnalyzer Component
 */
export const EssayAnalyzer: React.FC<EssayAnalyzerProps> = ({
  essayText,
  onTextChange,
  debounceDelay = DEFAULTS.debounceDelay,
  minCharacters = DEFAULTS.minCharacters,
  essayPrompt = '',
  essayType = 'personal_statement',
  wordLimit,
  essayId,
  binding,
}) => {
  const [analysis, setAnalysis] = useState<EssayAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'analysis' | 'reasoning' | 'coach'>('analysis');
  const [reasoningAnswers, setReasoningAnswers] = useState<Record<string, string>>({});
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { canAccessFeature, isPremium } = useFeatureGate();
  const vidyaAvailable = VidyaService.isConfigured();
  
  const analyzerService = new EssayAnalyzerService();

  // Debounced analysis effect
  useEffect(() => {
    // Clear analysis if text is too short
    if (!essayText || essayText.length < minCharacters) {
      setAnalysis(null);
      setIsAnalyzing(false);
      return;
    }

    // Start analyzing
    setIsAnalyzing(true);

    // Debounce the analysis
    const timeoutId = setTimeout(async () => {
      try {
        // Use rule-based analysis (existing)
        const result = analyzeEssay(essayText);
        setAnalysis(result);

        // If AI is enabled, also get AI analysis
        if (useAI && essayText.length > 100) {
          try {
            const aiResult = await EssayAIService.analyzeWithAI(essayText, 'College essay');
            setAiAnalysis(aiResult);
          } catch (error) {
            console.warn('AI analysis failed, using rule-based only:', error);
            setAiAnalysis(null);
          }
        } else {
          setAiAnalysis(null);
        }
      } catch (error) {
        console.error('Analysis error:', error);
      } finally {
        setIsAnalyzing(false);
      }
    }, debounceDelay);

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
    };
  }, [essayText, debounceDelay, minCharacters]);

  // Get critical reasoning data
  const reasoningQuestions = analysis ? CriticalReasoningService.generateQuestions(
    { content: essayText, prompt: '', id: '', schoolId: '', promptType: 'personal', wordCount: 0, characterCount: 0, version: 1, status: 'draft', createdDate: new Date(), lastUpdated: new Date() },
    analyzerService.analyze(essayText)
  ) : [];
  const argumentAnalysis = essayText ? CriticalReasoningService.analyzeArgumentStructure(essayText) : null;
  const evidenceEvaluation = essayText ? CriticalReasoningService.evaluateEvidence(essayText) : null;
  const reflectionPrompts = essayText ? CriticalReasoningService.generateReflectionPrompts('', essayText) : [];

  return (
    <div className="bg-white/5 rounded-lg p-4">
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="essays"
      />
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-semibold text-white">✍️ Essay Analysis</h4>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-white/70 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={useAI}
              onChange={(e) => {
                if (e.target.checked) {
                  const gate = canAccessFeature('essays');
                  if (!gate.allowed) {
                    setShowUpgrade(true);
                    return;
                  }
                }
                setUseAI(e.target.checked);
              }}
              className="w-4 h-4 rounded border-white/20 bg-white/10 text-purple-500 focus:ring-purple-400"
            />
            <span>Use AI Analysis</span>
          </label>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 border-b border-white/10">
        <button
          onClick={() => setActiveTab('analysis')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'analysis'
              ? 'text-white border-b-2 border-purple-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Analysis
        </button>
        <button
          onClick={() => setActiveTab('reasoning')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'reasoning'
              ? 'text-white border-b-2 border-purple-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Think Deeper
        </button>
        {vidyaAvailable && (
          <button
            onClick={() => {
              const gate = canAccessFeature('aiCoaching');
              if (!gate.allowed) {
                setShowUpgrade(true);
                return;
              }
              setActiveTab('coach');
            }}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'coach'
                ? 'text-white border-b-2 border-purple-400'
                : 'text-white/50 hover:text-white/70'
            }`}
          >
            AI Coach
            {!isPremium && (
              <span className="text-[10px] bg-purple-500/30 text-purple-300 px-1.5 py-0.5 rounded-full">
                PRO
              </span>
            )}
          </button>
        )}
      </div>

      {/* Textarea */}
      <div className="mb-4">
        <label className="block text-white mb-2 font-medium">Your Essay</label>
        <textarea
          value={essayText}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Paste your college essay here for instant feedback..."
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-white/60 border border-white/20 focus:border-purple-400 focus:outline-none resize-none"
          rows={8}
        />
      </div>

      {/* Loading State */}
      {isAnalyzing && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-400"></div>
          <p className="text-white/60 text-sm mt-2">Analyzing your essay...</p>
        </div>
      )}

      {/* Analysis Tab */}
      {activeTab === 'analysis' && (
        <>
          {/* AI Analysis Results */}
          {aiAnalysis && useAI && (
            <div className="mb-4 bg-purple-500/10 rounded-lg p-4 border border-purple-500/20">
              <h5 className="font-semibold text-purple-300 mb-3 flex items-center gap-2">
                <span>🤖</span>
                <span>AI Analysis</span>
              </h5>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="bg-white/5 rounded p-2">
                  <div className="text-xs text-white/70 mb-1">Content Quality</div>
                  <div className="text-lg font-bold text-purple-300">{aiAnalysis.contentQuality}/100</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-xs text-white/70 mb-1">Style Score</div>
                  <div className="text-lg font-bold text-purple-300">{aiAnalysis.styleScore}/100</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-xs text-white/70 mb-1">Coherence</div>
                  <div className="text-lg font-bold text-purple-300">{aiAnalysis.coherence}/100</div>
                </div>
                <div className="bg-white/5 rounded p-2">
                  <div className="text-xs text-white/70 mb-1">Personal Voice</div>
                  <div className="text-lg font-bold text-purple-300">{aiAnalysis.personalVoice}/100</div>
                </div>
              </div>
              {aiAnalysis.suggestions.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm text-white/70 mb-1">AI Suggestions:</p>
                  <ul className="text-sm text-white/80 space-y-1">
                    {aiAnalysis.suggestions.map((s: string, i: number) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Rule-based Analysis Results */}
          {analysis && !isAnalyzing && (
        <div className="space-y-4">
          {/* Overall Score */}
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h5 className="font-semibold text-white">Overall Score</h5>
              <span className={`text-2xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                {analysis.overallScore}/100
              </span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${getProgressColor(
                  analysis.overallScore
                )}`}
                style={{ width: `${analysis.overallScore}%` }}
              ></div>
            </div>
          </div>

          {/* Detailed Scores, Strengths, Suggestions — Premium only (defense-in-depth) */}
          {canAccessFeature('essays').allowed ? (
            <>
              {/* Detailed Scores */}
              <div className="grid grid-cols-3 gap-3">
                <div className={`p-3 rounded-lg ${getScoreBg(analysis.authenticityScore)}`}>
                  <div className="text-xs text-white/70 mb-1">Authenticity</div>
                  <div className={`text-lg font-bold ${getScoreColor(analysis.authenticityScore)}`}>
                    {analysis.authenticityScore}
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${getScoreBg(analysis.insightScore)}`}>
                  <div className="text-xs text-white/70 mb-1">Insight</div>
                  <div className={`text-lg font-bold ${getScoreColor(analysis.insightScore)}`}>
                    {analysis.insightScore}
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${getScoreBg(analysis.structureScore)}`}>
                  <div className="text-xs text-white/70 mb-1">Structure</div>
                  <div className={`text-lg font-bold ${getScoreColor(analysis.structureScore)}`}>
                    {analysis.structureScore}
                  </div>
                </div>
              </div>

              {/* Strengths */}
              {analysis.strengths.length > 0 && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <h6 className="font-semibold text-green-300 mb-2">Strengths</h6>
                  <ul className="text-sm text-white/80 space-y-1">
                    {analysis.strengths.map((strength: string, i: number) => (
                      <li key={i}>• {strength}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggestions */}
              {analysis.suggestions.length > 0 && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <h6 className="font-semibold text-blue-300 mb-2">Suggestions</h6>
                  <ul className="text-sm text-white/80 space-y-1">
                    {analysis.suggestions.map((suggestion: string, i: number) => (
                      <li key={i}>{suggestion}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white/5 rounded-lg p-4 text-center">
              <p className="text-white/60 text-sm mb-2">Upgrade to Premium for detailed score breakdowns, strengths, and suggestions.</p>
              <button
                onClick={() => setShowUpgrade(true)}
                className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm transition-colors"
              >
                Unlock Detailed Feedback
              </button>
            </div>
          )}

          {/* Footer */}
          <div className="text-xs text-white/60">
            <p>
              📊 Word count: {analysis.wordCount} • Analysis based on successful college essays
            </p>
          </div>
        </div>
          )}
        </>
      )}

      {/* Critical Reasoning Tab — gated with aiCoaching (defense-in-depth) */}
      {activeTab === 'reasoning' && (
        canAccessFeature('aiCoaching').allowed && argumentAnalysis && evidenceEvaluation ? (
          <CriticalReasoningPanel
            questions={reasoningQuestions}
            argumentAnalysis={argumentAnalysis}
            evidenceEvaluation={evidenceEvaluation}
            reflectionPrompts={reflectionPrompts}
            onAnswerChange={(key, answer) => {
              setReasoningAnswers(prev => ({ ...prev, [key]: answer }));
            }}
            answers={reasoningAnswers}
          />
        ) : (
          <div className="bg-white/5 rounded-lg p-6 text-center">
            <p className="text-white/70 text-sm mb-2">Critical reasoning analysis is a Premium feature.</p>
            <button
              onClick={() => setShowUpgrade(true)}
              className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm transition-colors"
            >
              Unlock Critical Reasoning
            </button>
          </div>
        )
      )}

      {/* AI Coach Tab — Vidya Socratic coaching with school/prompt binding */}
      {activeTab === 'coach' && (
        canAccessFeature('aiCoaching').allowed ? (
          <VidyaCoachingPanel
            essayContent={essayText}
            essayPrompt={essayPrompt || 'College essay'}
            essayType={essayType}
            wordLimit={wordLimit}
            essayId={essayId}
            binding={binding}
            isEnabled={true}
            onUpgradeClick={() => setShowUpgrade(true)}
          />
        ) : (
          <div className="bg-white/5 rounded-lg p-6 text-center">
            <p className="text-white/70 text-sm mb-2">AI Coach is a Premium feature.</p>
            <button
              onClick={() => setShowUpgrade(true)}
              className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm transition-colors"
            >
              Unlock AI Coach
            </button>
          </div>
        )
      )}
    </div>
  );
};
