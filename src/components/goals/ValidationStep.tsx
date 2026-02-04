import React from 'react';
import type { ValidationResult } from '../../types/ValidationResult.types';

interface ValidationStepProps {
  results: ValidationResult[];
  grade: string;
  country: 'US' | 'India';
  loading: boolean;
  onContinue: () => void;
  onChangeGoal: () => void;
}

const getMessageStyle = (tone: ValidationResult['message']['tone']) => {
  switch (tone) {
    case 'encouraging':
      return 'bg-green-500/10 border border-green-500/30';
    case 'realistic-optimistic':
      return 'bg-yellow-500/10 border border-yellow-500/30';
    case 'strategic':
    default:
      return 'bg-blue-500/10 border border-blue-500/30';
  }
};

const classificationStyles = {
  reach: 'bg-red-500/20 text-red-300 border-red-500/30',
  match: 'bg-green-500/20 text-green-300 border-green-500/30',
  safety: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
} as const;

const classificationLabels = {
  reach: 'REACH',
  match: 'MATCH',
  safety: 'SAFETY',
} as const;

function ClassificationBadge({ classification }: { classification: ValidationResult['classification'] }) {
  return (
    <div
      className={`px-4 py-2 rounded-full font-bold border ${classificationStyles[classification]}`}
      data-testid="validation-badge"
    >
      {classificationLabels[classification]}
    </div>
  );
}

