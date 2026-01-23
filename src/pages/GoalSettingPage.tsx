/**
 * Goal Setting Page
 * 
 * Multi-step form for setting academic goals:
 * 1. Goal Selection (school, major, priority)
 * 2. Current State (GPA, test scores, or proxy data)
 * 3. Requirements Roadmap (requirements, gaps, action plan)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';
import { GoalService } from '../services/goals/GoalService';
import { GoalReengineeringService } from '../services/goals/GoalReengineeringService';
import { logError } from '../utils/monitoring';
import GoalSelectionStep from '../components/goals/GoalSelectionStep';
import CurrentStateStep from '../components/goals/CurrentStateStep';
import RequirementsRoadmap from '../components/goals/RequirementsRoadmap';
import type { StudentGoal, RequirementsWithConfidence, GapAnalysisWithConfidence, ActionPlanWithConfidence } from '../types/GoalTypes';
import type { StudentProfile } from '../types/StudentProfile.types';
import type { School } from '../types/School.types';

type Step = 'selection' | 'current-state' | 'roadmap';

export default function GoalSettingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = StorageHelper.load('profile') || {};
  
  const [currentStep, setCurrentStep] = useState<Step>('selection');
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

  // Detect country
  const country = (profile.residency_country || profile.residencyCountry || 'US') as 'US' | 'India';
  const grade = profile.grade || '12th';

  // Step 1: Goal Selection Complete
  const handleGoalSelectionComplete = (
    schools: School[],
    major: string | string[],
    selectedPriority: 'dream' | 'target' | 'safety',
    deadline?: string
  ) => {
    setSelectedSchools(schools);
    setSelectedMajor(major);
    setPriority(selectedPriority);
    if (deadline) setApplicationDeadline(deadline);
    setCurrentStep('current-state');
  };

  // Step 2: Current State Complete
  const handleCurrentStateComplete = (stateData: typeof currentStateData) => {
    setCurrentStateData(stateData);
    setCurrentStep('roadmap');
    
    // Calculate requirements, gaps, and action plan
    calculateGoalData(stateData);
  };

  // Calculate requirements, gaps, and action plan for all schools
  const calculateGoalData = async (stateData: typeof currentStateData) => {
    setLoading(true);
    setError(null);

    try {
      if (selectedSchools.length === 0 || !selectedMajor) {
        throw new Error('At least one school and major are required');
      }

      const major = Array.isArray(selectedMajor) ? selectedMajor[0] : selectedMajor;
      const profileForGaps: StudentProfile = {
        ...profile,
        gpa: stateData.gpa,
        satScore: stateData.sat,
        middleSchoolGrades: stateData.middleSchoolGrades,
        practiceTestScore: stateData.practiceTestScore,
      };

      // Calculate for ALL selected schools in parallel
      const allReqs = await Promise.all(
        selectedSchools.map(school => 
          GoalReengineeringService.calculateRequirements(school, major, country)
        )
      );
      setRequirements(allReqs);

      // Analyze gaps for all schools
      const allGaps = selectedSchools.map((school, index) => 
        GoalReengineeringService.analyzeGaps(
          profileForGaps,
          allReqs[index],
          stateData.hasRealData
        )
      );
      setGaps(allGaps);

      // Generate action plans for all schools
      const allPlans = selectedSchools.map((school, index) =>
        GoalReengineeringService.generateActionPlan(
          allGaps[index],
          allReqs[index],
          profileForGaps,
          stateData.hasRealData || stateData.hasProxyData
        )
      );
      setActionPlans(allPlans);

    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'GoalSettingPage',
        action: 'calculateGoalData'
      });
      setError('Failed to calculate goal requirements. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Save goals (one per school)
  const handleSaveGoal = async () => {
    if (selectedSchools.length === 0 || requirements.length === 0 || gaps.length === 0 || actionPlans.length === 0) {
      setError('Please complete all steps before saving.');
      return;
    }

    if (selectedSchools.length !== requirements.length || 
        selectedSchools.length !== gaps.length || 
        selectedSchools.length !== actionPlans.length) {
      setError('Data mismatch. Please try again.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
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
          ...profile,
          primaryGoalId: successfulGoals[0].id,
          goalSettingComplete: true
        };
        StorageHelper.save('profile', updatedProfile);
        
        // Navigate to explore page
        navigate('/explore');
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Set Your Academic Goals</h1>
          <p className="text-white/70">
            {currentStep === 'selection' && 'Choose your target school and major'}
            {currentStep === 'current-state' && 'Tell us about your current academic standing'}
            {currentStep === 'roadmap' && 'Your personalized roadmap to success'}
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center ${currentStep === 'selection' ? 'text-blue-400' : 'text-white/50'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'selection' ? 'bg-blue-500' : 'bg-white/20'}`}>
                1
              </div>
              <span className="ml-2">Goal</span>
            </div>
            <div className="w-16 h-1 bg-white/20"></div>
            <div className={`flex items-center ${currentStep === 'current-state' ? 'text-blue-400' : currentStep === 'roadmap' ? 'text-white' : 'text-white/50'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'current-state' ? 'bg-blue-500' : currentStep === 'roadmap' ? 'bg-white/40' : 'bg-white/20'}`}>
                2
              </div>
              <span className="ml-2">Current State</span>
            </div>
            <div className="w-16 h-1 bg-white/20"></div>
            <div className={`flex items-center ${currentStep === 'roadmap' ? 'text-blue-400' : 'text-white/50'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'roadmap' ? 'bg-blue-500' : 'bg-white/20'}`}>
                3
              </div>
              <span className="ml-2">Roadmap</span>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Step Content */}
        <div className="glass p-6 rounded-lg border border-blue-700/30">
          {currentStep === 'selection' && (
            <GoalSelectionStep
              onComplete={handleGoalSelectionComplete}
              onSkip={handleSkip}
              country={country}
            />
          )}

          {currentStep === 'current-state' && (
            <CurrentStateStep
              profile={profile}
              onComplete={handleCurrentStateComplete}
              onBack={() => setCurrentStep('selection')}
            />
          )}

          {currentStep === 'roadmap' && (
            <RequirementsRoadmap
              requirements={requirements}
              gaps={gaps}
              actionPlans={actionPlans}
              schools={selectedSchools}
              major={selectedMajor}
              loading={loading}
              onSave={handleSaveGoal}
              onBack={() => setCurrentStep('current-state')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
