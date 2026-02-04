/**
 * Essay Reuse Suggestions Component
 * 
 * Displays reusable essays with similarity scores, adaptation suggestions,
 * and one-click adaptation functionality.
 */

import React, { useState } from 'react';
import type { Essay } from '../../services/essays/types/Essay.types';
import type { ReuseSuggestion } from '../../services/essays/reuse/EssayReuseService';

interface EssayReuseSuggestionsProps {
  suggestions: ReuseSuggestion[];
  onAdaptEssay: (essay: Essay, suggestions: ReuseSuggestion) => void;
  onDismiss?: () => void;
}

export const EssayReuseSuggestions: React.FC<EssayReuseSuggestionsProps> = ({
  suggestions,
  onAdaptEssay,
  onDismiss
}) => {
  const [selectedSuggestion, setSelectedSuggestion] = useState<ReuseSuggestion | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  if (suggestions.length === 0) {
    return null;
  }

  const getSimilarityColor = (score: number): string => {
    if (score >= 70) return 'text-green-400 bg-green-500/20';
    if (score >= 50) return 'text-yellow-400 bg-yellow-500/20';
    return 'text-blue-400 bg-blue-500/20';
  };

  const getSimilarityLabel = (score: number): string => {
    if (score >= 70) return 'Highly Similar';
    if (score >= 50) return 'Moderately Similar';
    return 'Somewhat Similar';
  };

  return (
    <div className="bg-purple-500/10 rounded-lg p-6 border border-purple-500/20 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <span>♻️</span>
          <span>Reuse Suggestions</span>
        </h3>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-white/50 hover:text-white transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      <p className="text-white/70 mb-4">
        We found {suggestions.length} essay{suggestions.length !== 1 ? 's' : ''} that you might be able to reuse:
      </p>

      <div className="space-y-4">
        {suggestions.map((suggestion, index) => (
          <div
            key={suggestion.essay.id}
            className="bg-white/5 rounded-lg p-4 border border-white/10 hover:border-purple-500/30 transition-colors"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <h4 className="font-semibold text-white mb-1">
                  {suggestion.essay.prompt.substring(0, 60)}
                  {suggestion.essay.prompt.length > 60 ? '...' : ''}
                </h4>
                <p className="text-sm text-white/60">
                  {suggestion.essay.wordCount} words • {suggestion.essay.promptType}
                </p>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-semibold ${getSimilarityColor(suggestion.similarityScore)}`}>
                {suggestion.similarityScore}% • {getSimilarityLabel(suggestion.similarityScore)}
              </div>
            </div>

            {suggestion.reusableSections.length > 0 && (
              <div className="mb-3">
                <p className="text-sm text-white/70 mb-1">Reusable sections:</p>
                <ul className="text-sm text-white/60 space-y-1">
                  {suggestion.reusableSections.slice(0, 2).map((section, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-green-400">✓</span>
                      <span>{section}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {suggestion.requiredModifications.length > 0 && (
              <div className="mb-3">
                <p className="text-sm text-white/70 mb-1">Required modifications:</p>
                <ul className="text-sm text-white/60 space-y-1">
                  {suggestion.requiredModifications.slice(0, 3).map((mod, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-yellow-400">⚠</span>
                      <span>{mod}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {suggestion.wordCountAdjustment !== 0 && (
              <div className="mb-3">
                <p className="text-sm text-white/70">
                  Word count: {suggestion.wordCountAdjustment > 0 ? '+' : ''}
                  {suggestion.wordCountAdjustment} words needed
                </p>
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  setSelectedSuggestion(suggestion);
                  setShowComparison(true);
                }}
                className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Preview
              </button>
              <button
                onClick={() => onAdaptEssay(suggestion.essay, suggestion)}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg transition-all text-sm font-medium shadow-lg"
              >
                Use This Essay
              </button>
            </div>
          </div>
        ))}
      </div>

      {showComparison && selectedSuggestion && (
        <div className="mt-6 bg-black/30 rounded-lg p-4 border border-white/10">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold text-white">Side-by-Side Comparison</h4>
            <button
              onClick={() => {
                setShowComparison(false);
                setSelectedSuggestion(null);
              }}
              className="text-white/50 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h5 className="text-sm font-medium text-white/70 mb-2">Original Essay</h5>
              <div className="bg-white/5 rounded p-3 text-sm text-white/80 max-h-64 overflow-y-auto">
                {selectedSuggestion.essay.content.substring(0, 500)}
                {selectedSuggestion.essay.content.length > 500 ? '...' : ''}
              </div>
            </div>
            <div>
              <h5 className="text-sm font-medium text-white/70 mb-2">Adaptation Notes</h5>
              <div className="bg-white/5 rounded p-3 text-sm text-white/80 space-y-2">
                {selectedSuggestion.adaptationSuggestions.map((suggestion, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-purple-400">→</span>
                    <span>{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
