/**
 * Grade-Appropriate Roadmap Component
 * 
 * Replaces RequirementsRoadmap with grade-specific content:
 * - 9th Grade: "Your 4-Year Journey" with yearly milestones
 * - 10th Grade: "Building Your Foundation" with this-year focus
 * - 11th Grade: "Your Application Roadmap" (strategic planning)
 * - 12th Grade: Use RequirementsRoadmap (handled in parent)
 */

import React from 'react';
import type {
  RequirementsWithConfidence,
  GapAnalysisWithConfidence,
  ActionPlanWithConfidence,
} from '../../types/GoalTypes';
import type { IndiaValidationFactors } from '../../types/ValidationResult.types';
import type { School } from '../../types/School.types';
import type { ExplorationProfile } from '../../types/ExplorationProfile.types';

interface GradeAppropriateRoadmapProps {
  grade: string;
  country?: 'US' | 'India';
  // For 9th: exploration data
  explorationData?: ExplorationProfile;
  // For 10th/11th: existing roadmap data
  requirements?: RequirementsWithConfidence[];
  gaps?: GapAnalysisWithConfidence[];
  actionPlans?: ActionPlanWithConfidence[];
  schools?: School[];
  major?: string | string[];
  indiaFactors?: IndiaValidationFactors;
  // Common props
  loading: boolean;
  onSave: () => void;
  onBack: () => void;
}

