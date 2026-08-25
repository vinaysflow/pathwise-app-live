import React, { useMemo, useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { StorageHelper } from '../utils/storage';
import { EnhancedMatchingService } from '../services/matching/EnhancedMatchingService';
import { SchoolCard } from '../components/schools/SchoolCard';
import Grade9Assessment from '../components/assessments/Grade9Assessment';
import Grade10Assessment from '../components/assessments/Grade10Assessment';
import Grade11Assessment from '../components/assessments/Grade11Assessment';
import AssessmentResults from '../components/assessments/AssessmentResults';
import { logError } from '../utils/monitoring';
import { useBatchSchoolEarnings } from '../hooks/useSchoolEarnings';
import { useProfile } from '../hooks/useProfile';
import { isUnderclassman as checkIsUnderclassman } from '../utils/gradeUtils';
import { useVidFeatureFlag } from '../hooks/useVidFeatureFlag';
import ErrorBoundary from '../components/error/ErrorBoundary';
import VidExploreCompanion from '../components/vid/companions/VidExploreCompanion';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { syncService } from '../services/sync/SyncService';
import { GoalService } from '../services/goals/GoalService';
import { ActionPlanService } from '../services/assessment/ActionPlanService';
import toast from 'react-hot-toast';

const ASSESSMENT_RESULTS_KEY = 'underclassmen_assessment_results';

export default function UnderclassmenExplorePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const profile = useMemo(() => StorageHelper.load('profile') || {}, []);
  const { profile: normalizedProfile } = useProfile();
  const [explorationFromDB, setExplorationFromDB] = useState(null);
  const explorationProfile = profile.explorationProfile || explorationFromDB || null;
  const [savedGoals, setSavedGoals] = useState([]);
  useEffect(() => {
    if (user?.id) {
      GoalService.getGoals(user.id)
        .then((goals) => setSavedGoals(goals || []))
        .catch(() => setSavedGoals([]));
    } else {
      setSavedGoals(StorageHelper.load('goals') || []);
    }
  }, [user]);

  const grade = profile.grade || '12th';
  const normalizedGrade = String(grade).toLowerCase();
  const isUnderclassman = checkIsUnderclassman(normalizedGrade);
  const country = profile.residency_country || profile.residencyCountry || 'US';
  const { vidEnabled } = useVidFeatureFlag();

  const hasExploration = !!explorationProfile;
  const hasGoals = savedGoals.length > 0 || (profile.goalSettingComplete && !hasExploration);

  const [matchedSchools, setMatchedSchools] = useState([]);
  const [loading, setLoading] = useState(hasExploration || hasGoals);
  const [showAssessment, setShowAssessment] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [addingSchool, setAddingSchool] = useState(null);

  useEffect(() => {
    let isActive = true;

    async function fetchMatches() {
      if (!hasExploration && !hasGoals) {
        if (isActive) {
          setLoading(false);
        }
        return;
      }

      try {
        let schools = [];

        if (hasExploration && explorationProfile) {
          schools = await getSchoolsFromExplorationProfile(explorationProfile, profile);
        } else if (hasGoals) {
          schools = savedGoals.flatMap((goal) => goal.schools || []);
        }

        if (isActive) {
          setMatchedSchools(schools);
        }
      } catch (error) {
        logError(error instanceof Error ? error : new Error(String(error)), {
          component: 'UnderclassmenExplorePage',
          action: 'fetchMatches'
        });
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    fetchMatches();
    return () => {
      isActive = false;
    };
  }, [hasExploration, hasGoals, explorationProfile, profile, savedGoals]);

  // Load previously saved assessment results (if user returns to this page)
  useEffect(() => {
    if (user?.id) {
      syncService
        .readMany('user_assessments', { column: 'user_id', value: user.id }, {
          cacheKey: `sync_assessments_${user.id}`,
          select: '*',
          orderBy: { column: 'assessed_at', ascending: false },
          limit: 1,
        })
        .then((rows) => {
          if (rows?.[0]?.raw_result) {
            setAssessmentResult(rows[0].raw_result);
          }
        })
        .catch(() => {});
      return;
    }
    // Fallback: localStorage for logged-out or legacy data
    try {
      const saved = StorageHelper.load(ASSESSMENT_RESULTS_KEY);
      if (saved && typeof saved === 'object' && saved.grade) {
        setAssessmentResult(saved);
      }
    } catch { /* silently ignore */ }
  }, [user?.id]);

  // Fallback: read exploration profile from Supabase when localStorage profile doesn't have it
  useEffect(() => {
    if (!user?.id || profile.explorationProfile) return;

    syncService
      .read('user_exploration', { column: 'user_id', value: user.id }, {
        cacheKey: `sync_exploration_${user.id}`,
        select: '*',
      })
      .then((data) => {
        if (data?.exploration_data && typeof data.exploration_data === 'object' &&
            data.exploration_data.academicInterests) {
          setExplorationFromDB(data.exploration_data);
        }
      })
      .catch(() => {});
  }, [user?.id, profile.explorationProfile]);

  // Write-through: sync profile.explorationProfile to Supabase when available
  useEffect(() => {
    if (!user?.id || !profile.explorationProfile) return;

    syncService.write('user_exploration', {
      user_id: user.id,
      exploration_stage: 'goal_set',
      interests: profile.explorationProfile.academicInterests ?? [],
      exploration_data: profile.explorationProfile,
    }, {
      onConflict: 'user_id',
      cacheKey: `sync_exploration_${user.id}`,
    }).catch(() => {});
  }, [user?.id, profile.explorationProfile]);

  if (!isUnderclassman) {
    return <Navigate to="/results" replace />;
  }

  const handleStartExploring = async () => {
    if (user?.id) {
      try {
        await syncService.write('user_exploration', {
          user_id: user.id,
          exploration_stage: 'in_progress',
          interests: [],
          exploration_data: { startedAt: new Date().toISOString() },
        }, {
          onConflict: 'user_id',
          cacheKey: `sync_exploration_${user.id}`,
        });
      } catch (err) {
        if (import.meta.env.DEV) console.error('[Explore] exploration init failed:', err);
      }
    }
    navigate('/goals/new');
  };

  const handleAssessmentComplete = async (result) => {
    if (!result || typeof result !== 'object') return;

    setAssessmentResult(result);
    setShowAssessment(false);
    setShowResults(true);

    // Persist raw result to localStorage so DashboardPage, VidChatWidget,
    // and ContextAssemblerService can read it back synchronously.
    try {
      localStorage.setItem('pathwise-underclassmen_assessment_results', JSON.stringify(result));
    } catch { /* quota exceeded or private browsing -- non-fatal */ }

    if (user?.id) {
      try {
        await syncService.write('user_assessments', {
          user_id: user.id,
          grade_at_assessment: profile?.grade ?? 'unknown',
          assessment_type: 'quick',
          academic_score: result.academicReadiness?.score ?? null,
          career_score: result.careerMajor?.score ?? null,
          activity_score: result.activities?.score ?? null,
          overall_score: result.overallScore ?? null,
          strengths: result.strengths ?? [],
          growth_areas: result.weaknesses ?? [],
          action_items: result.actionPlan ?? [],
          raw_result: result,
          behavioral_metadata: {},
        }, {
          cacheKey: `sync_assessments_${user.id}`,
        });
        syncService.invalidate(`sync_assessments_${user.id}`);
      } catch (err) {
        if (import.meta.env.DEV) console.error('[Explore] assessment save failed:', err);
      }

      try {
        const plan = ActionPlanService.generate({
          grade: profile?.grade ?? '9th',
          ...result,
        });

        await syncService.write('user_action_plans', {
          user_id: user.id,
          grade: String(profile?.grade ?? '9th'),
          plan_title: plan.plan_title,
          plan_summary: plan.plan_summary,
          priority_actions: plan.priority_actions,
          overall_score: plan.overall_score,
          last_generated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
          cacheKey: `sync_action_plan_${user.id}`,
        });
      } catch (err) {
        if (import.meta.env.DEV) console.error('[ActionPlan] generation/save failed:', err);
      }
    }
  };

  const handleAddToApplications = async (school, insights) => {
    if (!school || !user?.id) return;
    if (addingSchool) return;

    setAddingSchool(school.id ?? school.name);
    try {
      await ApplicationsService.create({
        user_id: user.id,
        school_id: school.id || school.name,
        school_name: school.name,
        status: 'not_started',
        progress_percentage: 0,
        category: school.category || 'match',
        admission_probability: school.admissionProbability || 50,
        match_score_at_add: school.matchScore || 0,
        classification_at_add: school.category || 'match',
      });

      syncService.invalidate(`sync_applications_${user.id}`);

      toast.success(`${school.name} added to applications!`, {
        duration: 2500,
        icon: '\u2713',
      });
    } catch (error) {
      const isDuplicate = error?.message?.includes('409') ||
        error?.message?.includes('duplicate') ||
        error?.message?.includes('unique');
      if (isDuplicate) {
        toast('Already in your applications', { icon: '\u2139\uFE0F', duration: 2000 });
      } else {
        if (import.meta.env.DEV) console.error('[Explore] addApplication failed:', error);
        toast.error('Failed to add school. Please try again.', { duration: 3000 });
      }
    } finally {
      setAddingSchool(null);
    }
  };

  const generateInsights = (school, major) => ({
    school_name: school?.name,
    major,
    admission_probability: school?.admissionProbability,
    source: 'exploration'
  });

  // Build exploration context for VidExploreCompanion from assessment data
  const explorationContextForVid = useMemo(() => {
    if (!assessmentResult) return undefined;
    return {
      assessmentCompleted: true,
      riasecScores: undefined,
      topInterests: [
        ...(Array.isArray(assessmentResult?.careerMajor?.interests) ? assessmentResult.careerMajor.interests : []),
        ...(Array.isArray(assessmentResult?.careerMajor?.careerPathways) ? assessmentResult.careerMajor.careerPathways : []),
      ].filter(Boolean).slice(0, 10),
      explorationProfile: {
        strengthAreas: Array.isArray(assessmentResult?.strengths) ? assessmentResult.strengths : [],
        growthAreas: Array.isArray(assessmentResult?.weaknesses) ? assessmentResult.weaknesses : [],
        suggestedActivities: [
          ...(Array.isArray(assessmentResult?.activities?.recommendations) ? assessmentResult.activities.recommendations : []),
          ...(Array.isArray(assessmentResult?.activities?.activityStrategy) ? assessmentResult.activities.activityStrategy : []),
        ].filter(Boolean).slice(0, 5),
      },
    };
  }, [assessmentResult]);

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-4 md:p-6">
      <div className="max-w-6xl mx-auto fade-in">
        <PageHeader
          hasExploration={hasExploration}
          hasGoals={hasGoals}
          grade={grade}
          country={country}
          explorationProfile={explorationProfile}
        />

        {/* Assessment results banner — appears when results exist and not viewing full results */}
        {!showResults && assessmentResult && (
          <div className="mb-4 p-4 glass rounded-xl border border-purple-500/30 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Assessment Complete ✓</div>
              <div className="text-sm text-white/60">
                Score: {assessmentResult.overallScore ?? '—'}/100
              </div>
            </div>
            <button
              onClick={() => setShowResults(true)}
              className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
            >
              View Results
            </button>
          </div>
        )}

        {loading ? (
          <LoadingState />
        ) : hasExploration && !hasGoals ? (
          <ExplorationBasedView
            explorationProfile={explorationProfile}
            matchedSchools={matchedSchools}
            profile={profile}
            normalizedProfile={normalizedProfile}
            grade={grade}
            country={country}
            onSetGoals={() => navigate('/goals/new')}
            onTakeAssessment={() => setShowAssessment(true)}
            onAddToApplications={handleAddToApplications}
            generateInsights={generateInsights}
          />
        ) : hasGoals ? (
          <GoalBasedView goals={savedGoals} profile={profile} grade={grade} country={country} onAddGoal={() => navigate('/goals/new')} />
        ) : (
          <WelcomeView
            grade={grade}
            country={country}
            onExplore={handleStartExploring}
            onTakeAssessment={() => setShowAssessment(true)}
          />
        )}

        {/* Full assessment results view */}
        {showResults && assessmentResult && (
          <div className="mt-6">
            <AssessmentResults
              result={assessmentResult}
              currentProfile={normalizedProfile || profile || undefined}
              onClose={() => setShowResults(false)}
              onViewActionPlan={() => navigate('/goals/new', {
                state: {
                  fromAssessment: true,
                  assessmentResult: assessmentResult,
                },
              })}
            />
          </div>
        )}

        {showAssessment && (
          <AssessmentModal
            profile={profile}
            grade={grade}
            country={country}
            onClose={() => setShowAssessment(false)}
            onComplete={handleAssessmentComplete}
          />
        )}

        {/* Vid AI Counselor — Explore Companion for grades 9-10 */}
        {vidEnabled && (
          <ErrorBoundary fallback={null}>
            <VidExploreCompanion
              explorationContext={explorationContextForVid}
              onAskVid={(prompt) => { if (import.meta.env.DEV) console.log('[Vid] Ask:', prompt); }}
            />
          </ErrorBoundary>
        )}
      </div>
    </div>
  );
}

async function getSchoolsFromExplorationProfile(explorationProfile, studentProfile) {
  const criteria = {
    majors: mapInterestsToMajors(explorationProfile.academicInterests || []),
    environment: explorationProfile.campusEnvironment,
    size: explorationProfile.campusSize,
    gpa: studentProfile.gpa,
    satScore: studentProfile.satScore,
    country: studentProfile.residency_country || studentProfile.residencyCountry
  };

  return EnhancedMatchingService.findSchoolsByCriteria(criteria, 20);
}

function mapInterestsToMajors(interests) {
  const interestToMajorMap = {
    science: ['Biology', 'Chemistry', 'Physics', 'Biochemistry'],
    technology: ['Computer Science', 'Information Technology', 'Data Science'],
    engineering: ['Mechanical Engineering', 'Electrical Engineering', 'Civil Engineering'],
    math: ['Mathematics', 'Applied Mathematics', 'Statistics'],
    business: ['Business Administration', 'Finance', 'Marketing', 'Entrepreneurship'],
    art: ['Fine Arts', 'Graphic Design', 'Art History'],
    music: ['Music', 'Music Performance', 'Music Education'],
    writing: ['English', 'Creative Writing', 'Journalism', 'Communications'],
    health: ['Pre-Med', 'Nursing', 'Public Health', 'Kinesiology'],
    law: ['Pre-Law', 'Political Science', 'Criminal Justice'],
    social: ['Psychology', 'Sociology', 'Anthropology', 'Economics'],
    environment: ['Environmental Science', 'Sustainability', 'Marine Biology']
  };

  return interests.flatMap((interest) => interestToMajorMap[interest] || []);
}

function PageHeader({ hasExploration, hasGoals, grade, country, explorationProfile }) {
  let title = 'College Exploration';
  let subtitle = '';

  if (hasGoals) {
    title = 'Your Goal Dashboard';
    subtitle = 'Track your progress toward your target schools';
  } else if (hasExploration) {
    const topInterests = explorationProfile?.academicInterests?.slice(0, 2).join(' and ');
    title = 'Schools That Match Your Interests';
    subtitle = `Based on your interest in ${topInterests || 'various fields'}`;
  } else {
    title = `Exploration for ${grade} Graders`;
    subtitle =
      country === 'India'
        ? 'Discover US colleges that match your interests and goals'
        : 'Discover colleges that match your interests and goals';
  }

  return (
    <div className="glass rounded-xl p-5 md:p-6 border border-white/10 mb-6">
      <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">{title}</h1>
      <p className="text-white/70">{subtitle}</p>
    </div>
  );
}

function ExplorationBasedView({
  explorationProfile,
  matchedSchools,
  profile,
  normalizedProfile,
  grade,
  country,
  onSetGoals,
  onTakeAssessment,
  onAddToApplications,
  generateInsights
}) {
  const studentData = {
    homeState: normalizedProfile.homeState || profile.homeState || profile.state,
    gpa: normalizedProfile.gpa || profile.gpa,
    satScore: normalizedProfile.satScore || profile.satScore,
    actScore: normalizedProfile.actScore || profile.actScore,
    major: normalizedProfile.major
  };

  const studentMajor = studentData.major;
  const displayedSchools = matchedSchools.slice(0, 9);

  const earningsRequests = useMemo(() => {
    if (!studentMajor) return [];
    return displayedSchools
      .map((school) => {
        const rawScorecardId =
          school.college_scorecard_id ||
          school.scorecard_id ||
          (typeof school.id === 'string' && school.id.startsWith('school-')
            ? school.id.replace('school-', '')
            : '');
        return {
          schoolId: String(school.id || school.name),
          scorecardId: rawScorecardId || '',
          majorName: studentMajor,
        };
      })
      .filter((request) => request.scorecardId);
  }, [displayedSchools, studentMajor]);

  const { earningsMap, isLoading: earningsLoading } = useBatchSchoolEarnings(earningsRequests);

  return (
    <div className="space-y-6">
      <div className="glass rounded-xl p-5 border border-white/10">
        <h2 className="text-lg font-semibold mb-4">Your Exploration Profile</h2>
        <div className="flex flex-wrap gap-2">
          {explorationProfile.academicInterests?.map((interest) => (
            <span key={interest} className="px-3 py-1 bg-purple-500/20 rounded-full text-sm">
              {interest}
            </span>
          ))}
          {explorationProfile.campusEnvironment && explorationProfile.campusEnvironment !== 'any' && (
            <span className="px-3 py-1 bg-blue-500/20 rounded-full text-sm">
              {explorationProfile.campusEnvironment} campus
            </span>
          )}
          {explorationProfile.campusSize && explorationProfile.campusSize !== 'any' && (
            <span className="px-3 py-1 bg-green-500/20 rounded-full text-sm">
              {explorationProfile.campusSize} school
            </span>
          )}
        </div>
      </div>

      <div className="glass rounded-xl p-5 border border-white/10">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Schools to Explore</h2>
          <span className="text-sm text-white/50">{matchedSchools.length} matches</span>
        </div>

        {matchedSchools.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedSchools.map((school) => {
              const schoolId = String(school.id || school.name);
              const cached = earningsMap.get(schoolId);
              return (
                <SchoolCard
                  key={schoolId}
                  school={school}
                  studentData={studentData}
                  onAddToApplications={onAddToApplications}
                  generateInsights={generateInsights}
                  studentMajor={studentMajor}
                  prefetchedEarnings={
                    cached
                      ? {
                          medianEarnings5yr: cached.earnings?.medianEarnings5yr,
                          medianEarnings4yr: cached.earnings?.medianEarnings4yr,
                          medianEarnings1yr: cached.earnings?.medianEarnings1yr,
                          isLoading: earningsLoading,
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
        ) : (
          <p className="text-white/60 text-center py-8">
            We&apos;re finding schools that match your interests...
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={onSetGoals}
          className="p-6 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 hover:border-purple-400 transition-all text-left"
        >
          <div className="text-2xl mb-2">🎯</div>
          <div className="font-semibold mb-1">Set Specific Goals</div>
          <div className="text-sm text-white/60">
            Ready to target specific schools? Set goals and get a personalized roadmap.
          </div>
        </button>

        <button
          onClick={onTakeAssessment}
          className="p-6 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 hover:border-blue-400 transition-all text-left"
        >
          <div className="text-2xl mb-2">📊</div>
          <div className="font-semibold mb-1">Refine Your Matches</div>
          <div className="text-sm text-white/60">
            Take a 2-minute assessment to get even more personalized recommendations.
          </div>
        </button>
      </div>

      {country === 'India' && (
        <div className="glass rounded-xl p-5 border border-orange-500/30 bg-orange-500/5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🇮🇳</span>
            <h3 className="font-semibold">For Indian Students</h3>
          </div>
          <p className="text-sm text-white/70 mb-3">
            When exploring US colleges, consider these factors:
          </p>
          <ul className="text-sm text-white/60 space-y-1">
            <li>• International student financial aid availability</li>
            <li>• Strong support services for international students</li>
            <li>• STEM OPT eligibility for post-graduation work</li>
            <li>• Safe campus locations</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function GoalBasedView({ goals, onAddGoal }) {
  return (
    <div className="space-y-6">
      {goals.map((goal, index) => {
        const priority = goal.priority || 'target';
        const priorityLabel =
          priority === 'dream' ? 'REACH' : priority === 'safety' ? 'SAFETY' : 'MATCH';
        const badgeClass =
          priority === 'dream'
            ? 'bg-purple-500/20 text-purple-300'
            : priority === 'safety'
            ? 'bg-green-500/20 text-green-300'
            : 'bg-blue-500/20 text-blue-300';

        const progress = goal.progress?.completionPercentage;
        const nextAction =
          goal.actionPlan?.items?.find((item) => !item.completed)?.task ||
          goal.actionPlan?.items?.[0]?.task;

        return (
          <div key={goal.id || index} className="glass rounded-xl p-5 border border-white/10">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-lg">
                  {goal.targetSchoolName || 'Your Goal'}
                </h3>
                <p className="text-white/60 text-sm">
                  {goal.targetMajor || 'Exploring majors'}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${badgeClass}`}>
                {priorityLabel}
              </span>
            </div>

            {typeof progress === 'number' && (
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {nextAction && (
              <div className="p-3 bg-purple-500/10 rounded-lg">
                <div className="text-sm font-medium">Next Step:</div>
                <div className="text-sm text-white/70">{nextAction}</div>
              </div>
            )}
          </div>
        );
      })}

      <button
        onClick={onAddGoal}
        className="w-full p-4 rounded-xl border border-dashed border-white/30 hover:border-white/50 transition-colors"
      >
        <span className="text-white/60">+ Add Another Goal</span>
      </button>
    </div>
  );
}

function WelcomeView({ grade, country, onExplore, onTakeAssessment }) {
  return (
    <div className="space-y-6">
      <div className="text-center py-8">
        <div className="text-5xl mb-4">🎓</div>
        <h2 className="text-2xl font-semibold mb-2">Let&apos;s Find Your Path</h2>
        <p className="text-white/70 max-w-md mx-auto">
          {grade === '9th'
            ? "It's never too early to start exploring! We'll help you discover colleges that match your interests."
            : grade === '10th'
            ? "Sophomore year is perfect for exploration. Let's find colleges that fit your growing interests."
            : "Junior year is strategy time. Let's build your college plan together."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
        <button
          onClick={onExplore}
          className="p-6 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 hover:border-purple-400 transition-all"
        >
          <div className="text-3xl mb-3">🔍</div>
          <div className="font-semibold mb-2">Start Exploring</div>
          <div className="text-sm text-white/60">
            Tell us your interests and we&apos;ll suggest colleges that fit
          </div>
        </button>

        <button
          onClick={onTakeAssessment}
          className="p-6 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 hover:border-blue-400 transition-all"
        >
          <div className="text-3xl mb-3">📊</div>
          <div className="font-semibold mb-2">Quick Assessment</div>
          <div className="text-sm text-white/60">
            2-minute assessment to discover your strengths and matches
          </div>
        </button>
      </div>

      {country === 'India' && (
        <div className="text-center mt-6">
          <p className="text-sm text-white/50">
            🇮🇳 Planning to study in the US? We&apos;ll guide you through SAT, TOEFL,
            and the application process.
          </p>
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4" />
      <p className="text-white/60">Finding schools that match your profile...</p>
    </div>
  );
}

function AssessmentModal({ profile, grade, country, onClose, onComplete }) {
  const normalizedGrade = String(grade).toLowerCase();
  const gradeNumber = normalizedGrade === '10th' ? 10 : normalizedGrade === '11th' ? 11 : 9;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-purple-900 to-blue-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">Quick Assessment</h2>
            <button onClick={onClose} className="text-white/60 hover:text-white">
              ✕
            </button>
          </div>

          {gradeNumber === 9 && (
            <Grade9Assessment
              studentProfile={profile}
              country={country}
              onComplete={onComplete}
              onCancel={onClose}
            />
          )}
          {gradeNumber === 10 && (
            <Grade10Assessment
              studentProfile={profile}
              country={country}
              onComplete={onComplete}
              onCancel={onClose}
            />
          )}
          {gradeNumber === 11 && (
            <Grade11Assessment
              studentProfile={profile}
              country={country}
              onComplete={onComplete}
              onCancel={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
}