function GapBar({
  label,
  current,
  target,
  gap,
  yearsToImprove,
}: {
  label: string;
  current: number | string;
  target: number;
  gap: number;
  yearsToImprove?: number;
}) {
  const safeTarget = target || 1;
  const progress = Math.min(100, Math.max(0, (1 - gap / safeTarget) * 100));
  const isOnTrack = gap <= 0;
  const displayCurrent =
    typeof current === 'number' ? (label === 'GPA' ? current.toFixed(2) : Math.round(current).toString()) : current;
  const displayTarget = label === 'GPA' ? target.toFixed(2) : Math.round(target).toString();

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="text-white/60">
          {displayCurrent} → {displayTarget}
          {yearsToImprove && !isOnTrack && (
            <span className="ml-2 text-xs">({yearsToImprove} years to improve)</span>
          )}
        </span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            isOnTrack ? 'bg-green-500' : progress > 70 ? 'bg-yellow-500' : 'bg-red-500'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function GapsVisualization({
  gaps,
  yearsToImprove,
}: {
  gaps: ValidationResult['gaps'];
  yearsToImprove?: number;
}) {
  const gpaGap = gaps?.academic?.gpaGap;
  const satGap = gaps?.academic?.satGap;
  const actGap = gaps?.academic?.actGap;
  const targetGpa = gaps?.academic?.targetGpa;
  const targetSat = gaps?.academic?.targetSat;
  const targetAct = gaps?.academic?.targetAct;
  const currentGpa = gaps?.academic?.currentGpa;
  const currentSat = gaps?.academic?.currentSat;
  const currentAct = gaps?.academic?.currentAct;

  if (gpaGap === undefined && satGap === undefined) {
    return null;
  }

  const gpaCurrent =
    currentGpa !== undefined
      ? currentGpa
      : gpaGap !== undefined && targetGpa !== undefined
      ? Math.max(0, targetGpa - gpaGap)
      : 'Not available';
  const satCurrent =
    currentSat !== undefined
      ? currentSat
      : satGap !== undefined && targetSat !== undefined
      ? Math.max(0, targetSat - satGap)
      : 'Not taken';
  const actCurrent =
    currentAct !== undefined
      ? currentAct
      : actGap !== undefined && targetAct !== undefined
      ? Math.max(0, targetAct - actGap)
      : 'Not taken';

  return (
    <div className="space-y-3 mb-4">
      <h4 className="font-medium text-sm text-white/70">Your Profile vs. Requirements</h4>
      {gpaGap !== undefined && targetGpa !== undefined && (
        <GapBar
          label="GPA"
          current={gpaCurrent}
          target={targetGpa}
          gap={gpaGap}
          yearsToImprove={yearsToImprove}
        />
      )}
      {satGap !== undefined && targetSat !== undefined && (
        <GapBar
          label="SAT"
          current={satCurrent}
          target={targetSat}
          gap={satGap}
          yearsToImprove={yearsToImprove}
        />
      )}
      {actGap !== undefined && targetAct !== undefined && (
        <GapBar
          label="ACT"
          current={actCurrent}
          target={targetAct}
          gap={actGap}
          yearsToImprove={yearsToImprove}
        />
      )}
    </div>
  );
}

function IndiaRequirementsSection({ india }: { india: NonNullable<ValidationResult['india']> }) {
  const confidenceIcon = india.gpaConversionConfidence === 'high' ? '✓' : '⚠';
  const confidenceClass = india.gpaConversionConfidence === 'high' ? 'text-green-400' : 'text-yellow-400';

  return (
    <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">🇮🇳</span>
        <h4 className="font-semibold">India-Specific Requirements</h4>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <span className={confidenceClass}>{confidenceIcon}</span>
          <span>
            {india.boardSystem} → {india.convertedGPA.toFixed(1)} US GPA
            {india.gpaConversionConfidence !== 'high' && ' (conversion may vary)'}
          </span>
        </div>

        {india.toeflRequired && india.toeflGap > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-red-400">✗</span>
            <span>TOEFL: Need {india.toeflGap} more points (minimum {india.toeflMinimum})</span>
          </div>
        ) : india.toeflRequired ? (
          <div className="flex items-center gap-2">
            <span className="text-green-400">✓</span>
            <span>TOEFL: On track</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-green-400">✓</span>
            <span>TOEFL: Not required</span>
          </div>
        )}

        {india.documentsNeeded.length > 0 && (
          <div>
            <span className="text-yellow-400">📋 Documents still needed:</span>
            <ul className="ml-6 mt-1">
              {india.documentsNeeded.map((doc) => (
                <li key={doc} className="text-white/70">
                  • {doc}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center gap-2">
          <span>🌎</span>
          <span>
            International student support:
            <span className={india.internationalFriendlyScore >= 7 ? 'text-green-400' : 'text-yellow-400'}>
              {' '}
              {india.internationalFriendlyScore}/10
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

function FirstActionCard({ action }: { action: ValidationResult['firstAction'] }) {
  return (
    <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xl">📌</span>
        <span className="font-semibold">Your First Action</span>
      </div>
      <p className="text-white/80 mb-3">{action.description}</p>
      <button
        type="button"
        className="px-4 py-2 bg-purple-500 hover:bg-purple-600 rounded-lg text-sm font-medium transition-colors"
      >
        Add to My Tasks
      </button>
    </div>
  );
}

function AlternativesSection({ alternatives }: { alternatives: ValidationResult['alternatives'] }) {
  return (
    <div className="p-4 bg-white/5 border border-white/10 rounded-lg">
      <h3 className="font-medium text-white mb-2">Alternatives to Consider</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {alternatives.map((alt) => (
          <div key={alt.id || alt.name} className="bg-white/5 rounded-lg p-3">
            <div className="text-white font-medium text-sm">{alt.name}</div>
            {alt.stateCode && (
              <div className="text-white/60 text-xs">
                {alt.city ? `${alt.city}, ${alt.stateCode}` : alt.stateCode}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ValidationResultCard({
  result,
  grade,
  country,
  isPrimary,
}: {
  result: ValidationResult;
  grade: string;
  country: 'US' | 'India';
  isPrimary: boolean;
}) {
  const hasAcademicGaps =
    result.gaps?.academic?.gpaGap !== undefined || result.gaps?.academic?.satGap !== undefined;
  const showGaps = grade !== '9th' || hasAcademicGaps;

  return (
    <div
      className={`p-6 rounded-xl border ${
        isPrimary ? 'border-blue-500' : 'border-white/20'
      } space-y-4`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="text-4xl">🎓</div>
          <div>
            <h3 className="text-xl font-bold">{result.school.name}</h3>
            <p className="text-white/70">{result.major}</p>
          </div>
        </div>
        <ClassificationBadge classification={result.classification} />
      </div>

      <div className={`p-4 rounded-xl mb-4 ${getMessageStyle(result.message.tone)}`}>
        <h4 className="font-semibold mb-1">{result.message.headline}</h4>
        <p className="text-sm text-white/80">{result.message.subtext}</p>
      </div>

      {showGaps && (
        <GapsVisualization
          gaps={result.gaps}
          yearsToImprove={result.yearsToImprove}
        />
      )}

      {country === 'India' && result.india && <IndiaRequirementsSection india={result.india} />}

      <FirstActionCard action={result.firstAction} />

      {result.message.showAlternatives && result.alternatives.length > 0 && (
        <AlternativesSection alternatives={result.alternatives} />
      )}
    </div>
  );
}

function ValidationLoading() {
  return (
    <div className="text-center py-12">
      <div className="text-5xl mb-4 animate-pulse">🔍</div>
      <h3 className="text-xl font-semibold mb-2">Analyzing Your Goal...</h3>
      <p className="text-white/60">
        Checking requirements, comparing your profile, and finding opportunities
      </p>
      <div className="mt-6 w-48 mx-auto h-2 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 animate-loading-bar" />
      </div>
    </div>
  );
}

export default function ValidationStep({
  results,
  grade,
  country,
  loading,
  onContinue,
  onChangeGoal,
}: ValidationStepProps) {
  if (loading) {
    return <ValidationLoading />;
  }

  if (!results || results.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-white/70">No validation results available.</p>
        <button
          onClick={onChangeGoal}
          className="mt-4 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          Change Goal
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="validation-step">
      <h2 className="text-2xl font-semibold">Your Goal Analysis</h2>

      {results.map((result, index) => (
        <ValidationResultCard
          key={result.school.id || result.school.name}
          result={result}
          grade={grade}
          country={country}
          isPrimary={index === 0}
        />
      ))}

      <div className="flex justify-between pt-4">
        <button
          onClick={onChangeGoal}
          data-testid="validation-change"
          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          ← Change Goal
        </button>
        <button
          onClick={onContinue}
          data-testid="validation-continue"
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
        >
          Continue to Roadmap →
        </button>
      </div>
    </div>
  );
}
