import React, { useMemo, useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { StorageHelper } from '../utils/storage';
import { EnhancedMatchingService } from '../services/matching/EnhancedMatchingService';
import { SchoolCard } from '../components/schools/SchoolCard';
import Grade9Assessment from '../components/assessments/Grade9Assessment';
import Grade10Assessment from '../components/assessments/Grade10Assessment';
import Grade11Assessment from '../components/assessments/Grade11Assessment';
import { logError } from '../utils/monitoring';
import { useBatchSchoolEarnings } from '../hooks/useSchoolEarnings';
import { useProfile } from '../hooks/useProfile';
import { isUnderclassman as checkIsUnderclassman } from '../utils/gradeUtils';
import { useVidFeatureFlag } from '../hooks/useVidFeatureFlag';
import ErrorBoundary from '../components/error/ErrorBoundary';
import VidExploreCompanion from '../components/vid/companions/VidExploreCompanion';

const ASSESSMENT_RESULTS_KEY = 'underclassmen_assessment_results';

export default function UnderclassmenExplorePage() {
  const navigate = useNavigate();

  const profile = useMemo(() => StorageHelper.load('profile') || {}, []);
  const { profile: normalizedProfile } = useProfile();
  const explorationProfile = useMemo(
    () => profile.explorationProfile || StorageHelper.load('exploration_profile') || null,
    [profile]
  );
  const savedGoals = useMemo(() => StorageHelper.load('goals') || [], []);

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

  if (!isUnderclassman) {
    return <Navigate to="/results" replace />;
  }

  const handleAssessmentComplete = (result) => {
    if (!result || typeof result !== 'object') {
      return;
    }
    StorageHelper.save(ASSESSMENT_RESULTS_KEY, result);
    setShowAssessment(false);
  };

  const handleAddToApplications = (school, insights) => {
    if (!school) return;
    const existingApps = StorageHelper.load('applications') || [];
    const schoolId = school.id ?? school.name;

    const alreadyAdded = existingApps.some((app) => {
      const appId = app.school_id ?? app.school_name;
      return appId === schoolId || app.school_name === school.name;
    });

    if (alreadyAdded) return;

    const newApp = {
      id: `app-${Date.now()}`,
      school_id: school.id,
      school_name: school.name,
      status: 'not_started',
      progress_percentage: 0,
      created_at: new Date().toISOString(),
      category: school.category || 'match',
      admission_probability: school.admissionProbability || 50,
      insights: insights || null,
      school: {
        id: school.id,
        name: school.name,
        state: school.stateCode,
        acceptance_rate: school.acceptanceRate,
        tuition_in_state: school.tuitionInState,
        category: school.category || 'match'
      }
    };

    StorageHelper.save('applications', [...existingApps, newApp]);
  };

  const generateInsights = (school, major) => ({
    school_name: school?.name,
    major,
    admission_probability: school?.admissionProbability,
    source: 'exploration'
  });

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
            onSetGoals={() => navigate('/goals')}
            onTakeAssessment={() => setShowAssessment(true)}
            onAddToApplications={handleAddToApplications}
            generateInsights={generateInsights}
          />
        ) : hasGoals ? (
          <GoalBasedView goals={savedGoals} profile={profile} grade={grade} country={country} />
        ) : (
          <WelcomeView
            grade={grade}
            country={country}
            onExplore={() => navigate('/goals')}
            onTakeAssessment={() => setShowAssessment(true)}
          />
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
            <VidExploreCompanion onAskVid={() => {}} />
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

function GoalBasedView({ goals }) {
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
        onClick={() => {
          navigate('/goals');
        }}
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

