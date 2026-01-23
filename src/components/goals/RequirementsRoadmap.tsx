/**
 * Requirements Roadmap Component
 * 
 * Displays:
 * - Requirements with confidence badges
 * - Gap analysis (if data available) or forward-looking roadmap (if no data)
 * - Action plan items with priority indicators
 */

import React, { useState } from 'react';
import { ConfidenceCalculator } from '../../services/matching/utils/confidenceCalculator';
import type { RequirementsWithConfidence, GapAnalysisWithConfidence, ActionPlanWithConfidence } from '../../types/GoalTypes';
import type { School } from '../../types/School.types';

interface RequirementsRoadmapProps {
  requirements: RequirementsWithConfidence[];
  gaps: GapAnalysisWithConfidence[];
  actionPlans: ActionPlanWithConfidence[];
  schools: School[];
  major: string | string[];
  loading: boolean;
  onSave: () => void;
  onBack: () => void;
}

export default function RequirementsRoadmap({
  requirements,
  gaps,
  actionPlans,
  schools,
  major,
  loading,
  onSave,
  onBack
}: RequirementsRoadmapProps) {
  const [activeTab, setActiveTab] = useState(0);

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 80) {
      return { color: 'green', text: 'High Confidence', icon: '✅', classes: 'bg-green-500/20 text-green-200' };
    } else if (confidence >= 50) {
      return { color: 'yellow', text: 'Medium Confidence', icon: '⚠️', classes: 'bg-yellow-500/20 text-yellow-200' };
    } else {
      return { color: 'red', text: 'Low Confidence', icon: '⚠️', classes: 'bg-red-500/20 text-red-200' };
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin text-4xl mb-4">⏳</div>
        <p className="text-white/70">Calculating your roadmap...</p>
      </div>
    );
  }

  if (!requirements || requirements.length === 0 || !actionPlans || actionPlans.length === 0 || !schools || schools.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-red-200">Failed to generate roadmap. Please try again.</p>
        <button
          onClick={onBack}
          className="mt-4 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Get data for active tab
  const currentRequirements = requirements[activeTab];
  const currentGaps = gaps[activeTab];
  const currentActionPlan = actionPlans[activeTab];
  const currentSchool = schools[activeTab];
  const confidenceBadge = getConfidenceBadge(currentRequirements?.confidence || 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Your Personalized Roadmap</h2>

      {/* Tab Navigation (if multiple schools) */}
      {schools.length > 1 && (
        <div className="flex space-x-2 border-b border-white/20 pb-2">
          {schools.map((school, index) => (
            <button
              key={school.id}
              onClick={() => setActiveTab(index)}
              className={`px-4 py-2 rounded-t-lg transition-colors ${
                activeTab === index
                  ? 'bg-blue-500/30 text-white border-b-2 border-blue-400'
                  : 'bg-white/10 text-white/70 hover:bg-white/20'
              }`}
            >
              {school.name.length > 20 ? `${school.name.substring(0, 20)}...` : school.name}
            </button>
          ))}
        </div>
      )}

      {/* School & Major Info */}
      {currentSchool && (
        <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
          <h3 className="font-medium text-blue-200 mb-1">
            🎓 {currentSchool.name}
          </h3>
          <p className="text-white/70 text-sm">
            Target Major: {Array.isArray(major) ? major.join(', ') : major}
          </p>
        </div>
      )}

      {/* Requirements */}
      {currentRequirements && (
        <div className="p-4 bg-white/10 border border-white/20 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-white">📋 Requirements</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${confidenceBadge.classes}`}>
              {confidenceBadge.icon} {confidenceBadge.text}
            </span>
          </div>
          
          <div className="space-y-2 text-white/90">
            <div>
              <span className="font-medium">Target GPA:</span> {currentRequirements.academic.targetGPA.toFixed(2)}
            </div>
            {currentRequirements.academic.targetSAT && (
              <div>
                <span className="font-medium">Target SAT:</span> {currentRequirements.academic.targetSAT}
              </div>
            )}
            {currentRequirements.academic.targetACT && (
              <div>
                <span className="font-medium">Target ACT:</span> {currentRequirements.academic.targetACT}
              </div>
            )}
            {currentRequirements.testPrep?.toeflTarget && (
              <div>
                <span className="font-medium">Target TOEFL:</span> {currentRequirements.testPrep.toeflTarget}
              </div>
            )}
          </div>

          {currentRequirements.warnings && currentRequirements.warnings.length > 0 && (
            <div className="mt-3 p-2 bg-yellow-500/20 border border-yellow-500/30 rounded text-xs text-yellow-200">
              {currentRequirements.warnings.map((warning, i) => (
                <div key={i}>⚠️ {warning}</div>
              ))}
            </div>
          )}

          {currentRequirements.note && (
            <div className="mt-3 text-xs text-white/60">
              {currentRequirements.note}
            </div>
          )}
        </div>
      )}

      {/* Gap Analysis */}
      {currentGaps && currentGaps.confidence > 0 && currentGaps.academic && (
        <div className="p-4 bg-purple-500/20 border border-purple-500/30 rounded-lg">
          <h3 className="font-medium text-purple-200 mb-3">📊 Gap Analysis</h3>
          
          <div className="space-y-2 text-white/90">
            {currentGaps.academic.gpaGap !== null && currentGaps.academic.gpaGap !== undefined && (
              <div>
                <span className="font-medium">GPA Gap:</span>{' '}
                <span className={currentGaps.academic.gpaGap > 0 ? 'text-red-200' : 'text-green-200'}>
                  {currentGaps.academic.gpaGap > 0 ? '+' : ''}{currentGaps.academic.gpaGap.toFixed(2)} points
                </span>
              </div>
            )}
            {currentGaps.academic.satGap !== null && currentGaps.academic.satGap !== undefined && (
              <div>
                <span className="font-medium">SAT Gap:</span>{' '}
                <span className={currentGaps.academic.satGap > 0 ? 'text-red-200' : 'text-green-200'}>
                  {currentGaps.academic.satGap > 0 ? '+' : ''}{currentGaps.academic.satGap} points
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 text-xs text-white/60">
            Timeline: {currentGaps.timeline.monthsUntilDeadline} months until deadline
          </div>
        </div>
      )}

      {/* Forward-Looking Message */}
      {currentGaps && currentGaps.confidence === 0 && currentGaps.message && (
        <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
          <p className="text-blue-200">{currentGaps.message}</p>
        </div>
      )}

      {/* Action Plan */}
      {currentActionPlan && currentActionPlan.items.length > 0 && (
        <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-green-200">✅ Action Plan</h3>
            <span className="text-xs text-white/60">
              {currentActionPlan.source === 'data-driven' && '📊 Data-Driven'}
              {currentActionPlan.source === 'estimated' && '📈 Estimated'}
              {currentActionPlan.source === 'roadmap' && '🗺️ Roadmap'}
            </span>
          </div>

          <div className="space-y-3">
            {currentActionPlan.items.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        item.priority === 'high' ? 'bg-red-500/20 text-red-200' :
                        item.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-200' :
                        'bg-blue-500/20 text-blue-200'
                      }`}>
                        {item.priority.toUpperCase()}
                      </span>
                      <span className="text-xs text-white/60">{item.category}</span>
                    </div>
                    <div className="font-medium text-white">{item.task}</div>
                    <div className="text-sm text-white/70 mt-1">{item.description}</div>
                    {item.dueDate && (
                      <div className="text-xs text-white/60 mt-1">
                        Due: {new Date(item.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {currentActionPlan.note && (
            <div className="mt-3 text-xs text-white/60">
              {currentActionPlan.note}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between pt-4">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          Back
        </button>
        <button
          onClick={onSave}
          className="px-6 py-3 bg-green-500 hover:bg-green-600 rounded-xl text-white font-medium transition-colors"
        >
          Save {schools.length > 1 ? 'Goals' : 'Goal'} ({schools.length})
        </button>
      </div>
    </div>
  );
}
