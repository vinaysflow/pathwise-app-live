import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { EssayService } from '../services/essays/EssayService';
import { SchoolService } from '../services/schools/SchoolService';
import { useProfile } from '../hooks/useProfile';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';
import PortfolioBalanceCard from '../components/portfolio/PortfolioBalanceCard';
import { calculatePortfolioBalance } from '../services/classification/classifyPortfolio';
import { SkeletonGrid } from '../components/loading/SkeletonCard';
import { MarketConfig } from '../config/market';
import { TimelineManager } from '../services/timeline/core/TimelineManager';
import { IndiaTestTimelineService } from '../services/india/IndiaTestTimelineService';
import { IndiaAlertsService } from '../services/india/IndiaAlertsService';
import { GoalService } from '../services/goals/GoalService';
import GoalProgressCard from '../components/goals/GoalProgressCard';
import { useVidFeatureFlag } from '../hooks/useVidFeatureFlag';
import ErrorBoundary from '../components/error/ErrorBoundary';
import { GuidanceCard } from '../components/dashboard/GuidanceCard';
import VidExploreCompanion from '../components/vid/companions/VidExploreCompanion';
import VidStrategicAdvisor from '../components/vid/companions/VidStrategicAdvisor';
import VidExecutionCoach from '../components/vid/companions/VidExecutionCoach';
import { Analytics } from '../services/analytics';

/**
 * Dashboard Page - Real Supabase Data
 *
 * Main dashboard showing overview of user's college planning progress
 * Wired to real data from Supabase (no mock data)
 */

