import React, { useState } from 'react';
import type { ClassificationExplanation } from '../../types/FitScore.types';

/**
 * Props for the ClassificationExplainer component.
 */
interface ClassificationExplainerProps {
  /** Pre-computed explanation from ExplainabilityService */
  explanation: ClassificationExplanation;
  /** The reach/match/safety classification */
  classification: 'reach' | 'match' | 'safety';
  /** School name for context */
  schoolName: string;
}

// ============================================
// Helpers
// ============================================

interface AccentClasses {
  border: string;
  headlineText: string;
  calloutBg: string;
  iconTint: string;
  badgeBg: string;
  badgeText: string;
}

/** Returns Tailwind accent classes for each classification tier. */
function getAccentClasses(classification: string): AccentClasses {
  switch (classification) {
    case 'reach':
      return {
        border: 'border-amber-500/30',
        headlineText: 'text-amber-200',
        calloutBg: 'bg-amber-500/10',
        iconTint: 'text-amber-400',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300',
      };
    case 'match':
      return {
        border: 'border-blue-500/30',
        headlineText: 'text-white',
        calloutBg: 'bg-blue-500/15',
        iconTint: 'text-blue-200',
        badgeBg: 'bg-blue-500/20',
        badgeText: 'text-blue-200',
      };
    case 'safety':
      return {
        border: 'border-green-500/30',
        headlineText: 'text-green-200',
        calloutBg: 'bg-green-500/10',
        iconTint: 'text-green-400',
        badgeBg: 'bg-green-500/20',
        badgeText: 'text-green-300',
      };
    default:
      return {
        border: 'border-white/10',
        headlineText: 'text-white/80',
        calloutBg: 'bg-white/5',
        iconTint: 'text-white/60',
        badgeBg: 'bg-white/10',
        badgeText: 'text-white/70',
      };
  }
}

// ============================================
// Main Component
// ============================================

/**
 * ClassificationExplainer -- answers "WHY is this school a reach/match/safety for me?"
 *
 * Renders the headline, primary reason, supporting factors, improvement tips
 * (reach only), fit highlights, and a data disclaimer. On mobile, supporting
 * factors and tips collapse behind a "See more" toggle.
 */
export const ClassificationExplainer: React.FC<ClassificationExplainerProps> = ({
  explanation,
  classification,
  schoolName,
}) => {
  const [showMore, setShowMore] = useState(false);
  const accent = getAccentClasses(classification);

  const hasCollapsibleContent =
    explanation.supportingFactors.length > 0 || explanation.improvementTips.length > 0;

  return (
    <div
      className={`bg-white/5 backdrop-blur-sm rounded-xl border ${accent.border} p-4 sm:p-5`}
    >
      {/* 1. Headline with classification badge */}
      <div className="flex items-start gap-2">
        <span
          className={`shrink-0 mt-0.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${accent.badgeBg} ${accent.badgeText}`}
        >
          {classification}
        </span>
        <p className={`text-sm sm:text-base font-semibold ${accent.headlineText} leading-snug`}>
          {explanation.headline}
        </p>
      </div>

      {/* 2. Primary reason */}
      <p className="text-sm text-white/80 mt-2.5 leading-relaxed">
        {explanation.primaryReason}
      </p>

      {/* 3. Supporting factors -- hidden on mobile unless showMore */}
      {explanation.supportingFactors.length > 0 && (
        <ul
          className={`mt-2.5 space-y-1 ${
            showMore ? '' : 'hidden sm:block'
          }`}
        >
          {explanation.supportingFactors.map((factor, i) => (
            <li key={i} className="flex items-start gap-1.5 text-xs text-white/60">
              <span className="shrink-0 mt-0.5 text-white/30" aria-hidden="true">—</span>
              <span>{factor}</span>
            </li>
          ))}
        </ul>
      )}

      {/* 4. Improvement tips -- reach only, hidden on mobile unless showMore */}
      {explanation.improvementTips.length > 0 && (
        <div
          className={`${accent.calloutBg} rounded-lg p-3 mt-3 ${
            showMore ? '' : 'hidden sm:block'
          }`}
        >
          <div className="flex items-start gap-2">
            <span className="shrink-0 text-sm" aria-hidden="true">💡</span>
            <div className="space-y-1.5">
              <p className={`text-xs font-medium ${accent.iconTint}`}>
                What you can do
              </p>
              {explanation.improvementTips.map((tip, i) => (
                <p key={i} className="text-xs text-white/70 leading-relaxed">
                  {tip}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile toggle for collapsed sections */}
      {hasCollapsibleContent && (
        <button
          type="button"
          onClick={() => setShowMore((prev) => !prev)}
          className="text-xs text-white/70 hover:text-white transition-colors mt-2 cursor-pointer sm:hidden"
        >
          {showMore ? 'See less' : 'See more'}
        </button>
      )}

      {/* 5. Fit highlights -- always visible */}
      {explanation.fitHighlights.length > 0 && (
        <div className="mt-3">
          <p className={`text-xs font-semibold ${accent.iconTint} uppercase tracking-wide mb-1.5`}>
            What's good
          </p>
          <ul className="space-y-1">
            {explanation.fitHighlights.map((highlight, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs text-white/70">
                <span className="shrink-0 mt-0.5" aria-hidden="true">✅</span>
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 6. Data disclaimer */}
      <p className="text-xs text-white/40 mt-3">
        {explanation.dataDisclaimer}
      </p>
    </div>
  );
};

export default ClassificationExplainer;
