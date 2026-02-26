/**
 * Goal Setting Page
 * 
 * Multi-step form for setting academic goals:
 * 1. Goal Selection (school, major, priority)
 * 2. Current State (GPA, test scores, or proxy data)
 * 3. Requirements Roadmap (requirements, gaps, action plan)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';
import { useProfile } from '../hooks/useProfile';
import { GoalService } from '../services/goals/GoalService';
import { GoalValidationOrchestrator } from '../services/goals/GoalValidationOrchestrator';
import { GoalReengineeringService } from '../services/goals/GoalReengineeringService';
import { logError } from '../utils/monitoring';
import ChoicePointStep from '../components/goals/ChoicePointStep';
import GoalSelectionStep from '../components/goals/GoalSelectionStep';
import ValidationStep from '../components/goals/ValidationStep';
import InterestExplorationStep from '../components/goals/InterestExplorationStep';
import CurrentStateStep from '../components/goals/CurrentStateStep';
import GradeAppropriateRoadmap from '../components/goals/GradeAppropriateRoadmap';
import GradeAwareRoadmap from '../components/goals/GradeAwareRoadmap';
import { getGradeMessaging } from '../utils/gradeMessaging';
import type {
  StudentGoal,
  RequirementsWithConfidence,
  GapAnalysisWithConfidence,
  ActionPlanWithConfidence,
} from '../types/GoalTypes';
import type { StudentProfile } from '../types/StudentProfile.types';
import type { School } from '../types/School.types';
import type { ExplorationProfile, AcademicInterest, Activity } from '../types/ExplorationProfile.types';
import type { ValidationResult } from '../types/ValidationResult.types';

type FlowMode = 'choice' | 'goal-driven' | 'exploration';
type GoalDrivenStep = 'input' | 'validation' | 'roadmap';
type ExplorationStep = 'interest-exploration' | 'current-state' | 'roadmap';

export default function GoalSettingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as {
    fromAssessment?: boolean;
    assessmentResult?: {
      grade?: number;
      overallScore?: number;
      strengths?: string[];
      weaknesses?: string[];
      careerMajor?: { interests?: string[]; careerPathways?: string[] };
      activities?: { recommendations?: string[] };
      testPrep?: { score?: number; testType?: string };
      academicReadiness?: { score?: number; currentGPA?: number };
    };
  } | null;
  const { user } = useAuth();
  const { profile: normalizedProfile } = useProfile();
  const rawProfile = normalizedProfile?._raw || {};
  const profileForGoals: StudentProfile = {
    ...normalizedProfile,
    major: normalizedProfile?.major || undefined,
    gpa_range: normalizedProfile?.gpaRangeData ?? undefined,
    test_score_range: normalizedProfile?.testScoreRangeData ?? undefined,
  };
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Goal data
  const [selectedSchools, setSelectedSchools] = useState<School[]>([]);
  const [selectedMajor, setSelectedMajor] = useState<string | string[]>([]);
  const [priority, setPriority] = useState<'dream' | 'target' | 'safety'>('target');
  const [applicationDeadline, setApplicationDeadline] = useState<string>('');
  
  // Calculated data (arrays - one per school)
  const [requirements, setRequirements] = useState<RequirementsWithConfidence[]>([]);
  const [gaps, setGaps] = useState<GapAnalysisWithConfidence[]>([]);
  const [actionPlans, setActionPlans] = useState<ActionPlanWithConfidence[]>([]);
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  
  // Current state data
  const [currentStateData, setCurrentStateData] = useState<{
    hasRealData: boolean;
    hasProxyData: boolean;
    gpa?: number;
    sat?: number;
    middleSchoolGrades?: StudentProfile['middleSchoolGrades'];
    practiceTestScore?: number;
  }>({
    hasRealData: false,
    hasProxyData: false
  });

  // Detect country and grade
  const country = (normalizedProfile.residencyCountry || 'US') as 'US' | 'India';
  const grade = normalizedProfile.grade || '12th';
  const messaging = getGradeMessaging(grade, country);
  
  const isUnderclassman = grade === '9th' || grade === '10th' || grade === '11th';
  
  const [flowMode, setFlowMode] = useState<FlowMode>(
    isUnderclassman ? 'choice' : 'goal-driven'
  );
  const [goalDrivenStep, setGoalDrivenStep] = useState<GoalDrivenStep>('input');
  const [explorationStep, setExplorationStep] = useState<ExplorationStep>('interest-exploration');

  // Exploration data for 9th grade
  const [explorationData, setExplorationData] = useState<ExplorationProfile | null>(null);

  // Pre-populate from assessment results when navigating from "View Action Plan"
  useEffect(() => {
    if (!navState?.fromAssessment || !navState.assessmentResult) return;

    const result = navState.assessmentResult;

    // Valid AcademicInterest values for filtering
    const VALID_INTERESTS = new Set<string>([
      'science', 'technology', 'engineering', 'math', 'business', 'art',
      'music', 'writing', 'health', 'law', 'social', 'environment',
      'education', 'languages', 'history', 'philosophy',
    ]);

    // Map assessment interests to valid AcademicInterest values
    const mappedInterests = [
      ...(Array.isArray(result.careerMajor?.interests) ? result.careerMajor.interests : []),
      ...(Array.isArray(result.careerMajor?.careerPathways) ? result.careerMajor.careerPathways : []),
    ]
      .map((s) => String(s).toLowerCase())
      .filter((s) => VALID_INTERESTS.has(s)) as AcademicInterest[];

    // Auto-select exploration flow (not goal-driven)
    setFlowMode('exploration');

    // Only set exploration data and skip interest step if we have meaningful data
    if (mappedInterests.length > 0 || (Array.isArray(result.strengths) && result.strengths.length > 0)) {
      const assessmentExplorationData: ExplorationProfile = {
        academicInterests: mappedInterests.slice(0, 5),
        campusEnvironment: 'any',
        campusSize: 'any',
        activities: [],
        careerCuriosity: Array.isArray(result.careerMajor?.careerPathways) ? result.careerMajor.careerPathways : [],
        learningStyle: 'mixed',
        completedAt: new Date().toISOString(),
        version: 1,
      };

      setExplorationData(assessmentExplorationData);
      // Skip interest exploration step — go directly to current state
      setExplorationStep('current-state');
    }

    // Pre-populate current state data if available
    if (result.academicReadiness?.currentGPA || result.testPrep?.score) {
      setCurrentStateData((prev) => ({
        ...prev,
        hasProxyData: true,
        gpa: result.academicReadiness?.currentGPA ?? prev.gpa,
        practiceTestScore: result.testPrep?.score ?? prev.practiceTestScore,
      }));
    }

    // Clear the navigation state so refresh doesn't re-trigger
    window.history.replaceState({}, document.title);
  }, []); // Empty deps — run once on mount only

  // Step 1a: Interest Exploration Complete (exploration path)
  const handleInterestExplorationComplete = (data: ExplorationProfile) => {
    setExplorationData(data);
    setExplorationStep('current-state');
  };

  const handleChooseGoalDriven = () => {
    setFlowMode('goal-driven');
    setGoalDrivenStep('input');
  };

  const handleChooseExploration = () => {
    setFlowMode('exploration');
    setExplorationStep('interest-exploration');
  };

  // Goal Input Complete (goal-driven path)
  const handleGoalInputComplete = async (
    schools: School[],
    major: string | string[]
  ) => {
    setSelectedSchools(schools);
    setSelectedMajor(major);
    setError(null);

    if (schools.length === 0) {
      setFlowMode('exploration');
      setExplorationStep('interest-exploration');
      return;
    }

    setLoading(true);
    try {
      const requirementsData = await Promise.all(
        schools.map((school) =>
          GoalReengineeringService.calculateRequirements(
            school,
            Array.isArray(major) ? major[0] : major,
            country
          )
        )
      );
      const gapsData = requirementsData.map((requirement) =>
        GoalReengineeringService.analyzeGaps(
          profileForGoals,
          requirement,
          !!profileForGoals.gpa
        )
      );
      const actionPlanData = gapsData.map((gap, index) =>
        GoalReengineeringService.generateActionPlan(
          gap,
          requirementsData[index],
          profileForGoals,
          true
        )
      );

      const results = await GoalValidationOrchestrator.validateMultipleGoals(
        schools,
        major,
        profileForGoals,
        { grade, country }
      );

      setValidationResults(results);
      setRequirements(requirementsData as RequirementsWithConfidence[]);
      setGaps(gapsData as GapAnalysisWithConfidence[]);
      setActionPlans(actionPlanData as ActionPlanWithConfidence[]);
      setGoalDrivenStep('validation');
    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'GoalSettingPage',
        action: 'handleGoalInputComplete'
      });
      setError('Failed to validate goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Current State Complete (exploration path)
  const handleCurrentStateComplete = (stateData: typeof currentStateData) => {
    setCurrentStateData(stateData);
    setExplorationStep('roadmap');
  };

  const handleValidationContinue = () => {
    setGoalDrivenStep('roadmap');
  };

  const handleValidationChangeGoal = () => {
    setGoalDrivenStep('input');
  };

  // Save goals (goal-driven) or exploration profile (exploration)
  const handleSaveGoal = async () => {
    setLoading(true);
    setError(null);

    try {
      if (flowMode === 'exploration' && explorationData) {
        const updatedProfile = {
          ...rawProfile,
          explorationProfile: explorationData,
          goalSettingComplete: true
        };
        StorageHelper.save('profile', updatedProfile);
        navigate('/explore');
        return;
      }

      // Goal-driven: Require schools and full data
      if (selectedSchools.length === 0 || requirements.length === 0 || gaps.length === 0 || actionPlans.length === 0) {
        setError('Please complete all steps before saving.');
        setLoading(false);
        return;
      }

      if (selectedSchools.length !== requirements.length || 
          selectedSchools.length !== gaps.length || 
          selectedSchools.length !== actionPlans.length) {
        setError('Data mismatch. Please try again.');
        setLoading(false);
        return;
      }

      const userId = user?.id || 'guest';
      
      // Create one goal per school
      const goalsData = selectedSchools.map((school, index) => ({
        targetSchoolId: school.id,
        targetSchoolName: school.name,
        targetMajor: selectedMajor,
        priority,
        applicationDeadline,
        gradeWhenSet: grade,
        country,
        isLocked: country === 'India' && grade === '11th', // Lock for India 11th graders
        isPrimary: index === 0, // First goal is primary
        requirements: requirements[index],
        gaps: gaps[index],
        actionPlan: actionPlans[index],
        progress: {
          milestonesCompleted: [],
          lastUpdated: new Date().toISOString(),
          completionPercentage: 0
        },
        previousGoalId: undefined
      }));

      // Create all goals in parallel
      const savedGoals = await Promise.all(
        goalsData.map(data => GoalService.createGoal(userId, data))
      );

      // Filter out any failed creations
      const successfulGoals = savedGoals.filter((goal): goal is StudentGoal => goal !== null);
      
      if (successfulGoals.length > 0) {
        // Update profile with primary goal info
        const updatedProfile = {
          ...rawProfile,
          primaryGoalId: successfulGoals[0].id,
          goalSettingComplete: true
        };
        StorageHelper.save('profile', updatedProfile);
        
        // Navigate based on grade
        const nextPath = isUnderclassman ? '/explore' : '/results';
        navigate(nextPath);
      } else {
        setError('Failed to save goals. Please try again.');
      }

    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'GoalSettingPage',
        action: 'handleSaveGoal'
      });
      setError('Failed to save goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Skip goal setting
  const handleSkip = () => {
    navigate('/explore');
  };

  const showProgress = flowMode !== 'choice';
  const progressSteps = flowMode === 'goal-driven'
    ? ['Input', 'Validation', 'Roadmap']
    : ['Explore', 'Current State', 'Roadmap'];
  const activeIndex = flowMode === 'goal-driven'
    ? (goalDrivenStep === 'input' ? 0 : goalDrivenStep === 'validation' ? 1 : 2)
    : (explorationStep === 'interest-exploration' ? 0 : explorationStep === 'current-state' ? 1 : 2);

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">
            {flowMode === 'choice'
              ? messaging.choiceHeadline
              : flowMode === 'exploration'
                ? 'Explore Your Path'
                : 'Set Your Academic Goals'}
          </h1>
          <p className="text-white/70">
            {flowMode === 'choice'
              ? messaging.choiceSubtext
              : flowMode === 'goal-driven' && goalDrivenStep === 'validation'
                ? 'Here is how your goals stack up right now.'
                : flowMode === 'goal-driven' && goalDrivenStep === 'roadmap'
                  ? 'Your personalized roadmap to success.'
                  : messaging.goalDrivenDesc}
          </p>
        </div>

        {/* Progress Indicator */}
        {showProgress && (
          <div className="flex justify-center mb-8">
            <div className="flex items-center space-x-4">
              {progressSteps.map((label, index) => (
                <React.Fragment key={label}>
                  <div className={`flex items-center ${activeIndex === index ? 'text-blue-400' : 'text-white/50'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeIndex === index ? 'bg-blue-500' : 'bg-white/20'}`}>
                      {index + 1}
                    </div>
                    <span className="ml-2">{label}</span>
                  </div>
                  {index < progressSteps.length - 1 && (
                    <div className="w-16 h-1 bg-white/20"></div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Step Content */}
        <div className="glass p-6 rounded-lg border border-blue-700/30">
          {flowMode === 'choice' && (
            <ChoicePointStep
              grade={grade}
              country={country}
              messaging={messaging}
              onChooseGoalDriven={handleChooseGoalDriven}
              onChooseExploration={handleChooseExploration}
            />
          )}

          {flowMode === 'goal-driven' && goalDrivenStep === 'input' && (
            <GoalSelectionStep
              onComplete={handleGoalInputComplete}
              onBack={() => (isUnderclassman ? setFlowMode('choice') : navigate('/results'))}
              country={country}
              grade={grade}
              messaging={messaging}
            />
          )}

          {flowMode === 'goal-driven' && goalDrivenStep === 'validation' && (
            <ValidationStep
              results={validationResults}
              grade={grade}
              country={country}
              loading={loading}
              onContinue={handleValidationContinue}
              onChangeGoal={handleValidationChangeGoal}
            />
          )}

          {flowMode === 'goal-driven' && goalDrivenStep === 'roadmap' && (
            grade === '9th' || grade === '10th' || grade === '11th' ? (
              <GradeAwareRoadmap
                results={validationResults}
                grade={grade}
                country={country}
                onSave={handleSaveGoal}
                onBack={() => setGoalDrivenStep('validation')}
              />
            ) : (
              <GradeAppropriateRoadmap
                grade={grade}
                country={country}
                requirements={requirements}
                gaps={gaps}
                actionPlans={actionPlans}
                schools={selectedSchools}
                major={selectedMajor}
                indiaFactors={validationResults[0]?.india}
                loading={loading}
                onSave={handleSaveGoal}
                onBack={() => setGoalDrivenStep('validation')}
              />
            )
          )}

          {flowMode === 'exploration' && explorationStep === 'interest-exploration' && (
            <InterestExplorationStep
              onComplete={handleInterestExplorationComplete}
              onSkip={handleSkip}
              profile={profileForGoals}
              country={country}
            />
          )}

          {flowMode === 'exploration' && explorationStep === 'current-state' && (
            <CurrentStateStep
              profile={profileForGoals}
              onComplete={handleCurrentStateComplete}
              onBack={() => setExplorationStep('interest-exploration')}
              grade={grade}
            />
          )}

          {flowMode === 'exploration' && explorationStep === 'roadmap' && (
            <GradeAppropriateRoadmap
              grade={grade}
              country={country}
              explorationData={explorationData || undefined}
              loading={loading}
              onSave={handleSaveGoal}
              onBack={() => setExplorationStep('current-state')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
