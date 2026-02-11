import React, { useState, useEffect } from 'react';
import type { SchoolFitScore, DimensionScore, FitFactor } from '../../types/FitScore.types';

/**
 * Props for the FitBreakdown component.
 */
interface FitBreakdownProps {
  /** Pre-computed fit score from FitScoreService. Null/undefined triggers skeleton state. */
  fitScore: SchoolFitScore | null | undefined;
  /** Whether to start in expanded view showing factor details. */
  expanded?: boolean;
}

// ============================================
// Helper Functions
// ============================================

/** Returns a Tailwind background-color class based on the score bracket. */
function getBarColor(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-blue-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

/** Returns opacity class and optional stripe background for confidence levels. */
function getConfidenceStyle(confidence: string): {
  className: string;
  bgStyle?: React.CSSProperties;
} {
  switch (confidence) {
    case 'high':
      return { className: '' };
    case 'medium':
      return {
        className: 'opacity-75',
        bgStyle: {
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.1) 3px, rgba(255,255,255,0.1) 6px)',
        },
      };
    case 'low':
      return { className: 'opacity-50' };
    default:
      return { className: '' };
  }
}

/** Format a student or school value for display. */
function fmtValue(v: string | number | null): string {
  if (v == null) return '—';
  if (typeof v === 'number') {
    if (v < 5) return v.toFixed(1);
    return String(Math.round(v));
  }
  return String(v);
}

/** Returns an emoji icon for a fit dimension. */
function getDimensionIcon(dim: string): string {
  switch (dim) {
    case 'academic': return '📚';
    case 'financial': return '💰';
    case 'culture': return '🏛';
    case 'outcomes': return '📈';
    case 'geographic': return '📍';
    default: return '📊';
  }
}

/** Returns an emoji for factor impact. */
function getImpactIcon(impact: string): string {
  switch (impact) {
    case 'positive': return '✅';
    case 'negative': return '⚠️';
    default: return '➖';
  }
}

/** Capitalize the first letter of a string. */
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Confidence indicator for compact view. */
function getConfidenceIndicator(confidence: string): React.ReactNode {
  switch (confidence) {
    case 'high':
      return <span className="text-green-400" aria-hidden="true">✓</span>;
    case 'medium':
      return <span className="text-white/50" aria-hidden="true">~</span>;
    case 'low':
      return <span className="text-white/40 text-[10px]">limited data</span>;
    default:
      return null;
  }
}

/** Map classification confidence to a disclaimer string. */
function getDisclaimer(confidence: string): string {
  switch (confidence) {
    case 'high':
      return 'Based on comprehensive data.';
    case 'medium':
      return 'Some data points were unavailable.';
    case 'low':
      return 'Limited data. Consider researching further.';
    default:
      return 'Data availability varies.';
  }
}

// ============================================
// Sub-Components
// ============================================

/** Skeleton placeholder for a single bar row. */
const SkeletonBar: React.FC = () => (
  <div className="flex items-center gap-2 sm:gap-3">
    <div className="w-5 h-5 rounded bg-white/10 animate-pulse" />
    <div className="w-20 sm:w-24 h-4 rounded bg-white/10 animate-pulse" />
    <div className="flex-1 h-3 rounded-full bg-white/10 animate-pulse" />
    <div className="w-8 h-4 rounded bg-white/10 animate-pulse" />
  </div>
);

