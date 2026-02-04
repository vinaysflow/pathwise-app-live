import React from 'react';
import type { GradeMessaging } from '../../utils/gradeMessaging';

interface ChoicePointStepProps {
  grade: string;
  country: 'US' | 'India';
  messaging: GradeMessaging;
  onChooseGoalDriven: () => void;
  onChooseExploration: () => void;
}

export default function ChoicePointStep({
  grade,
  country,
  messaging,
  onChooseGoalDriven,
  onChooseExploration,
}: ChoicePointStepProps) {
  const isIndia = country === 'India';

  return (
    <div className="space-y-6" data-testid="choice-point">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
          {messaging.choiceHeadline}
        </h2>
        <p className="text-white/70 text-sm md:text-base">
          {messaging.choiceSubtext}
        </p>
        <p className="text-white/50 text-xs mt-2">
          Grade {grade} • {isIndia ? 'India' : 'US'} track
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onChooseGoalDriven}
          data-testid="choice-goal-driven"
          className="glass rounded-xl p-6 border border-white/20 text-left hover:bg-white/10 transition-all duration-200"
        >
          <div className="text-3xl mb-3">🎯</div>
          <div className="text-white font-semibold text-lg mb-2">
            {messaging.goalDrivenLabel}
          </div>
          <div className="text-white/70 text-sm">
            {messaging.goalDrivenDesc}
          </div>
          {isIndia && (
            <div className="mt-3 text-xs text-white/60">
              We will check Indian credential and TOEFL requirements.
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onChooseExploration}
          data-testid="choice-exploration"
          className="glass rounded-xl p-6 border border-white/20 text-left hover:bg-white/10 transition-all duration-200"
        >
          <div className="text-3xl mb-3">🧭</div>
          <div className="text-white font-semibold text-lg mb-2">
            {messaging.explorationLabel}
          </div>
          <div className="text-white/70 text-sm">
            {messaging.explorationDesc}
          </div>
        </button>
      </div>
    </div>
  );
}
