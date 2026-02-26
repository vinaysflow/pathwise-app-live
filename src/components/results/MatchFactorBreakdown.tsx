import React from 'react';
import type { MatchFactor } from '../../services/classification';

interface MatchFactorBreakdownProps {
  factors: MatchFactor[];
  classification: string;
}

const STATUS_CONFIG: Record<
  MatchFactor['status'],
  { label: string; badge: string; icon: string }
> = {
  strong: {
    label: 'Strong',
    badge: 'bg-green-500/15 text-green-300 border border-green-500/30',
    icon: '✓',
  },
  'on-track': {
    label: 'On Track',
    badge: 'bg-blue-500/15 text-blue-300 border border-blue-500/30',
    icon: '→',
  },
  stretch: {
    label: 'Stretch',
    badge: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    icon: '△',
  },
};

export function MatchFactorBreakdown({
  factors,
  classification,
}: MatchFactorBreakdownProps) {
  if (factors.length === 0) return null;

  const topFactor = factors.reduce(
    (a, b) => (a.weight > b.weight ? a : b),
    factors[0],
  );

  return (
    <div className="bg-white/5 rounded-lg p-3 mt-2 mb-2">
      {/* Header */}
      <p className="text-[10px] font-semibold text-white/50 uppercase tracking-wider mb-1.5">
        Why {classification}?
      </p>

      {topFactor && (
        <p className="text-xs text-white/70 mb-3 leading-relaxed">
          Primary factor: <span className="text-white font-medium">{topFactor.label}</span>
          {' — '}your {topFactor.studentValue} vs. school {topFactor.schoolValue}
        </p>
      )}

      {/* Factor rows */}
      <div className="space-y-2">
        {factors.map((factor) => {
          const config = STATUS_CONFIG[factor.status];
          return (
            <div
              key={factor.label}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-xs text-white/70 font-medium shrink-0 w-24">
                {factor.label}
              </span>

              <span className="text-[11px] text-white/40 truncate flex-1 text-right">
                {factor.studentValue !== '—' && (
                  <>You: <span className="text-white/60">{factor.studentValue}</span></>
                )}
                {factor.studentValue !== '—' && factor.schoolValue !== '—' && (
                  <span className="mx-1">·</span>
                )}
                {factor.schoolValue !== '—' && (
                  <>School: <span className="text-white/60">{factor.schoolValue}</span></>
                )}
              </span>

              <span
                className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${config.badge}`}
              >
                {config.icon} {config.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
