import React, { useMemo, useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { StorageHelper } from '../utils/storage';
import { MarketConfig } from '../config/market';
import { logError } from '../utils/monitoring';
import Grade9Assessment from '../components/assessments/Grade9Assessment';
import Grade10Assessment from '../components/assessments/Grade10Assessment';
import Grade11Assessment from '../components/assessments/Grade11Assessment';
import AssessmentResults from '../components/assessments/AssessmentResults';

const STORAGE_KEY = 'underclassmen_assessment_v1';
const ASSESSMENT_RESULTS_KEY = 'underclassmen_assessment_results';

const UnderclassmenExplorePage = () => {
  const navigate = useNavigate();
  const profile = useMemo(() => StorageHelper.load('profile') || {}, []);

  const grade = String(profile.grade || '').toLowerCase();
  const isUnderclassman = grade === '9th' || grade === '10th' || grade === '11th';
  const country = (profile.residency_country || profile.residencyCountry || 'US');

  // Check for existing assessment results
  const existingResults = useMemo(() => StorageHelper.load(ASSESSMENT_RESULTS_KEY) || null, []);
  
  const [showAssessment, setShowAssessment] = useState(!existingResults);
  const [assessmentResult, setAssessmentResult] = useState(existingResults);
  const [showResults, setShowResults] = useState(!!existingResults);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // Validate profile data
      if (!profile || typeof profile !== 'object') {
        logError(new Error('Invalid profile data'), {
          component: 'UnderclassmenExplorePage',
          action: 'useEffect',
          metadata: { profileType: typeof profile }
        });
        setError('Invalid profile data. Please complete your profile setup.');
        return;
      }

      // Validate grade
      if (!isUnderclassman) {
        // This is expected for non-underclassmen, no error needed
        return;
      }
    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'UnderclassmenExplorePage',
        action: 'useEffect'
      });
      setError('An error occurred while loading the assessment page.');
    }
  }, [profile, isUnderclassman]);

  if (!isUnderclassman) return <Navigate to="/results" replace />;

  const handleAssessmentComplete = (result) => {
    try {
      if (!result || typeof result !== 'object') {
        throw new Error('Invalid assessment result');
      }
      // Save results to localStorage
      StorageHelper.save(ASSESSMENT_RESULTS_KEY, result);
      setAssessmentResult(result);
      setShowAssessment(false);
      setShowResults(true);
      setError(null);
    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'UnderclassmenExplorePage',
        action: 'handleAssessmentComplete'
      });
      setError('Failed to save assessment results. Please try again.');
    }
  };

  const handleStartNewAssessment = () => {
    setShowAssessment(true);
    setShowResults(false);
    setAssessmentResult(null);
    StorageHelper.remove(ASSESSMENT_RESULTS_KEY);
  };

  const handleViewActionPlan = () => {
    // Navigate to a dedicated action plan page or show detailed view
    // For now, we'll just show a more detailed results view
    console.log('View full action plan');
  };

  // Determine which grade assessment to show
  const getGradeNumber = () => {
    if (grade === '9th') return 9;
    if (grade === '10th') return 10;
    if (grade === '11th') return 11;
    return 9; // Default
  };

  if (error) {
    return (
      <div className="fade-in">
        <div className="glass rounded-xl p-5 md:p-6 border border-red-500/30 mb-6">
          <div className="text-red-400 font-medium mb-2">Error</div>
          <div className="text-white/70 text-sm">{error}</div>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="glass rounded-xl p-5 md:p-6 border border-white/10 mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
              Exploration (Grades 9–11)
            </h1>
            <p className="text-sm md:text-base text-white/70">
              Comprehensive assessment to guide your college preparation journey.
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
          >
            Back
          </button>
        </div>
      </div>

      {/* Show Assessment or Results */}
      {showAssessment && !showResults && (
        <>
          {getGradeNumber() === 9 && (
            <Grade9Assessment
              studentProfile={profile}
              country={country}
              onComplete={handleAssessmentComplete}
              onCancel={() => navigate('/dashboard')}
            />
          )}
          {getGradeNumber() === 10 && (
            <Grade10Assessment
              studentProfile={profile}
              country={country}
              onComplete={handleAssessmentComplete}
              onCancel={() => navigate('/dashboard')}
            />
          )}
          {getGradeNumber() === 11 && (
            <Grade11Assessment
              studentProfile={profile}
              country={country}
              onComplete={handleAssessmentComplete}
              onCancel={() => navigate('/dashboard')}
            />
          )}
        </>
      )}

      {showResults && assessmentResult && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={handleStartNewAssessment}
              className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
            >
              Retake Assessment
            </button>
          </div>
          <AssessmentResults
            result={assessmentResult}
            onClose={() => navigate('/dashboard')}
            onViewActionPlan={handleViewActionPlan}
          />
        </div>
      )}

      {/* If no assessment started and no results, show welcome message */}
      {!showAssessment && !showResults && (
        <div className="glass rounded-xl p-8 border border-white/10 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Ready to Start Your Assessment?
          </h2>
          <p className="text-white/70 mb-6">
            Take our comprehensive assessment to get personalized recommendations for your college journey.
          </p>
          <button
            onClick={handleStartNewAssessment}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
          >
            Start Assessment
          </button>
        </div>
      )}
    </div>
  );
};

export default UnderclassmenExplorePage;