const DashboardPage = () => {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();
  const { profile: normalizedProfile } = useProfile();
  const { checkSchoolLimit } = useFeatureGate();
  const rawProfile = normalizedProfile?._raw;
  const { vidEnabled } = useVidFeatureFlag();

  // Grade-aware dashboard
  const grade = String(normalizedProfile?.grade || '12').toLowerCase();
  const isUnderclassman = ['9', '9th', '10', '10th', '11', '11th'].includes(grade);

  // State for real data
  const [applications, setApplications] = useState([]);
  const [essays, setEssays] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [indiaTestEvents, setIndiaTestEvents] = useState([]);
  const [indiaAlerts, setIndiaAlerts] = useState([]);
  const [goals, setGoals] = useState([]);
  const [goalsLoading, setGoalsLoading] = useState(true);
  const [assessmentResult, setAssessmentResult] = useState(null);

  /**
   * Handle adding a school from portfolio recommendations
   */
  const handleAddSchool = async (school) => {
    try {
      // Enforce subscription school limit
      const gate = checkSchoolLimit(applications.length);
      if (!gate.allowed) {
        setShowUpgrade(true);
        return;
      }

      // Create application object with full classification data
      const newApplication = {
        user_id: user.id,
        school_id: school.id || school.name,
        school_name: school.name || 'Unknown School',
        status: 'not_started',
        progress_percentage: 0,
        category: school.classification?.category || 'match',
        admission_probability: school.classification?.chance || 50,
        classification_at_add: school.classification?.category || 'match',
        match_score_at_add: school.classification?.chance || 0,
        algorithm_version: 'v1.0-enhanced',
        deadline: null,
      };

      const created = await ApplicationsService.create(newApplication);
      setApplications(prev => [...prev, created]);
    } catch (err) {
      console.error('Failed to add school:', err);
      setError(`Failed to add ${school.name}. Please try again.`);
    }
  };

  // Load real data on mount
  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      setError(null);

      try {
        if (!user?.id) {
          setApplications([]);
          setEssays([]);
          setSchools([]);
          setLoading(false);
          return;
        }

        const [appsData, essaysData, schoolsData] = await Promise.all([
          ApplicationsService.getAll(user.id),
          EssayService.getAll(user.id),
          SchoolService.getAll()
        ]);

        setApplications(appsData || []);
        setEssays(essaysData || []);
        setSchools(schoolsData || []);
      } catch (err) {
        console.error('Dashboard load error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [user]);

  // Dashboard page view tracking
  const hasTrackedDashRef = useRef(false);
  useEffect(() => {
    if (!loading && !hasTrackedDashRef.current) {
      hasTrackedDashRef.current = true;
      Analytics.track('Dashboard Viewed', {
        grade: normalizedProfile?.grade,
        profile_complete: rawProfile?.profile_complete,
        days_since_signup: rawProfile?.created_at
          ? Math.floor((Date.now() - new Date(rawProfile.created_at).getTime()) / 86400000)
          : null,
        school_count: applications?.length || 0,
        is_returning: true,
      });
    }
  }, [loading]);

  // India test timeline (SAT/TOEFL) - additive, localStorage-backed
  useEffect(() => {
    try {
      if (!MarketConfig.isIndia) return;
      if ((normalizedProfile.residencyCountry || 'US') !== 'India') return;

      IndiaTestTimelineService.syncFromProfile(rawProfile || {});
    } catch (e) {
      console.error('Error syncing India test timeline:', e);
    }
  }, [user, normalizedProfile.residencyCountry, normalizedProfile._raw]);

  // Load goals
  useEffect(() => {
    const loadGoals = async () => {
      if (!user?.id) {
        setGoalsLoading(false);
        return;
      }

      try {
        const userGoals = await GoalService.getGoals(user.id);
        setGoals(userGoals);
      } catch (err) {
        console.error('Failed to load goals:', err);
      } finally {
        setGoalsLoading(false);
      }
    };

    loadGoals();
  }, [user]);

  // Load assessment results for underclassmen dashboard
  useEffect(() => {
    if (!isUnderclassman) return;
    try {
      // Try both prefixed and unprefixed keys (StorageHelper adds 'pathwise-' prefix)
      const raw =
        localStorage.getItem('pathwise-underclassmen_assessment_results') ||
        localStorage.getItem('underclassmen_assessment_results');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.grade) {
          setAssessmentResult(parsed);
        }
      }
    } catch {
      // silently ignore — localStorage may be empty or malformed
    }
  }, [isUnderclassman]);

  // India test events
  useEffect(() => {
    try {
      const manager = new TimelineManager();
      const upcoming = manager
        .getUpcomingMilestones(120)
        .filter(e => e.milestone.type === 'test')
        .slice(0, 6);

      setIndiaTestEvents(upcoming);

      IndiaAlertsService.buildAlerts({
        userId: user?.id,
        applications,
      }).then(setIndiaAlerts);
    } catch (e) {
      // Non-fatal: keep dashboard functional
      console.warn('Failed to build India test timeline', e);
      setIndiaTestEvents([]);
      setIndiaAlerts([]);
    }
  }, [user, applications]);

  // Calculate real stats from loaded data
  const totalApplications = applications.length;
  const inProgress = applications.filter(a => a.status === 'in_progress').length;
  const submitted = applications.filter(a => a.status === 'submitted').length;
  const notStarted = applications.filter(a => a.status === 'not_started').length;

  const totalEssays = essays.length;
  const draftEssays = essays.filter(e => e.status === 'drafting').length;
  const completeEssays = essays.filter(e => e.status === 'complete').length;

  // Deadline Stats (next 7 days)
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingDeadlines = applications.filter(a => {
    if (!a.deadline) return false;
    const deadline = new Date(a.deadline);
    return deadline >= now && deadline <= sevenDaysFromNow;
  });

  // Enrich applications with school data and classification (reused for balance + recommendations)
  const enrichedApplications = useMemo(() => {
    if (applications.length === 0 || schools.length === 0) return [];

    return applications.map(app => {
      const school = schools.find(s => s.id === app.school_id);

      // Convert user's manual category to classification object format
      // Fall back to classification_at_add (DB column) when category (not a DB column) is missing
      const categorySource = app.category || app.classification_at_add;
      const manualClassification = categorySource ? {
        label: categorySource.charAt(0).toUpperCase() + categorySource.slice(1), // "reach" -> "Reach"
        category: categorySource === 'target' ? 'match' : categorySource, // Normalize "target" to "match"
        chance: app.admission_probability || 50
      } : null;

      return {
        ...app,
        schoolData: school,
        name: school?.name || app.school_name || 'Unknown School',
        classification: manualClassification // Add manual classification
      };
    });
  }, [applications, schools]);

  // Portfolio Balance - Calculate using real algorithm
  const portfolioBalance = useMemo(() => {
    if (enrichedApplications.length === 0) return null;

    // Get user profile for classification
    const student = {
      gpa: normalizedProfile.gpa || normalizedProfile.gpaRangeData?.max || 3.5,
      satScore: normalizedProfile.testScoreRangeData?.max || normalizedProfile.satScore,
      actScore: normalizedProfile.actScore,
      homeState: normalizedProfile.homeState
    };

    // Pass false for reclassify to respect user's manual categories
    return calculatePortfolioBalance(enrichedApplications, student, false);
  }, [enrichedApplications, normalizedProfile]);

  // Legacy counts for backward compatibility with other parts of the page
  // Support both category (localStorage) and classification_at_add (DB column)
  const reachApps = portfolioBalance?.reach || applications.filter(a => (a.category || a.classification_at_add) === 'reach').length;
  const matchApps = portfolioBalance?.match || applications.filter(a => { const c = a.category || a.classification_at_add; return c === 'match' || c === 'target'; }).length;
  const safetyApps = portfolioBalance?.safety || applications.filter(a => (a.category || a.classification_at_add) === 'safety').length;

  // Build stats array with real data
  const stats = [
    {
      label: 'Applications',
      value: totalApplications,
      icon: '📝',
      color: 'bg-green-500',
      detail: `${submitted} submitted, ${inProgress} in progress`,
      link: '/applications'
    },
    {
      label: 'Essays',
      value: totalEssays,
      icon: '✍️',
      color: 'bg-purple-500',
      detail: `${completeEssays} complete, ${draftEssays} drafts`,
      link: '/essays'
    },
    {
      label: 'Deadlines',
      value: upcomingDeadlines.length,
      icon: '⏰',
      color: 'bg-red-500',
      detail: 'Next 7 days',
      link: '/applications'
    },
    {
      label: 'Schools',
      value: schools.length,
      icon: '🏫',
      color: 'bg-blue-500',
      detail: `${reachApps} reach, ${matchApps} match, ${safetyApps} safety`,
      link: '/schools'
    },
  ];

  // Build exploration context for VidExploreCompanion from assessment data
  const explorationContext = useMemo(() => {
    if (!assessmentResult) return undefined;
    return {
      assessmentCompleted: true,
      riasecScores: undefined,
      topInterests: [
        ...(Array.isArray(assessmentResult.careerMajor?.interests) ? assessmentResult.careerMajor.interests : []),
        ...(Array.isArray(assessmentResult.careerMajor?.careerPathways) ? assessmentResult.careerMajor.careerPathways : []),
      ].filter(Boolean).slice(0, 10),
      explorationProfile: {
        strengthAreas: Array.isArray(assessmentResult.strengths) ? assessmentResult.strengths : [],
        growthAreas: Array.isArray(assessmentResult.weaknesses) ? assessmentResult.weaknesses : [],
        suggestedActivities: [
          ...(Array.isArray(assessmentResult.activities?.recommendations) ? assessmentResult.activities.recommendations : []),
          ...(Array.isArray(assessmentResult.activities?.activityStrategy) ? assessmentResult.activities.activityStrategy : []),
        ].filter(Boolean).slice(0, 5),
      },
    };
  }, [assessmentResult]);

  // Build applicationState for VidExecutionCoach from existing dashboard data
  const applicationState = useMemo(() => {
    if (applications.length === 0) return undefined;
    return {
      totalApplications: applications.length,
      submittedCount: applications.filter(a => a.status === 'submitted').length,
      upcomingDeadlines: applications
        .filter(a => a.deadline)
        .map(a => ({ school: a.school_name || 'Unknown', date: a.deadline, type: 'application' }))
        .slice(0, 5),
      essaysInProgress: (essays || [])
        .filter(e => e.status === 'draft' || e.status === 'in_progress')
        .map(e => ({ school: e.school_name || 'Unknown', prompt: e.prompt || '', wordCount: e.word_count || 0 }))
        .slice(0, 5),
    };
  }, [applications, essays]);

  // Build goalProgress for VidStrategicAdvisor
  const goalProgress = useMemo(() => {
    if (goals.length === 0) return undefined;
    const stalled = goals.filter(g => {
      const lastUpdate = g.updated_at || g.created_at;
      if (!lastUpdate) return false;
      const daysSince = Math.floor((Date.now() - new Date(lastUpdate).getTime()) / (1000 * 60 * 60 * 24));
      return daysSince > 7;
    });
    return {
      totalGoals: goals.length,
      completedGoals: goals.filter(g => g.status === 'completed').length,
      stalledGoals: stalled.map(g => g.title || g.target_school || 'Unnamed goal'),
    };
  }, [goals]);

  // Loading state
  if (loading) {
    return (
      <div className="fade-in space-y-6">
        {/* Header skeleton */}
        <div className="glass rounded-xl p-6">
          <div className="h-8 bg-white/20 rounded w-1/3 mb-2 animate-pulse"></div>
          <div className="h-4 bg-white/10 rounded w-2/3 animate-pulse"></div>
        </div>

        {/* Stats grid skeleton */}
        <SkeletonGrid count={4} />

        {/* Additional content skeleton */}
        <div className="glass rounded-xl p-6">
          <div className="h-6 bg-white/20 rounded w-1/4 mb-4 animate-pulse"></div>
          <div className="space-y-3">
            <div className="h-16 bg-white/10 rounded animate-pulse"></div>
            <div className="h-16 bg-white/10 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Calculate summary stats for banner (from alpha)
  const avgAdmissionProbability = applications.length > 0
    ? Math.round(
        applications.reduce((sum, app) => sum + (app.admission_probability || 0), 0) / applications.length
      )
    : 0;

  const totalFinancialAid = applications.reduce((sum, app) => {
    return sum + (app.aid_amount_offered || 0);
  }, 0);

  const formatCurrency = (amount) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
    return `$${amount}`;
  };

  return (
    <div className="fade-in space-y-4 md:space-y-6">
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="schools"
        currentCount={applications.length}
        limit={5}
      />

      {/* Summary Banner (from alpha) */}
      {!isUnderclassman && totalApplications > 0 && (
        <div className="glass rounded-xl p-4 md:p-5 border-2 border-purple-500/30">
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6 text-center">
            <div className="flex items-center gap-2">
              <span className="text-2xl md:text-3xl">🎯</span>
              <div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {totalApplications}/{schools.length} School{totalApplications !== 1 ? 's' : ''}
                </div>
                <div className="text-xs md:text-sm text-white/60">Applications</div>
              </div>
            </div>

            {avgAdmissionProbability > 0 && (
              <>
                <div className="hidden md:block text-white/30">•</div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl md:text-3xl">📊</span>
                  <div>
                    <div className="text-xl md:text-2xl font-bold text-green-400">
                      {avgAdmissionProbability}% Avg
                    </div>
                    <div className="text-xs md:text-sm text-white/60">Admission Chance</div>
                  </div>
                </div>
              </>
            )}

            {totalFinancialAid > 0 && (
              <>
                <div className="hidden md:block text-white/30">•</div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl md:text-3xl">💰</span>
                  <div>
                    <div className="text-xl md:text-2xl font-bold text-purple-400">
                      {formatCurrency(totalFinancialAid)}
                    </div>
                    <div className="text-xs md:text-sm text-white/60">Est. Financial Aid</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Page Title */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-sm md:text-base text-white/70">
            Your college planning overview as {userRole}
          </p>
        </div>

        {MarketConfig.isIndia && (
          <button
            onClick={() => navigate('/parent')}
            className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
          >
            Parent View
          </button>
        )}
      </div>

      {/* Stats Grid with Real Data */}
      {!isUnderclassman && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {stats.map((stat, idx) => (
          <Link
            key={idx}
            to={stat.link}
            className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform cursor-pointer active:scale-95"
          >
            <div className="flex items-center justify-between mb-3 md:mb-4">
              <div className={`${stat.color} w-10 h-10 md:w-12 md:h-12 rounded-lg flex items-center justify-center text-xl md:text-2xl`}>
                {stat.icon}
              </div>
              <span className="text-2xl md:text-3xl font-bold text-white">{stat.value}</span>
            </div>
            <p className="text-white/90 text-sm md:text-base font-medium mb-1">{stat.label}</p>
            <p className="text-white/50 text-xs md:text-sm">{stat.detail}</p>

            {/* Empty state CTAs */}
            {stat.value === 0 && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-purple-400 text-xs md:text-sm hover:underline">
                  Get started →
                </p>
              </div>
            )}
          </Link>
        ))}
      </div>
      )}

      {/* Portfolio Balance Widget - New Lego Brick Component */}
      {!isUnderclassman && (
      <PortfolioBalanceCard
        portfolioBalance={portfolioBalance}
        student={
          portfolioBalance
            ? {
                gpa: normalizedProfile.gpa || normalizedProfile.gpaRangeData?.max || 3.5,
                satScore: normalizedProfile.testScoreRangeData?.max || normalizedProfile.satScore,
                actScore: normalizedProfile.actScore,
              }
            : null
        }
        applications={enrichedApplications}
        allSchools={schools}
        onAddSchool={handleAddSchool}
      />
      )}

      {/* My Goals Section */}
      {!goalsLoading && (
        <div className="glass rounded-xl p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
              <span>🎯</span>
              <span>My Goals</span>
            </h2>
            <Link
              to="/goals"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View All →
            </Link>
          </div>

          {goals.length === 0 ? (
            <div className="bg-white/5 rounded-lg p-6 text-center">
              <div className="text-4xl mb-3">🎯</div>
              <p className="text-white/70 text-sm mb-4">
                Set your first goal to track your progress toward your target schools
              </p>
              <button
                onClick={() => navigate('/goals/new')}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
              >
                Set Your First Goal
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {goals
                .filter(g => g.isPrimary)
                .slice(0, 1)
                .map(goal => (
                  <GoalProgressCard
                    key={goal.id}
                    goal={goal}
                    currentProfile={normalizedProfile}
                    onUpdateProgress={() => navigate('/goals')}
                    onViewDetails={() => navigate('/goals')}
                    isPrimary={true}
                  />
                ))}
              {goals.filter(g => g.isPrimary).length === 0 && goals.length > 0 && (
                <GoalProgressCard
                  key={goals[0].id}
                  goal={goals[0]}
                  currentProfile={normalizedProfile}
                  onUpdateProgress={() => navigate('/goals')}
                  onViewDetails={() => navigate('/goals')}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Underclassman Dashboard Content */}
      {isUnderclassman && (
        <div className="space-y-4 md:space-y-6">
          {/* Assessment Status Card */}
          <div className="glass rounded-xl p-5 md:p-6 border border-white/10">
            {assessmentResult ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <span>📊</span>
                    <span>Your Assessment</span>
                  </h3>
                  <span className={`text-2xl font-bold ${
                    (assessmentResult.overallScore ?? 0) >= 80 ? 'text-green-400' :
                    (assessmentResult.overallScore ?? 0) >= 60 ? 'text-yellow-400' :
                    'text-orange-400'
                  }`}>
                    {assessmentResult.overallScore ?? '—'}/100
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                  {[
                    { key: 'academicReadiness', label: 'Academic', icon: '📚' },
                    { key: 'testPrep', label: 'Test Prep', icon: '🧪' },
                    { key: 'activities', label: 'Activities', icon: '🏆' },
                    { key: 'careerMajor', label: 'Career', icon: '💼' },
                    { key: 'collegeReadiness', label: 'Readiness', icon: '🎓' },
                  ].map(({ key, label, icon }) => (
                    <div key={key} className="bg-white/5 rounded-lg p-3 text-center">
                      <div className="text-lg mb-1">{icon}</div>
                      <div className="text-xs text-white/50 mb-1">{label}</div>
                      <div className="text-lg font-semibold text-white">
                        {assessmentResult[key]?.score ?? '—'}
                      </div>
                    </div>
                  ))}
                </div>
                {assessmentResult.strengths?.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs text-white/50 mb-1">Strengths</div>
                    <div className="flex flex-wrap gap-1.5">
                      {assessmentResult.strengths.slice(0, 3).map((s, i) => (
                        <span key={i} className="px-2 py-0.5 text-xs rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  onClick={() => navigate('/explore')}
                  className="w-full py-2.5 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors text-sm font-medium"
                >
                  View Full Results →
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="text-4xl mb-3">📊</div>
                <h3 className="text-lg font-semibold text-white mb-1">Take Your Assessment</h3>
                <p className="text-white/60 text-sm mb-4">
                  Discover your college readiness score and get a personalized action plan
                </p>
                <button
                  onClick={() => navigate('/explore')}
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
                >
                  Start Assessment
                </button>
              </div>
            )}
          </div>

          {user?.id && <GuidanceCard userId={user.id} />}

          {/* Quick Actions for Underclassmen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <button
              onClick={() => navigate('/explore')}
              className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
            >
              <div className="text-2xl md:text-3xl mb-2 md:mb-3">🧭</div>
              <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Explore Colleges</h3>
              <p className="text-white/60 text-xs md:text-sm">Discover schools that match your interests</p>
            </button>

            <button
              onClick={() => navigate('/goals/new')}
              className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
            >
              <div className="text-2xl md:text-3xl mb-2 md:mb-3">🎯</div>
              <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Set Goals</h3>
              <p className="text-white/60 text-xs md:text-sm">Target specific schools with a personalized roadmap</p>
            </button>

            <button
              onClick={() => navigate('/schools')}
              className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
            >
              <div className="text-2xl md:text-3xl mb-2 md:mb-3">🏫</div>
              <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Browse Schools</h3>
              <p className="text-white/60 text-xs md:text-sm">Search and compare colleges</p>
            </button>
          </div>
        </div>
      )}

      {/* India: SAT/TOEFL timeline (additive) */}
      {MarketConfig.isIndia && (
        <div className="glass rounded-xl p-5 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>🧪</span>
            <span>SAT + TOEFL Timeline</span>
          </h2>

          {indiaTestEvents.length === 0 ? (
            <div className="bg-white/5 rounded-lg p-4 text-white/70 text-sm">
              Add your <span className="text-white">SAT test date</span> and/or <span className="text-white">TOEFL test date</span> in your profile to see a registration → test → score timeline here.
              <div className="mt-3">
                <button
                  onClick={() => navigate('/profile-enhance')}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Update Profile
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {indiaTestEvents.map(event => (
                <div
                  key={event.id}
                  className="bg-white/5 rounded-lg p-3 md:p-4 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-white font-medium text-sm md:text-base truncate">
                        {event.milestone.title}
                      </div>
                      <div className="text-white/60 text-xs md:text-sm mt-1">
                        {event.milestone.date.toLocaleDateString()} • {event.urgencyMessage}
                      </div>
                    </div>
                    <span
                      className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                        event.urgencyLevel === 'critical'
                          ? 'bg-red-500/20 text-red-200'
                          : event.urgencyLevel === 'high'
                          ? 'bg-yellow-500/20 text-yellow-200'
                          : event.urgencyLevel === 'medium'
                          ? 'bg-blue-500/20 text-blue-200'
                          : 'bg-white/10 text-white/70'
                      }`}
                    >
                      {event.urgencyLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* India: Alerts (deadlines + tests) */}
      {MarketConfig.isIndia && indiaAlerts.length > 0 && (
        <div className="glass rounded-xl p-5 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>🔔</span>
            <span>Alerts</span>
          </h2>
          <div className="space-y-3">
            {indiaAlerts.slice(0, 8).map(a => (
              <div key={a.key} className="bg-white/5 rounded-lg p-3 md:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-white font-medium text-sm md:text-base truncate">
                      {a.title}
                    </div>
                    <div className="text-white/60 text-xs md:text-sm mt-1">
                      {a.message}
                    </div>
                  </div>
                  <span
                    className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      a.priority === 'urgent'
                        ? 'bg-red-500/20 text-red-200'
                        : a.priority === 'high'
                        ? 'bg-yellow-500/20 text-yellow-200'
                        : 'bg-white/10 text-white/70'
                    }`}
                  >
                    {a.priority}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Deadlines */}
      {!isUnderclassman && upcomingDeadlines.length > 0 && (
        <div className="glass rounded-xl p-5 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📋</span>
            <span className="hidden sm:inline">Upcoming Deadlines (Next 7 Days)</span>
            <span className="sm:hidden">Deadlines (7 Days)</span>
          </h2>
          <div className="space-y-3">
            {upcomingDeadlines.slice(0, 5).map((app, idx) => (
              <div
                key={app.id || idx}
                className="bg-white/5 rounded-lg p-3 md:p-4 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm md:text-base truncate">{app.school_name}</p>
                    <p className="text-white/60 text-xs md:text-sm mt-1">
                      Due: {new Date(app.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      app.status === 'submitted'
                        ? 'bg-green-500/20 text-green-200'
                        : app.status === 'in_progress'
                        ? 'bg-yellow-500/20 text-yellow-200'
                        : 'bg-red-500/20 text-red-200'
                    }`}
                  >
                    {app.status?.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state when no applications */}
      {!isUnderclassman && totalApplications === 0 && (
        <div className="glass rounded-xl p-8 md:p-12 text-center">
          <div className="text-5xl md:text-6xl mb-4">🎯</div>
          <h3 className="text-xl md:text-2xl font-bold text-white mb-2">Ready to Get Started?</h3>
          <p className="text-sm md:text-base text-white/70 mb-6">
            Find your perfect college matches and start building your application list
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
            <button
              onClick={() => navigate('/results')}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium active:scale-95"
            >
              Find My Matches
            </button>
            <button
              onClick={() => navigate('/schools')}
              className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium active:scale-95"
            >
              Browse Schools
            </button>
          </div>
        </div>
      )}

      {/* Application Progress Overview */}
      {!isUnderclassman && applications.length > 0 && (
        <div className="glass rounded-xl p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
              <span>📊</span>
              <span>Application Progress</span>
            </h2>
            <Link
              to="/applications"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View Details →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Overall Progress */}
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/70 text-sm">Overall Progress</span>
                <span className="text-white font-bold text-lg">
                  {applications.length > 0
                    ? Math.round(applications.reduce((sum, app) => sum + (app.progress_percentage || 0), 0) / applications.length)
                    : 0}%
                </span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-500"
                  style={{
                    width: `${applications.length > 0
                      ? Math.round(applications.reduce((sum, app) => sum + (app.progress_percentage || 0), 0) / applications.length)
                      : 0}%`
                  }}
                ></div>
              </div>
            </div>

            {/* Status Breakdown */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-medium mb-3">Status Breakdown</h4>
              <div className="space-y-2">
                {[
                  { status: 'submitted', label: 'Submitted', color: 'text-green-400' },
                  { status: 'in_progress', label: 'In Progress', color: 'text-blue-400' },
                  { status: 'ready_to_submit', label: 'Ready', color: 'text-purple-400' },
                  { status: 'not_started', label: 'Not Started', color: 'text-gray-400' }
                ].map(({ status, label, color }) => {
                  const count = applications.filter(app =>
                    (app.status || 'not_started') === status ||
                    (app.status === 'ready_to_submit' && status === 'ready_to_submit')
                  ).length;

                  return count > 0 ? (
                    <div key={status} className="flex items-center justify-between text-sm">
                      <span className={color}>{label}</span>
                      <span className="text-white/60">{count}</span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>

            {/* Upcoming Deadlines */}
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="text-white font-medium mb-3">Upcoming Deadlines</h4>
              <div className="space-y-2">
                {applications
                  .filter(app => app.deadline)
                  .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
                  .slice(0, 3)
                  .map(app => {
                    const deadline = new Date(app.deadline);
                    const today = new Date();
                    const daysUntil = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                    let urgencyColor = 'text-gray-400';
                    if (daysUntil <= 7) urgencyColor = 'text-red-400';
                    else if (daysUntil <= 30) urgencyColor = 'text-yellow-400';
                    else if (daysUntil <= 60) urgencyColor = 'text-blue-400';

                    return (
                      <div key={app.id} className="text-sm">
                        <div className="text-white/90 truncate">{app.school_name}</div>
                        <div className={urgencyColor}>
                          {daysUntil <= 0 ? 'Overdue' : `${daysUntil} days`}
                        </div>
                      </div>
                    );
                  })}
                {applications.filter(app => app.deadline).length === 0 && (
                  <div className="text-white/60 text-sm">No deadlines set</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      {!isUnderclassman && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <button
          onClick={() => navigate('/schools')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">🏫</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Search Schools</h3>
          <p className="text-white/60 text-xs md:text-sm">Find your perfect match</p>
        </button>

        <button
          onClick={() => navigate('/applications')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">📝</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Manage Applications</h3>
          <p className="text-white/60 text-xs md:text-sm">Track your progress</p>
        </button>

        <button
          onClick={() => navigate('/financial-aid')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">💰</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Financial Aid</h3>
          <p className="text-white/60 text-xs md:text-sm">Calculate your costs</p>
        </button>
      </div>
      )}

      {/* Vid AI Counselor — grade-appropriate companion card */}
      {vidEnabled && (() => {
        const gradeNum = parseInt(normalizedProfile?.grade, 10);
        if (gradeNum >= 9 && gradeNum <= 10) {
          return (
            <ErrorBoundary fallback={null}>
              <VidExploreCompanion
                explorationContext={explorationContext}
                onAskVid={(prompt) => { if (import.meta.env.DEV) console.log('[Vid] Ask:', prompt); }}
              />
            </ErrorBoundary>
          );
        }
        if (gradeNum === 11) {
          return (
            <ErrorBoundary fallback={null}>
              <VidStrategicAdvisor
                goalProgress={goalProgress}
                onAskVid={(prompt) => { if (import.meta.env.DEV) console.log('[Vid] Ask:', prompt); }}
              />
            </ErrorBoundary>
          );
        }
        if (gradeNum === 12) {
          return (
            <ErrorBoundary fallback={null}>
              <VidExecutionCoach
                applicationState={applicationState}
                goalProgress={goalProgress}
                onAskVid={(prompt) => { if (import.meta.env.DEV) console.log('[Vid] Ask:', prompt); }}
              />
            </ErrorBoundary>
          );
        }
        return null;
      })()}
    </div>
  );
};

export default DashboardPage;
