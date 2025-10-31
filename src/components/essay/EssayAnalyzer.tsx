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
  minCharacters = DEFAULTS.minCharacters
}) => {
  const [analysis, setAnalysis] = useState<EssayAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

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
    const timeoutId = setTimeout(() => {
      const result = analyzeEssay(essayText);
      setAnalysis(result);
      setIsAnalyzing(false);
    }, debounceDelay);

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
    };
  }, [essayText, debounceDelay, minCharacters]);

  return (
    <div className="bg-white/5 rounded-lg p-4">
      <h4 className="font-semibold text-white mb-4">✍️ Essay Analysis</h4>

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

      {/* Analysis Results */}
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
              <h6 className="font-semibold text-green-300 mb-2">✅ Strengths</h6>
              <ul className="text-sm text-white/80 space-y-1">
                {analysis.strengths.map((strength, i) => (
                  <li key={i}>• {strength}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestions */}
          {analysis.suggestions.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
              <h6 className="font-semibold text-blue-300 mb-2">💡 Suggestions</h6>
              <ul className="text-sm text-white/80 space-y-1">
                {analysis.suggestions.map((suggestion, i) => (
                  <li key={i}>{suggestion}</li>
                ))}
              </ul>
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
    </div>
  );
};
