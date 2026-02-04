/**
 * Goal Setting Page
 * 
 * Multi-step form for setting academic goals:
 * 1. Goal Selection (school, major, priority)
 * 2. Current State (GPA, test scores, or proxy data)
 * 3. Requirements Roadmap (requirements, gaps, action plan)
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import type { ExplorationProfile } from '../types/ExplorationProfile.types';
import type { ValidationResult } from '../types/ValidationResult.types';

type FlowMode = 'choice' | 'goal-driven' | 'exploration';
type GoalDrivenStep = 'input' | 'validation' | 'roadmap';
type ExplorationStep = 'interest-exploration' | 'current-state' | 'roadmap';

export default function GoalSettingPage() {
  const navigate = useNavigate();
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
    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalSettingPage.tsx:handleSaveGoal',message:'Save goal entry',data:{flowMode,goalDrivenStep,explorationStep,selectedSchoolsCount:selectedSchools.length,requirementsCount:requirements.length,gapsCount:gaps.length,actionPlansCount:actionPlans.length,grade},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H1'})}).catch(()=>{});
    // #endregion
    setLoading(true);
    setError(null);

    try {
      if (flowMode === 'exploration' && explorationData) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalSettingPage.tsx:handleSaveGoal',message:'Exploration save branch',data:{hasExplorationData:true},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H2'})}).catch(()=>{});
        // #endregion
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
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalSettingPage.tsx:handleSaveGoal',message:'Missing data before save',data:{selectedSchoolsCount:selectedSchools.length,requirementsCount:requirements.length,gapsCount:gaps.length,actionPlansCount:actionPlans.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H3'})}).catch(()=>{});
        // #endregion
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
      // #region agent log
      fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalSettingPage.tsx:handleSaveGoal',message:'Attempting to create goals',data:{goalsCount:goalsData.length,firstSchoolName:goalsData[0]?.targetSchoolName},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H4'})}).catch(()=>{});
      // #endregion
      const savedGoals = await Promise.all(
        goalsData.map(data => GoalService.createGoal(userId, data))
      );

      // Filter out any failed creations
      const successfulGoals = savedGoals.filter((goal): goal is StudentGoal => goal !== null);
      
      // #region agent log
      fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalSettingPage.tsx:handleSaveGoal',message:'Goals created result',data:{successfulGoalsCount:successfulGoals.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H5'})}).catch(()=>{});
      // #endregion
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
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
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