export default function GradeAppropriateRoadmap({
  grade,
  country,
  explorationData,
  requirements,
  gaps,
  actionPlans,
  schools,
  major,
  indiaFactors,
  loading,
  onSave,
  onBack
}: GradeAppropriateRoadmapProps) {
  const isIndia = country === 'India';
  
  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin text-4xl mb-4">⏳</div>
        <p className="text-white/70">Calculating your roadmap...</p>
      </div>
    );
  }

  // 9th Grade: 4-Year Journey
  if (grade === '9th') {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold mb-4">Your 4-Year Journey</h2>
        <p className="text-white/70 mb-6">
          Starting now gives you 4 years to discover your path. Here's what each year looks like:
        </p>

        {/* Yearly Milestones */}
        <div className="space-y-4">
          {/* 9th Grade */}
          <div className="p-4 bg-purple-500/20 border border-purple-500/30 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="text-2xl">🎒</div>
              <h3 className="font-semibold text-purple-200">9th Grade: Explore & Build Habits</h3>
            </div>
            <ul className="text-white/90 text-sm space-y-1 ml-11">
              <li>• Focus on getting good grades (this sets your foundation)</li>
              <li>• Try different clubs and activities</li>
              <li>• Explore subjects you're curious about</li>
              <li>• Build good study habits</li>
            </ul>
          </div>

          {/* 10th Grade */}
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="text-2xl">📚</div>
              <h3 className="font-semibold text-blue-200">10th Grade: Build Your Foundation</h3>
            </div>
            <ul className="text-white/90 text-sm space-y-1 ml-11">
              <li>• Maintain or improve your GPA</li>
              <li>• Start thinking about standardized tests (PSAT)</li>
              <li>• Go deeper in activities you enjoy</li>
              <li>• Take challenging courses (honors, AP if available)</li>
            </ul>
          </div>

          {/* 11th Grade */}
          <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="text-2xl">📖</div>
              <h3 className="font-semibold text-green-200">11th Grade: Test Prep & Planning</h3>
            </div>
            <ul className="text-white/90 text-sm space-y-1 ml-11">
              <li>• Take SAT/ACT (aim for your best score)</li>
              <li>• Research colleges that match your interests</li>
              <li>• Take leadership roles in activities</li>
              <li>• Start thinking about majors and careers</li>
            </ul>
          </div>

          {/* 12th Grade */}
          <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="text-2xl">🎓</div>
              <h3 className="font-semibold text-yellow-200">12th Grade: Apply & Decide</h3>
            </div>
            <ul className="text-white/90 text-sm space-y-1 ml-11">
              <li>• Finalize your college list</li>
              <li>• Write application essays</li>
              <li>• Submit applications</li>
              <li>• Make your final decision</li>
            </ul>
          </div>
        </div>

        {/* Exploration Profile Summary */}
        {explorationData && (
          <div className="p-4 bg-white/10 border border-white/20 rounded-lg mt-6">
            <h3 className="font-medium text-white mb-2">Your Exploration Profile</h3>
            <div className="text-white/70 text-sm space-y-1">
              {explorationData.academicInterests.length > 0 && (
                <p><strong>Academic Interests:</strong> {explorationData.academicInterests.join(', ')}</p>
              )}
              <p><strong>Campus:</strong> {explorationData.campusEnvironment}, {explorationData.campusSize}</p>
              {explorationData.activities.length > 0 && (
                <p><strong>Activities:</strong> {explorationData.activities.join(', ')}</p>
              )}
              {explorationData.careerCuriosity.length > 0 && (
                <p><strong>Career Curiosity:</strong> {explorationData.careerCuriosity.join(', ')}</p>
              )}
              <p><strong>Learning Style:</strong> {explorationData.learningStyle}</p>
              {explorationData.studyAbroadMotivation && explorationData.studyAbroadMotivation.length > 0 && (
                <p><strong>Study Abroad Motivation:</strong> {explorationData.studyAbroadMotivation.join(', ')}</p>
              )}
            </div>
          </div>
        )}

        {/* India Timeline (9th grade) */}
        {isIndia && (
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg mt-6">
            <h3 className="font-medium text-blue-200 mb-2">🇮🇳 India-Specific Timeline</h3>
            <ul className="text-white/80 text-sm space-y-1">
              <li>• Start tracking SAT/TOEFL timelines early</li>
              <li>• Keep school transcripts organized for credential evaluation</li>
              <li>• Learn about US application requirements for international students</li>
            </ul>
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
            data-testid="roadmap-save"
            className="px-6 py-3 bg-green-500 hover:bg-green-600 rounded-xl text-white font-medium transition-colors"
          >
            Start Exploring
          </button>
        </div>
      </div>
    );
  }

  // 10th Grade: Building Your Foundation
  if (grade === '10th') {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold mb-4">Building Your Foundation</h2>
        <p className="text-white/70 mb-6">
          This year is about building. The choices you make now open doors later.
        </p>

        {/* This Year Focus */}
        <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
          <h3 className="font-medium text-blue-200 mb-3">This Year's Focus</h3>
          <div className="space-y-3 text-white/90">
            <div>
              <strong>GPA Improvement:</strong> Maintain or improve your grades. Every point matters!
            </div>
            <div>
              <strong>Test Prep Planning:</strong> Start thinking about the PSAT and SAT/ACT. You have time to prepare.
            </div>
            <div>
              <strong>Activity Depth:</strong> Go deeper in 2-3 activities you really enjoy. Quality over quantity.
            </div>
          </div>
        </div>

        {isIndia && (
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
            <h3 className="font-medium text-blue-200 mb-3">🇮🇳 India-Specific Focus</h3>
            <div className="text-white/90 text-sm space-y-2">
              <div>
                TOEFL/IELTS Prep: Start planning English proficiency tests.
              </div>
              <div>
                Credential Evaluation: Begin preparing documents for WES/ECE.
              </div>
              <div>
                Financial Docs: Organize bank statements and support documents.
              </div>
              {indiaFactors && (
                <div>
                  Converted GPA: {indiaFactors.convertedGPA.toFixed(2)} ({indiaFactors.gpaConversionConfidence})
                </div>
              )}
            </div>
          </div>
        )}

        {/* Projected Matching Preview (if schools selected) */}
        {schools && schools.length > 0 && requirements && requirements.length > 0 && (
          <div className="p-4 bg-purple-500/20 border border-purple-500/30 rounded-lg">
            <h3 className="font-medium text-purple-200 mb-3">Based on Your Interests</h3>
            <p className="text-white/90 text-sm mb-2">
              Here are school types to explore based on your profile:
            </p>
            <div className="space-y-2">
              {schools.map((school, index) => (
                <div key={school.id} className="text-white/70 text-sm">
                  • {school.name} - {requirements[index]?.academic.targetGPA.toFixed(1)} GPA target
                </div>
              ))}
            </div>
          </div>
        )}

        {/* School Type Recommendations (if no schools) */}
        {(!schools || schools.length === 0) && major && (
          <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
            <h3 className="font-medium text-green-200 mb-3">School Type Recommendations</h3>
            <p className="text-white/90 text-sm">
              Based on your interest in <strong>{Array.isArray(major) ? major.join(', ') : major}</strong>, 
              consider exploring:
            </p>
            <ul className="text-white/70 text-sm mt-2 space-y-1">
              <li>• Research universities (if you're interested in research)</li>
              <li>• Liberal arts colleges (for broad exploration)</li>
              <li>• Specialized programs (for focused study)</li>
            </ul>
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
            data-testid="roadmap-save"
            className="px-6 py-3 bg-green-500 hover:bg-green-600 rounded-xl text-white font-medium transition-colors"
          >
            Build Your Foundation
          </button>
        </div>
      </div>
    );
  }

  // 11th Grade: Application Roadmap (similar to RequirementsRoadmap but strategic)
  if (grade === '11th') {
    if (!requirements || requirements.length === 0 || !actionPlans || actionPlans.length === 0 || !schools || schools.length === 0) {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold mb-4">Your Application Roadmap</h2>
          <p className="text-white/70 mb-6">
            You're in the home stretch. Let's create a strategic plan together.
          </p>
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
            <p className="text-blue-200">
              Complete the previous steps to see your personalized roadmap.
            </p>
          </div>
          <div className="flex justify-between pt-4">
            <button
              onClick={onBack}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      );
    }

    const currentRequirements = requirements[0];
    const currentGaps = gaps && gaps[0];
    const currentActionPlan = actionPlans[0];
    const currentSchool = schools[0];

    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold mb-4">Your Application Roadmap</h2>
        <p className="text-white/70 mb-6">
          You're in the home stretch. Here's your strategic plan:
        </p>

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
            <h3 className="font-medium text-white mb-3">📋 Requirements</h3>
            <div className="space-y-2 text-white/90">
              <div>
                <span className="font-medium">Target GPA:</span> {currentRequirements.academic.targetGPA.toFixed(2)}
              </div>
              {currentRequirements.academic.targetSAT && (
                <div>
                  <span className="font-medium">Target SAT:</span> {currentRequirements.academic.targetSAT}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Gap Analysis */}
        {currentGaps && currentGaps.confidence > 0 && currentGaps.academic && (
          <div className="p-4 bg-purple-500/20 border border-purple-500/30 rounded-lg">
            <h3 className="font-medium text-purple-200 mb-3">📊 Where You Stand</h3>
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
          </div>
        )}

        {/* Action Plan */}
        {currentActionPlan && currentActionPlan.items.length > 0 && (
          <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
            <h3 className="font-medium text-green-200 mb-3">✅ Strategic Action Plan</h3>
            <div className="space-y-3">
              {currentActionPlan.items.slice(0, 5).map((item) => (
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
                      </div>
                      <div className="font-medium text-white">{item.task}</div>
                      <div className="text-sm text-white/70 mt-1">{item.description}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isIndia && (
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
            <h3 className="font-medium text-blue-200 mb-3">🇮🇳 India Timeline Additions</h3>
            <ul className="text-white/80 text-sm space-y-1">
              <li>• TOEFL/IELTS test scheduling and score reporting</li>
              <li>• Credential evaluation (WES/ECE) processing window</li>
              <li>• Financial documentation checklist for I-20</li>
              <li>• Visa timeline planning (I-20, SEVIS, interview)</li>
            </ul>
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
            data-testid="roadmap-save"
            className="px-6 py-3 bg-green-500 hover:bg-green-600 rounded-xl text-white font-medium transition-colors"
          >
            Save Goal
          </button>
        </div>
      </div>
    );
  }

  // Fallback (shouldn't reach here for 12th grade)
  return (
    <div className="text-center py-8">
      <p className="text-white/70">Roadmap not available for this grade level.</p>
      <button
        onClick={onBack}
        className="mt-4 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
      >
        Go Back
      </button>
    </div>
  );
}
