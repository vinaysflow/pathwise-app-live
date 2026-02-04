import React, { useState, useEffect } from 'react';
import { MicroAssessmentResult } from '../../services/assessments/MicroAssessmentService';
import { generateProjectedMatches } from '../../services/assessments/ProjectedMatchingService';
import { SchoolService } from '../../services/schools/SchoolService';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { School } from '../../types/School.types';

interface AssessmentResultsProps {
  result: MicroAssessmentResult;
  currentProfile?: StudentProfile;
  onClose?: () => void;
  onViewActionPlan?: () => void;
}

const AssessmentResults: React.FC<AssessmentResultsProps> = ({
  result,
  currentProfile,
  onClose,
  onViewActionPlan
}) => {
  const [projectedMatches, setProjectedMatches] = useState<any>(null);
  const [loadingProjected, setLoadingProjected] = useState(false);

  // Load projected matches for Grade 9-11 students
  useEffect(() => {
    if (result.grade >= 9 && result.grade <= 11 && currentProfile) {
      setLoadingProjected(true);
      // Combine all recommendations
      const allRecommendations = [
        ...result.academicReadiness.recommendations,
        ...result.testPrep.prepStrategy,
        ...result.activities.recommendations,
        ...result.careerMajor.recommendations,
        ...result.collegeReadiness.recommendations,
      ];

      // Load schools and generate projected matches
      SchoolService.getAllSchools()
        .then(schools => {
          const projected = generateProjectedMatches(
            currentProfile,
            schools.slice(0, 100), // Limit to first 100 for performance
            allRecommendations
          );
          setProjectedMatches(projected);
        })
        .catch(error => {
          console.error('Error loading projected matches:', error);
        })
        .finally(() => {
          setLoadingProjected(false);
        });
    }
  }, [result, currentProfile]);
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-500/20 border-green-500/30';
    if (score >= 60) return 'bg-yellow-500/20 border-yellow-500/30';
    if (score >= 40) return 'bg-orange-500/20 border-orange-500/30';
    return 'bg-red-500/20 border-red-500/30';
  };

  const getGradeEmoji = (grade: number) => {
    if (grade === 9) return '🎓';
    if (grade === 10) return '📚';
    return '🚀';
  };

  return (
    <div className="fade-in max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass rounded-xl p-6 border border-white/10">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-2">
              <span>{getGradeEmoji(result.grade)}</span>
              <span>Grade {result.grade} Assessment Results</span>
            </h1>
            <p className="text-white/70">
              Comprehensive analysis of your college readiness
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Overall Score */}
      <div className="glass rounded-xl p-6 border border-white/10">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Overall Score</h2>
          <div className={`text-6xl font-bold ${getScoreColor(result.overallScore)} mb-2`}>
            {result.overallScore}
          </div>
          <div className="text-white/70 text-sm">out of 100</div>
        </div>
        <div className="w-full bg-white/10 rounded-full h-4">
          <div
            className={`h-4 rounded-full transition-all duration-500 ${
              result.overallScore >= 80 ? 'bg-green-500' :
              result.overallScore >= 60 ? 'bg-yellow-500' :
              result.overallScore >= 40 ? 'bg-orange-500' :
              'bg-red-500'
            }`}
            style={{ width: `${result.overallScore}%` }}
          />
        </div>
      </div>

      {/* Category Scores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Academic Readiness */}
        <div className={`glass rounded-xl p-5 border-2 ${getScoreBgColor(result.academicReadiness.score)}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>📚</span>
              <span>Academic</span>
            </h3>
            <span className={`text-2xl font-bold ${getScoreColor(result.academicReadiness.score)}`}>
              {result.academicReadiness.score}
            </span>
          </div>
          <div className="text-white/70 text-sm mb-3">
            <div>GPA: {result.academicReadiness.currentGPA.toFixed(1)}</div>
            <div>Course Rigor: {result.academicReadiness.courseRigor}</div>
            <div>AP/IB: {result.academicReadiness.apIBCount} current, {result.academicReadiness.apIBPlanned} planned</div>
          </div>
          {result.academicReadiness.recommendations.length > 0 && (
            <div className="text-white/80 text-xs">
              <strong>Tip:</strong> {result.academicReadiness.recommendations[0]}
            </div>
          )}
        </div>

        {/* Test Prep */}
        <div className={`glass rounded-xl p-5 border-2 ${getScoreBgColor(result.testPrep.score)}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>🧪</span>
              <span>Test Prep</span>
            </h3>
            <span className={`text-2xl font-bold ${getScoreColor(result.testPrep.score)}`}>
              {result.testPrep.score}
            </span>
          </div>
          <div className="text-white/70 text-sm mb-3">
            <div>Type: {result.testPrep.testType}</div>
            {result.testPrep.currentScore && (
              <div>Current: {result.testPrep.currentScore}</div>
            )}
            {result.testPrep.targetScore && (
              <div>Target: {result.testPrep.targetScore}</div>
            )}
            <div>Status: {result.testPrep.testReadiness}</div>
          </div>
          {result.testPrep.prepStrategy.length > 0 && (
            <div className="text-white/80 text-xs">
              <strong>Strategy:</strong> {result.testPrep.prepStrategy[0]}
            </div>
          )}
        </div>

        {/* Activities */}
        <div className={`glass rounded-xl p-5 border-2 ${getScoreBgColor(result.activities.score)}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>🏆</span>
              <span>Activities</span>
            </h3>
            <span className={`text-2xl font-bold ${getScoreColor(result.activities.score)}`}>
              {result.activities.score}
            </span>
          </div>
          <div className="text-white/70 text-sm mb-3">
            <div>Count: {result.activities.activityCount}</div>
            <div>Leadership: {result.activities.leadershipRoles} roles</div>
            <div>Impact: {result.activities.impactLevel}</div>
          </div>
          {result.activities.recommendations.length > 0 && (
            <div className="text-white/80 text-xs">
              <strong>Tip:</strong> {result.activities.recommendations[0]}
            </div>
          )}
        </div>

        {/* Career/Major */}
        <div className={`glass rounded-xl p-5 border-2 ${getScoreBgColor(result.careerMajor.score)}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>🎯</span>
              <span>Career</span>
            </h3>
            <span className={`text-2xl font-bold ${getScoreColor(result.careerMajor.score)}`}>
              {result.careerMajor.score}
            </span>
          </div>
          <div className="text-white/70 text-sm mb-3">
            <div>Interests: {result.careerMajor.interests.length}</div>
            <div>Pathways: {result.careerMajor.careerPathways.length}</div>
            <div>Alignment: {result.careerMajor.industryAlignment}</div>
          </div>
          {result.careerMajor.recommendations.length > 0 && (
            <div className="text-white/80 text-xs">
              <strong>Tip:</strong> {result.careerMajor.recommendations[0]}
            </div>
          )}
        </div>

        {/* College Readiness */}
        <div className={`glass rounded-xl p-5 border-2 ${getScoreBgColor(result.collegeReadiness.score)}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>🎓</span>
              <span>College Ready</span>
            </h3>
            <span className={`text-2xl font-bold ${getScoreColor(result.collegeReadiness.score)}`}>
              {result.collegeReadiness.score}
            </span>
          </div>
          <div className="text-white/70 text-sm mb-3">
            <div>Timeline: {result.collegeReadiness.timelineAwareness}</div>
            <div>Financial: {result.collegeReadiness.financialPlanning}</div>
            <div>Support: {result.collegeReadiness.supportSystem}</div>
          </div>
          {result.collegeReadiness.recommendations.length > 0 && (
            <div className="text-white/80 text-xs">
              <strong>Tip:</strong> {result.collegeReadiness.recommendations[0]}
            </div>
          )}
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="glass rounded-xl p-6 border border-green-500/30">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>✅</span>
            <span>Strengths</span>
          </h3>
          {result.strengths.length > 0 ? (
            <ul className="space-y-2">
              {result.strengths.map((strength, index) => (
                <li key={index} className="text-white/90 flex items-start gap-2">
                  <span className="text-green-400 mt-1">•</span>
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-white/70 text-sm">Continue building your profile to identify strengths.</p>
          )}
        </div>

        {/* Weaknesses */}
        <div className="glass rounded-xl p-6 border border-red-500/30">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>⚠️</span>
            <span>Areas for Improvement</span>
          </h3>
          {result.weaknesses.length > 0 ? (
            <ul className="space-y-2">
              {result.weaknesses.map((weakness, index) => (
                <li key={index} className="text-white/90 flex items-start gap-2">
                  <span className="text-red-400 mt-1">•</span>
                  <span>{weakness}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-white/70 text-sm">Great job! Keep up the excellent work.</p>
          )}
        </div>
      </div>

      {/* Action Plan Preview */}
      {result.actionPlan.length > 0 && (
        <div className="glass rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📋</span>
            <span>Action Plan</span>
          </h3>
          <div className="space-y-3 mb-4">
            {result.actionPlan.slice(0, 3).map((item, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="text-white font-medium mb-1">{item.task}</div>
                    <div className="text-white/70 text-sm">
                      {item.category.replace('-', ' ')} • {item.estimatedHours} hours
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    item.priority === 'high' ? 'bg-red-500/20 text-red-300' :
                    item.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                    'bg-blue-500/20 text-blue-300'
                  }`}>
                    {item.priority.toUpperCase()}
                  </span>
                </div>
                {item.dueDate && (
                  <div className="text-white/60 text-xs">
                    Due: {new Date(item.dueDate).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
          {result.actionPlan.length > 3 && (
            <p className="text-white/70 text-sm text-center">
              + {result.actionPlan.length - 3} more tasks
            </p>
          )}
          {onViewActionPlan && (
            <button
              onClick={onViewActionPlan}
              className="w-full mt-4 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
            >
              View Full Action Plan
            </button>
          )}
        </div>
      )}

      {/* Timeline Preview */}
      {result.timeline.length > 0 && (
        <div className="glass rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📅</span>
            <span>Timeline</span>
          </h3>
          <div className="space-y-4">
            {result.timeline.slice(0, 6).map((item, index) => (
              <div key={index} className="border-l-2 border-purple-500/30 pl-4 pb-4">
                <div className="text-white font-semibold mb-1">
                  {item.month} {item.year}
                </div>
                {item.milestones.length > 0 && (
                  <div className="text-purple-300 text-sm mb-2">
                    {item.milestones.map((milestone, mIndex) => (
                      <div key={mIndex} className="flex items-center gap-2">
                        <span>🎯</span>
                        <span>{milestone}</span>
                      </div>
                    ))}
                  </div>
                )}
                {item.tasks.length > 0 && (
                  <div className="text-white/70 text-sm">
                    {item.tasks.map((task, tIndex) => (
                      <div key={tIndex} className="flex items-center gap-2">
                        <span>•</span>
                        <span>{task}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {result.timeline.length > 6 && (
            <p className="text-white/70 text-sm text-center mt-4">
              + {result.timeline.length - 6} more months
            </p>
          )}
        </div>
      )}

      {/* College Exploration Section (Grade 9-11 only) */}
      {result.grade >= 9 && result.grade <= 11 && (
        <div className="glass rounded-xl p-6 border border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <span>🎓</span>
            <span>College Exploration</span>
          </h2>
          {loadingProjected ? (
            <div className="text-white/70">Loading projected matches...</div>
          ) : projectedMatches && projectedMatches.improvedSchools.length > 0 ? (
            <div className="space-y-4">
              <p className="text-white/90 text-lg">{projectedMatches.message}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projectedMatches.improvedSchools.slice(0, 6).map((item: any, idx: number) => (
                  <div key={idx} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <h3 className="text-white font-semibold mb-2">{item.school.name}</h3>
                    <div className="text-white/70 text-sm space-y-1">
                      <div>
                        Current: <span className="text-orange-400">{item.currentCategory}</span> ({item.currentProbability}%)
                      </div>
                      <div>
                        Projected: <span className="text-green-400">{item.projectedCategory}</span> ({item.projectedProbability}%)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : projectedMatches ? (
            <p className="text-white/70">
              Keep working on your goals! With your target GPA of {projectedMatches.targetGPA.toFixed(1)} and SAT of {projectedMatches.targetSAT || 'target score'}, you're on the right track.
            </p>
          ) : null}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        {onViewActionPlan && (
          <button
            onClick={onViewActionPlan}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
          >
            View Full Action Plan & Timeline
          </button>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
};

export default AssessmentResults;
