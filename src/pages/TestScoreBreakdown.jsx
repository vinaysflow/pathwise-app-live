/**
 * Test Page for ScoreBreakdown Component
 *
 * Demonstrates the ScoreBreakdown component with various score scenarios
 * for manual testing and verification.
 */

import React, { useState } from 'react';
import { ScoreBreakdown } from '../components/portfolio/ScoreBreakdown';

const TestScoreBreakdown = () => {
  const [clickedDimension, setClickedDimension] = useState(null);

  // Test scenarios
  const scenarios = {
    perfect: {
      title: "Perfect Score (A+)",
      description: "All dimensions maxed out - 60/60 points",
      scores: {
        programFit: 20,
        financialFit: 20,
        outcomesFit: 10,
        diversityFit: 10,
        totalScore: 60,
        percentageScore: 100,
        letterGrade: 'A+',
        emoji: '🏆',
        breakdown: {
          programFit: { score: 20, maxScore: 20, percentage: 100 },
          financialFit: { score: 20, maxScore: 20, percentage: 100 },
          outcomesFit: { score: 10, maxScore: 10, percentage: 100 },
          diversityFit: { score: 10, maxScore: 10, percentage: 100 },
        },
      },
    },
    excellent: {
      title: "Excellent Score (A)",
      description: "Strong match across all dimensions - 52/60 points",
      scores: {
        programFit: 18,
        financialFit: 17,
        outcomesFit: 8,
        diversityFit: 9,
        totalScore: 52,
        percentageScore: 87,
        letterGrade: 'A',
        emoji: '💎',
        breakdown: {
          programFit: { score: 18, maxScore: 20, percentage: 90 },
          financialFit: { score: 17, maxScore: 20, percentage: 85 },
          outcomesFit: { score: 8, maxScore: 10, percentage: 80 },
          diversityFit: { score: 9, maxScore: 10, percentage: 90 },
        },
      },
    },
    good: {
      title: "Good Score (B+)",
      description: "Solid match with some areas to improve - 44/60 points",
      scores: {
        programFit: 15,
        financialFit: 14,
        outcomesFit: 8,
        diversityFit: 7,
        totalScore: 44,
        percentageScore: 73,
        letterGrade: 'B+',
        emoji: '⭐',
        breakdown: {
          programFit: { score: 15, maxScore: 20, percentage: 75 },
          financialFit: { score: 14, maxScore: 20, percentage: 70 },
          outcomesFit: { score: 8, maxScore: 10, percentage: 80 },
          diversityFit: { score: 7, maxScore: 10, percentage: 70 },
        },
      },
    },
    average: {
      title: "Average Score (C)",
      description: "Mixed match - some strengths, some weaknesses - 32/60 points",
      scores: {
        programFit: 10,
        financialFit: 12,
        outcomesFit: 5,
        diversityFit: 5,
        totalScore: 32,
        percentageScore: 53,
        letterGrade: 'C',
        emoji: '📊',
        breakdown: {
          programFit: { score: 10, maxScore: 20, percentage: 50 },
          financialFit: { score: 12, maxScore: 20, percentage: 60 },
          outcomesFit: { score: 5, maxScore: 10, percentage: 50 },
          diversityFit: { score: 5, maxScore: 10, percentage: 50 },
        },
      },
    },
    poor: {
      title: "Poor Match (F)",
      description: "Weak match across most dimensions - 15/60 points",
      scores: {
        programFit: 5,
        financialFit: 4,
        outcomesFit: 3,
        diversityFit: 3,
        totalScore: 15,
        percentageScore: 25,
        letterGrade: 'F',
        emoji: '🚨',
        breakdown: {
          programFit: { score: 5, maxScore: 20, percentage: 25 },
          financialFit: { score: 4, maxScore: 20, percentage: 20 },
          outcomesFit: { score: 3, maxScore: 10, percentage: 30 },
          diversityFit: { score: 3, maxScore: 10, percentage: 30 },
        },
      },
    },
    mixed: {
      title: "Mixed Score (B)",
      description: "Strong financial but weak program fit - 38/60 points",
      scores: {
        programFit: 8,
        financialFit: 18,
        outcomesFit: 6,
        diversityFit: 6,
        totalScore: 38,
        percentageScore: 63,
        letterGrade: 'B',
        emoji: '✨',
        breakdown: {
          programFit: { score: 8, maxScore: 20, percentage: 40 },
          financialFit: { score: 18, maxScore: 20, percentage: 90 },
          outcomesFit: { score: 6, maxScore: 10, percentage: 60 },
          diversityFit: { score: 6, maxScore: 10, percentage: 60 },
        },
      },
    },
  };

  const handleDimensionClick = (dimension) => {
    setClickedDimension(dimension);
    setTimeout(() => setClickedDimension(null), 2000);
  };

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-3">
            ScoreBreakdown Component Test Page
          </h1>
          <p className="text-white/60 text-lg">
            Manual testing for all score scenarios and component features
          </p>
        </div>

        {/* Dimension Click Feedback */}
        {clickedDimension && (
          <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce">
            Clicked: {clickedDimension}
          </div>
        )}

        {/* Full Breakdown Scenarios */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Full Breakdown Mode
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Object.entries(scenarios).map(([key, scenario]) => (
              <div key={key} className="space-y-3">
                <div className="bg-white/10 rounded-lg p-4 border border-white/20">
                  <h3 className="text-xl font-semibold text-white mb-1">
                    {scenario.title}
                  </h3>
                  <p className="text-white/60 text-sm mb-4">
                    {scenario.description}
                  </p>
                  <ScoreBreakdown
                    enhancedScores={scenario.scores}
                    onDimensionClick={handleDimensionClick}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compact Mode Scenarios */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Compact Mode
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(scenarios).map(([key, scenario]) => (
              <div key={key} className="space-y-2">
                <div className="text-white/80 text-sm font-medium">
                  {scenario.title}
                </div>
                <ScoreBreakdown
                  enhancedScores={scenario.scores}
                  compact={true}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Edge Cases */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Edge Cases
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Null/Missing Data */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">
                Missing Data
              </h3>
              <ScoreBreakdown enhancedScores={null} />
            </div>

            {/* Zero Scores */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">
                All Zeros
              </h3>
              <ScoreBreakdown
                enhancedScores={{
                  programFit: 0,
                  financialFit: 0,
                  outcomesFit: 0,
                  diversityFit: 0,
                  totalScore: 0,
                  percentageScore: 0,
                  letterGrade: 'F',
                  emoji: '🚨',
                  breakdown: {
                    programFit: { score: 0, maxScore: 20, percentage: 0 },
                    financialFit: { score: 0, maxScore: 20, percentage: 0 },
                    outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
                    diversityFit: { score: 0, maxScore: 10, percentage: 0 },
                  },
                }}
              />
            </div>
          </div>
        </div>

        {/* Interactive Testing Guide */}
        <div className="bg-white/10 border border-white/20 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">
            Testing Checklist
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-white/80">
            <div>
              <h3 className="font-semibold text-white mb-2">Visual Tests</h3>
              <ul className="space-y-2 text-sm">
                <li>✓ Letter grades display correctly (A+ to F)</li>
                <li>✓ Emojis match grade levels</li>
                <li>✓ Progress bar colors change with scores</li>
                <li>✓ Percentage displays accurately</li>
                <li>✓ All 4 dimensions show with icons</li>
                <li>✓ Score values show as "X/Y" format</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Interactive Tests</h3>
              <ul className="space-y-2 text-sm">
                <li>✓ Info buttons (ⓘ) are clickable</li>
                <li>✓ Clicking shows dimension name in toast</li>
                <li>✓ Compact mode hides dimension details</li>
                <li>✓ Full mode shows all breakdowns</li>
                <li>✓ Null data shows fallback message</li>
                <li>✓ Zero scores render without errors</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Responsive Tests</h3>
              <ul className="space-y-2 text-sm">
                <li>✓ Resize window - layout adapts</li>
                <li>✓ Mobile view (narrow screen)</li>
                <li>✓ Tablet view (medium screen)</li>
                <li>✓ Desktop view (wide screen)</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Accessibility Tests</h3>
              <ul className="space-y-2 text-sm">
                <li>✓ Tab through info buttons with keyboard</li>
                <li>✓ Press Enter/Space to activate buttons</li>
                <li>✓ Screen reader can read progress bars</li>
                <li>✓ Color contrast is sufficient</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestScoreBreakdown;