/** Renders a single dimension bar with label, fill, score, and confidence. */
const DimensionBar: React.FC<{
  dimension: DimensionScore;
  animated: boolean;
}> = ({ dimension, animated }) => {
  const { score, confidence, label } = dimension;
  const dimName = capitalize(dimension.dimension);
  const barColor = getBarColor(score);
  const confStyle = getConfidenceStyle(confidence);
  const width = animated ? `${score}%` : '0%';

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* Icon */}
      <span className="text-sm sm:text-base shrink-0 w-5 text-center" aria-hidden="true">
        {getDimensionIcon(dimension.dimension)}
      </span>

      {/* Label */}
      <span className="w-20 sm:w-24 shrink-0 text-xs sm:text-sm text-white/80 truncate">
        {dimName}
      </span>

      {/* Bar */}
      <div
        className="flex-1 h-3 rounded-full bg-white/10 overflow-hidden"
        role="meter"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${dimName} fit: ${score} out of 100`}
      >
        <div
          className={`h-full rounded-full ${barColor} ${confStyle.className} transition-all duration-700 ease-out`}
          style={{ width, ...confStyle.bgStyle }}
        />
      </div>

      {/* Score */}
      <span className="w-8 text-right text-sm font-semibold text-white shrink-0">
        {score}
      </span>

      {/* Confidence indicator */}
      <span className="w-14 sm:w-16 text-right text-xs text-white/50 shrink-0">
        {getConfidenceIndicator(confidence)}
        <span className="sr-only">{confidence} confidence</span>
      </span>
    </div>
  );
};

/** Renders the factor detail list for a single dimension. */
const FactorList: React.FC<{ factors: FitFactor[] }> = ({ factors }) => {
  if (factors.length === 0) return null;

  return (
    <div className="pl-7 sm:pl-10 space-y-2 mt-1.5 mb-3">
      {factors.map((factor, i) => (
        <div key={i} className="text-xs">
          <div className="flex items-start gap-1.5">
            <span className="shrink-0 mt-0.5" aria-hidden="true">
              {getImpactIcon(factor.impact)}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="font-medium text-white/80">{factor.name}</span>
                {(factor.studentValue != null || factor.schoolValue != null) && (
                  <span className="text-white/40">
                    {factor.studentValue != null && (
                      <span>You: <span className="text-white/60">{fmtValue(factor.studentValue)}</span></span>
                    )}
                    {factor.studentValue != null && factor.schoolValue != null && (
                      <span className="mx-1.5">|</span>
                    )}
                    {factor.schoolValue != null && (
                      <span>School: <span className="text-white/60">{fmtValue(factor.schoolValue)}</span></span>
                    )}
                  </span>
                )}
              </div>
              <p className="text-white/50 mt-0.5 leading-relaxed">{factor.explanation}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================
// Main Component
// ============================================

/**
 * FitBreakdown — visual display of the 5 fit dimensions as horizontal bars.
 *
 * Compact view shows bars + summary. Expanded view adds per-dimension factor
 * details, top strengths/concerns, and a data disclaimer.
 */
export const FitBreakdown: React.FC<FitBreakdownProps> = ({
  fitScore,
  expanded: initialExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [animated, setAnimated] = useState(false);

  // Trigger bar animation after mount
  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // ---- Loading / empty state ----
  if (!fitScore) {
    return (
      <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4 sm:p-5">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBar key={i} />
          ))}
        </div>
        <div className="h-4 w-3/4 rounded bg-white/10 animate-pulse mt-4" />
      </div>
    );
  }

  // ---- Data-ready render ----
  return (
    <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4 sm:p-5">
      {/* ---- Compact view: dimension bars ---- */}
      <div className="space-y-2.5">
        {fitScore.dimensions.map((dim) => (
          <div key={dim.dimension}>
            <DimensionBar dimension={dim} animated={animated} />

            {/* Expanded: factor details under each bar */}
            {isExpanded && dim.factors.length > 0 && (
              <FactorList factors={dim.factors} />
            )}
          </div>
        ))}
      </div>

      {/* ---- Summary ---- */}
      <p className="text-sm text-white/60 italic mt-3">{fitScore.summary}</p>

      {/* ---- Toggle button ---- */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="text-xs text-white/70 hover:text-white transition-colors mt-2 cursor-pointer"
      >
        {isExpanded ? 'Show less' : 'See details'}
      </button>

      {/* ---- Expanded: strengths, concerns, disclaimer ---- */}
      {isExpanded && (
        <div className="mt-4 space-y-4 transition-all duration-300">
          {/* Top Strengths */}
          {fitScore.topStrengths.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-green-400 uppercase tracking-wide mb-1.5">
                Strengths
              </h4>
              <ul className="space-y-1.5">
                {fitScore.topStrengths.map((factor, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-white/70">
                    <span className="shrink-0 mt-0.5" aria-hidden="true">✅</span>
                    <span>{factor.explanation}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Top Concerns */}
          {fitScore.topConcerns.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-1.5">
                Things to consider
              </h4>
              <ul className="space-y-1.5">
                {fitScore.topConcerns.map((factor, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-white/70">
                    <span className="shrink-0 mt-0.5" aria-hidden="true">⚠️</span>
                    <span>{factor.explanation}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Data disclaimer */}
          <p className="text-xs text-white/40 pt-3 border-t border-white/10">
            {getDisclaimer(fitScore.classificationConfidence)}
          </p>
        </div>
      )}
    </div>
  );
};

export default FitBreakdown;
