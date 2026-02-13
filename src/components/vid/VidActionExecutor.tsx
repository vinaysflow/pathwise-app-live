/**
 * VidActionExecutor — Action cards for conversational reengineering.
 *
 * Appears in the Vid chat when Vidya detects a profile update suggestion.
 * Shows old vs new values, school classification impact preview,
 * and Confirm / Dismiss buttons.
 *
 * ONLY executes updates on explicit user confirmation.
 * Pure presentational: impactDiff in, JSX out, null when no diff.
 */

import React from 'react';
import { ArrowRight, Check, X, TrendingUp, TrendingDown } from 'lucide-react';
import type { ImpactDiff } from '../../hooks/useConversationalReengineering';

interface VidActionExecutorProps {
  impactDiff: ImpactDiff | null;
  onConfirm: () => void;
  onDismiss: () => void;
  isProcessing?: boolean;
}

const CLASSIFICATION_COLORS: Record<string, string> = {
  safety: 'text-green-300',
  match: 'text-yellow-300',
  reach: 'text-red-300',
};

function formatFieldKey(key: string): string {
  return key
    .replace('testScores.', '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

const VidActionExecutor: React.FC<VidActionExecutorProps> = ({
  impactDiff,
  onConfirm,
  onDismiss,
  isProcessing = false,
}) => {
  if (!impactDiff) return null;

  const { fieldKey, currentValue, suggestedValue, confidence, schoolChanges, summary } = impactDiff;

  return (
    <div data-testid="vid-action-executor" className="space-y-3">
      {/* Update Profile Card */}
      <div className="bg-white/5 rounded-xl p-5 border border-white/10">
        <h4 className="text-sm font-semibold text-white mb-3">Profile Update Detected</h4>

        <div className="flex items-center gap-3 mb-3">
          <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/10">
            <p className="text-xs text-white/50">{formatFieldKey(fieldKey)}</p>
            <p className="text-sm text-white/70" data-testid="old-value">{String(currentValue ?? 'Not set')}</p>
          </div>

          <ArrowRight size={16} className="text-purple-400 shrink-0" />

          <div className="bg-purple-500/10 rounded-lg px-3 py-2 border border-purple-500/20">
            <p className="text-xs text-purple-300/70">{formatFieldKey(fieldKey)}</p>
            <p className="text-sm text-white font-medium" data-testid="new-value">{String(suggestedValue)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-white/40">Confidence:</span>
          <span className={`text-xs font-medium ${confidence >= 0.8 ? 'text-green-300' : confidence >= 0.5 ? 'text-yellow-300' : 'text-red-300'}`}>
            {Math.round(confidence * 100)}%
          </span>
        </div>
      </div>

      {/* Impact Preview */}
      {schoolChanges.length > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <h4 className="text-sm font-semibold text-white mb-3">Impact Preview</h4>
          <div className="space-y-2">
            {schoolChanges.map((change) => {
              const improved = ['reach', 'match', 'safety'].indexOf(change.newClassification) >
                ['reach', 'match', 'safety'].indexOf(change.oldClassification);
              return (
                <div
                  key={change.schoolId}
                  className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2 border border-white/10"
                >
                  <span className="text-sm text-white/90">{change.schoolName}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${CLASSIFICATION_COLORS[change.oldClassification] || 'text-white/50'}`}>
                      {change.oldClassification}
                    </span>
                    <ArrowRight size={12} className="text-white/30" />
                    <span className={`text-xs font-medium ${CLASSIFICATION_COLORS[change.newClassification] || 'text-white/50'}`}>
                      {change.newClassification}
                    </span>
                    {improved ? (
                      <TrendingUp size={12} className="text-green-400" />
                    ) : (
                      <TrendingDown size={12} className="text-red-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary */}
      <p className="text-xs text-white/50 px-1" data-testid="impact-summary">{summary}</p>

      {/* Confirm / Dismiss buttons */}
      <div className="flex gap-2">
        <button
          onClick={onConfirm}
          disabled={isProcessing}
          data-testid="confirm-update"
          className="
            flex-1 flex items-center justify-center gap-2
            py-2.5 rounded-xl
            bg-gradient-to-r from-purple-500 to-pink-500
            hover:from-purple-400 hover:to-pink-400
            disabled:opacity-50 disabled:cursor-not-allowed
            text-sm font-medium text-white
            transition-all
          "
        >
          <Check size={14} />
          {isProcessing ? 'Updating...' : 'Confirm Update'}
        </button>
        <button
          onClick={onDismiss}
          disabled={isProcessing}
          data-testid="dismiss-update"
          className="
            flex-1 flex items-center justify-center gap-2
            py-2.5 rounded-xl
            bg-white/5 border border-white/10
            hover:bg-white/10
            disabled:opacity-50 disabled:cursor-not-allowed
            text-sm text-white/70
            transition-all
          "
        >
          <X size={14} />
          Dismiss
        </button>
      </div>
    </div>
  );
};

export default VidActionExecutor;
