import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SchoolService } from '../services/schools/SchoolService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { ScholarshipService } from '../services/scholarships/ScholarshipService';
import { calculateProgramFit } from '../services/matching';
import { ThreeDimensionMatchService } from '../services/matching/ThreeDimensionMatchService';
import { classifySchool } from '../services/classification/classifySchool';
import { filterIrrelevantSchools } from '../services/matching/filters/seminaryFilter';
import { computeDataQuality } from '../services/matching/utils/dataQuality';
import { hasProgramData } from '../services/matching/utils/dataExtractors';
import { getUserProfile as getProfileFromDB } from '../services/profileService';
import { logSchoolAdded, logSchoolDetailViewed } from '../utils/activityLogger';
import { convertProfileForMatching } from '../utils/convertProfileForMatching';
import { Analytics } from '../services/analytics';
import { normalizeStudentProfile } from '../types/StudentProfile.types';
import { useStatePersistence } from './useStatePersistence';
import { useProfile } from './useProfile';
import { useFeatureGate } from './useFeatureGate';
import toast from 'react-hot-toast';
import { calculateSchoolFit } from '../services/matching/FitScoreService';
import { explainClassification, getQuickExplainer } from '../services/matching/ExplainabilityService';

/** Map budget preference string OR numeric value to income bracket for FitScoreService.
 *  Handles:
 *    - Numeric values from applyBudgetMap (20000, 35000, 60000)
 *    - Original string values from profile forms ('low', 'medium', 'high')
 *    - Descriptive budget strings ('under 20k', '$20K-$50K', etc.)
 */
function mapBudgetToIncome(budget) {
  if (budget == null) return null;

  // Handle numeric budget values (after applyBudgetMap converts strings to numbers)
  if (typeof budget === 'number') {
    if (budget <= 25000) return 'low';
    if (budget <= 55000) return 'middle';
    return 'high';
  }

  const b = String(budget).toLowerCase();
  if (b === 'low' || b.includes('under') || b.includes('0-30') || b.includes('need aid')) return 'low';
  if (b === 'medium' || b === 'moderate' || b.includes('mid') || b.includes('30') || b.includes('48')) return 'middle';
  if (b === 'high' || b.includes('75') || b.includes('110') || b.includes('no limit') || b.includes('full pay')) return 'high';
  return null;
}

/** Compute extracurricular strength score (0-100) from EC array.
 *  Uses the actual fields stored by ActivitiesInput (role, hours_per_week,
 *  weeks_per_year, years) and StudentProfile types (hasLeadershipRole,
 *  hoursPerWeek, weeksPerYear, yearsOfParticipation, awardsReceived).
 */
function computeECScore(extracurriculars) {
  if (!Array.isArray(extracurriculars) || extracurriculars.length === 0) return 0;

  let score = 0;

  // 1. Base points for number of activities (up to 30 for 3+)
  score += Math.min(extracurriculars.length * 10, 30);

  for (const ec of extracurriculars) {
    // 2. Leadership bonus (up to 15 per activity, max 30 total across all)
    const role = String(ec.role || ec.leadershipTitle || '').toLowerCase();
    const hasLeadership = ec.hasLeadershipRole ||
      role.includes('president') || role.includes('captain') ||
      role.includes('lead') || role.includes('founder') ||
      role.includes('director') || role.includes('editor') ||
      role.includes('chair') || role.includes('head');
    if (hasLeadership) score += 15;

    // 3. Time commitment: hours_per_week * weeks_per_year * years
    const hours = Number(ec.hours_per_week || ec.hoursPerWeek || 0);
    const weeks = Number(ec.weeks_per_year || ec.weeksPerYear || 0);
    const years = Number(ec.years || ec.yearsOfParticipation || 0);
    const commitment = hours * weeks * years;
    // Up to 5 points per activity for strong commitment (500+ hours total)
    score += Math.min(commitment / 100, 5);

    // 4. Awards bonus (up to 5 per activity)
    const awards = ec.awardsReceived || [];
    if (awards.length > 0) score += Math.min(awards.length * 2.5, 5);
  }

  return Math.min(Math.round(score), 100);
}

/**
 * useResults — Custom hook encapsulating all business logic for the Results page.
 *
 * Responsibilities:
 *  - Profile fetching (localStorage → DB → fallback)
 *  - Data loading (schools, applications, scholarships)
 *  - Matching algorithm orchestration (filter, score, classify, bucket)
 *  - State management for UI (show-more, state filter, progressive limiting)
 *  - Action handlers (add to apps, view details, compare)
 */
export function useResults() {
  const { user, profile: authProfile } = useAuth();
  const navigate = useNavigate();

  // --------------- State ---------------
  const [loading, setLoading] = useState(true);
  const [schools, setSchools] = useState([]);
  const [applications, setApplications] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [matchedScholarships, setMatchedScholarships] = useState([]);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [matchedSchools, setMatchedSchools] = useState({
    reach: [],
    match: [],
    safety: []
  });
  const [userProfile, setUserProfile] = useState(null);
  const [error, setError] = useState(null);

  // Progressive Enhancement: Result limiting state
  const [isProfileEnhanced, setIsProfileEnhanced] = useState(false);
  const [showLimitedResults, setShowLimitedResults] = useState(true);
  const [totalMatchedSchools, setTotalMatchedSchools] = useState({
    reach: 0,
    match: 0,
    safety: 0
  });

  // Show more states
  const [showMoreReach, setShowMoreReach] = useState(false);
  const [showMoreMatch, setShowMoreMatch] = useState(false);
  const [showMoreSafety, setShowMoreSafety] = useState(false);

  // State filter: 'all' | 'home' | 'out-of-state'
  const [stateFilter, setStateFilter] = useState('all');

  // Use unified profile hook for consistent field access
  const { profile: normalizedProfile } = useProfile();
  const { checkSchoolLimit, limits, canAccessFeature } = useFeatureGate();

  // Persist UI state when app is backgrounded
  useStatePersistence(
    'resultsPage',
    {
      stateFilter,
      showMoreReach,
      showMoreMatch,
      showMoreSafety
    },
    (savedState) => {
      if (savedState.stateFilter) setStateFilter(savedState.stateFilter);
      if (savedState.showMoreReach !== undefined) setShowMoreReach(savedState.showMoreReach);
      if (savedState.showMoreMatch !== undefined) setShowMoreMatch(savedState.showMoreMatch);
      if (savedState.showMoreSafety !== undefined) setShowMoreSafety(savedState.showMoreSafety);
    }
  );

  // School detail modal state
  const [selectedSchool, setSelectedSchool] = useState(null);

  // Session guard: prevent repeated loadDataAndMatch calls from auth state changes
  const hasLoadedRef = useRef(false);

  // --------------- Effects ---------------
  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    loadDataAndMatch();
  }, [user]);

  // --------------- Data Loading ---------------
  const loadDataAndMatch = async () => {
    try {
      setLoading(true);
      setError(null);

      const profile = await getUserProfile();

      if (!profile) {
        setError('Missing profile data. Please complete your profile first.');
        setLoading(false);
        return;
      }

      const [allSchools, existingApps, allScholarships] = await Promise.all([
        SchoolService.getAll(),
        ApplicationsService.getAll(user.id),
        ScholarshipService.getAll()
      ]);

      setSchools(allSchools);
      setApplications(existingApps);
      setScholarships(allScholarships);
      setUserProfile(profile);

      if (profile && allSchools.length > 0) {
        await runMatching(profile, allSchools, existingApps, allScholarships);
      } else {
        setError('No schools available for matching');
      }
    } catch (err) {
      console.error('❌ Failed to load data:', err);
      setError(err.message || 'Failed to load schools');
    } finally {
      setLoading(false);
    }
  };

  const getUserProfile = async () => {
    const budgetMap = { 'low': 20000, 'medium': 35000, 'high': 60000 };

    const applyBudgetMap = (profile) => {
      if (profile.budget && typeof profile.budget === 'string') {
        profile.budget = budgetMap[profile.budget] || profile.budget;
      }
      return profile;
    };

    // 1. AuthContext profile (canonical Supabase row — freshest source)
    if (authProfile) {
      const matchingProfile = convertProfileForMatching(authProfile);
      return applyBudgetMap(matchingProfile);
    }

    // 2. useProfile data (backed by SyncService cache / AuthContext / localStorage)
    if (normalizedProfile?._raw) {
      const matchingProfile = convertProfileForMatching(normalizedProfile._raw);
      if (matchingProfile) return applyBudgetMap(matchingProfile);
    }

    // 3. Direct DB fetch (new device, everything empty)
    if (user?.id) {
      try {
        const { data, error } = await getProfileFromDB(user.id);
        if (data && !error) {
          const matchingProfile = convertProfileForMatching(data);
          return applyBudgetMap(matchingProfile);
        }
      } catch (err) {
        console.error('Failed to fetch profile from DB:', err);
      }
    }

    // No profile available from any source
    return null;
  };

  // --------------- Profile Enhancement Check ---------------
  const checkProfileEnhancement = (profile) => {
    const hasECAs = profile.extracurriculars && profile.extracurriculars.length > 0;
    const hasAwards = profile.awards && profile.awards.length > 0;
    const hasDemographics = profile.first_generation !== undefined ||
                            profile.financial_need_level !== undefined;
    return hasECAs || hasAwards || hasDemographics;
  };

  // --------------- Matching Pipeline ---------------
  const runMatching = async (profile, allSchools, existingApps, loadedScholarships = []) => {
    let matchingProfile = normalizeStudentProfile(profile);

    if (profile.gpa_range) {
      const gpaRange = profile.gpa_range;
      if (gpaRange.min !== null && gpaRange.max !== null) {
        matchingProfile.gpa = (gpaRange.min + gpaRange.max) / 2;
        matchingProfile.gpa_min = gpaRange.min;
        matchingProfile.gpa_max = gpaRange.max;
      } else {
        matchingProfile.gpa = null;
      }
    }

    if (profile.test_score_range) {
      const testRange = profile.test_score_range;
      if (testRange.min !== null) {
        matchingProfile.satScore = (testRange.min + testRange.max) / 2;
        matchingProfile.sat_min = testRange.min;
        matchingProfile.sat_max = testRange.max;
      } else {
        matchingProfile.satScore = null;
      }
    }

    if (allSchools.length === 0) {
      console.error('❌ No schools returned from database!');
      setError('No schools found in database');
      return;
    }

    // Filter out schools already in applications
    const existingSchoolIds = new Set(
      existingApps
        .map(app => {
          const id = app.school_id;
          return typeof id === 'string' && !isNaN(id) ? Number(id) : id;
        })
        .filter(id => id !== null && id !== undefined)
    );

    const availableSchools = allSchools.filter(school => {
      const schoolId = typeof school.id === 'string' && !isNaN(school.id) ? Number(school.id) : school.id;
      return !existingSchoolIds.has(schoolId);
    });

    // STEP 0.5: Filter out irrelevant specialized schools
    const relevantSchoolsAfterSeminaryFilter = filterIrrelevantSchools(availableSchools, matchingProfile);

    // STEP 0.75: Data Quality Gate
    const qualifiedSchools = relevantSchoolsAfterSeminaryFilter.filter(s => computeDataQuality(s).hasMinimumData);
    if (import.meta.env.DEV) console.log(`📊 [Data Quality Gate] ${relevantSchoolsAfterSeminaryFilter.length} → ${qualifiedSchools.length} schools (removed ${relevantSchoolsAfterSeminaryFilter.length - qualifiedSchools.length} with no data)`);

    // Build StudentFitProfile for the new 5-dimension fit scoring system
    const studentFitProfile = {
      gpa: matchingProfile.gpa ?? null,
      satScore: matchingProfile.satScore || null,
      actScore: matchingProfile.actScore || null,
      apCourseCount: matchingProfile.apCourseCount || profile?.ap_courses?.length || 0,
      extracurricularScore: computeECScore(matchingProfile.extracurriculars || matchingProfile.ecDepth || []),
      familyIncome: mapBudgetToIncome(matchingProfile.budget || matchingProfile.familyIncome || matchingProfile.family_income),
      budgetPreference: matchingProfile.budget || null,
      preferredSize: matchingProfile.preferredSize || matchingProfile.schoolSizePreference || null,
      preferredLocale: matchingProfile.locationPreference || null,
      homeState: matchingProfile.homeState || matchingProfile.state || null,
      maxDistanceMiles: matchingProfile.maxDistance || null,
    };

    // STEP 1: Calculate match scores using Enhanced 3-dimension system
    const scoredSchools = await Promise.all(
      qualifiedSchools.map(async (school) => {
        const threeDimMatch = await ThreeDimensionMatchService.calculateMatch(matchingProfile, school);
        const classification = classifySchool(matchingProfile, school, true);

        // New 5-dimension fit scoring + explainability
        const fitScore = calculateSchoolFit(studentFitProfile, school);
        const explanation = explainClassification(fitScore, studentFitProfile);
        const quickExplainer = getQuickExplainer(fitScore);

        let bucketReason = '';
        if (classification.category === 'safety') {
          bucketReason = `High admission probability (${classification.chance}%) - strong candidate`;
        } else if (classification.category === 'match') {
          bucketReason = `Moderate admission probability (${classification.chance}%) - competitive applicant`;
        } else {
          bucketReason = `Lower admission probability (${classification.chance}%) - challenging but possible`;
        }

        // Build per-dimension breakdown for explainability
        const dimensionScores = [
          { dimension: 'Admission', ...threeDimMatch.admissionFit },
          { dimension: 'Major', ...threeDimMatch.majorFit },
          { dimension: 'Financial', ...threeDimMatch.financialFit },
          { dimension: 'Culture', ...(threeDimMatch.cultureFit || {}) },
          { dimension: 'Outcomes', ...(threeDimMatch.outcomesFit || {}) },
        ].map(d => ({
          dimension: d.dimension,
          score: d.score ?? 0,
          reason: d.reason ?? '',
          actionable: d.actionable,
          confidence: d.confidence ?? 'none',
        }));

        return {
          ...school,
          matchScore: isNaN(threeDimMatch.weightedScore) ? 0 : threeDimMatch.weightedScore,
          averageScore: isNaN(threeDimMatch.averageScore) ? 0 : threeDimMatch.averageScore,
          letterGrade: threeDimMatch.letterGrade,
          threeDimensionMatch: threeDimMatch,
          admissionFit: threeDimMatch.admissionFit.score,
          majorFit: threeDimMatch.majorFit.score,
          financialFit: threeDimMatch.financialFit.score,
          admissionFitDetail: threeDimMatch.admissionFit,
          majorFitDetail: threeDimMatch.majorFit,
          financialFitDetail: threeDimMatch.financialFit,
          cultureFit: threeDimMatch.cultureFit?.score ?? 0,
          cultureFitDetail: threeDimMatch.cultureFit,
          outcomesFit: threeDimMatch.outcomesFit?.score ?? 0,
          outcomesFitDetail: threeDimMatch.outcomesFit,
          dealBreakers: threeDimMatch.dealBreakers,
          warnings: threeDimMatch.warnings,
          category: classification.category,
          admissionProbability: classification.chance,
          classificationLabel: classification.label,
          // Explainability — "HERE'S WHY this school is a reach for you"
          classificationReason: classification.reason || bucketReason,
          classificationDealBreakers: threeDimMatch.dealBreakers,
          classificationWarnings: threeDimMatch.warnings,
          dimensionScores,
          bucketReason: bucketReason,
          threeDimBucketReason: threeDimMatch.bucketReason,
          bucketFactors: threeDimMatch.bucketFactors,
          weights: threeDimMatch.weights,
          programFit: isNaN(threeDimMatch.majorFit.score) ? 0 : threeDimMatch.majorFit.score,
          // 5-dimension fit score + explainability
          fitScore,
          explanation,
          quickExplainer,
        };
      })
    );

    // STEP 1.5: FILTER DEAL-BREAKERS
    const schoolsWithoutDealBreakers = scoredSchools.filter(school => {
      if (school.dealBreakers && school.dealBreakers.some(db => db.includes('Program not offered'))) {
        return false;
      }
      return true;
    });

    // STEP 1.6: PROGRAM FIT FILTER (Module F)
    const relevantSchools = schoolsWithoutDealBreakers.filter(school => {
      if (!matchingProfile.major) {
        return true;
      }

      const acceptanceRate = school.acceptance_rate ?? school.acceptanceRate;
      const isEliteSchool =
        typeof acceptanceRate === 'number' && acceptanceRate > 0 && acceptanceRate < 15;

      if (isEliteSchool) {
        return true;
      }

      const hasStrengthsData = school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0;
      const schoolHasPrograms = hasProgramData(school);

      if (!hasStrengthsData && !schoolHasPrograms) {
        const hasQualitySignal = !!(school.ranking || school.four_year_graduation_rate || school.retention_rate);
        return hasQualitySignal;
      }

      if (schoolHasPrograms) {
        return true;
      }

      const programFit = calculateProgramFit(matchingProfile, school);
      const MIN_THRESHOLD = 1;
      return programFit >= MIN_THRESHOLD;
    });

    // STEP 2-3: Sort by match score
    const sortedSchools = relevantSchools.sort((a, b) => b.matchScore - a.matchScore);

    // STEP 4: Bucket schools by category
    const categorized = {
      reach: sortedSchools.filter(s => s.category === 'reach'),
      match: sortedSchools.filter(s => s.category === 'match' || s.category === 'target'),
      safety: sortedSchools.filter(s => s.category === 'safety')
    };

    // STEP 5: Store full results
    setTotalMatchedSchools({
      reach: categorized.reach.length,
      match: categorized.match.length,
      safety: categorized.safety.length
    });

    const profileEnhanced = checkProfileEnhancement(profile);
    setIsProfileEnhanced(profileEnhanced);

    setMatchedSchools(categorized);
    setMatchedScholarships(loadedScholarships);
  };

  // --------------- Handlers ---------------
  const unlockAllResults = () => {
    setShowLimitedResults(false);
  };

  const handleAddToApplications = async (school) => {
    try {
      const gate = checkSchoolLimit(applications.length);
      if (!gate.allowed) {
        setShowUpgrade(true);
        return;
      }

      const created = await ApplicationsService.create({
        user_id: user.id,
        school_id: school.id,
        school_name: school.name,
        status: 'not_started',
        progress_percentage: 0,
        category: school.category || 'match',
        admission_probability: school.admissionProbability || 50,
        match_score_at_add: school.matchScore || 0,
        classification_at_add: school.category || 'match',
        algorithm_version: 'v1.0-enhanced'
      });
      setApplications(prev => [...prev, created]);

      const normalizedSchoolId = typeof school.id === 'string' && !isNaN(school.id) ? Number(school.id) : school.id;

      setMatchedSchools(prev => {
        const newState = {
          reach: prev.reach.filter(s => {
            const sId = typeof s.id === 'string' && !isNaN(s.id) ? Number(s.id) : s.id;
            return sId !== normalizedSchoolId;
          }),
          match: prev.match.filter(s => {
            const sId = typeof s.id === 'string' && !isNaN(s.id) ? Number(s.id) : s.id;
            return sId !== normalizedSchoolId;
          }),
          safety: prev.safety.filter(s => {
            const sId = typeof s.id === 'string' && !isNaN(s.id) ? Number(s.id) : s.id;
            return sId !== normalizedSchoolId;
          })
        };
        return newState;
      });

      Analytics.track('School Added to List', {
        school_name: school.name,
        classification: school.category || 'match',
        admission_probability: school.admissionProbability || 50,
        source_page: 'results',
        total_schools_after: applications.length + 1,
      });

      await logSchoolAdded(
        user?.id,
        school.id,
        school.name,
        school.matchScore || 0,
        school.category || 'match',
        school.admissionProbability,
        'results'
      );

      toast.success(`${school.name} added to applications!`, {
        duration: 2500,
        icon: '✓',
      });
    } catch (err) {
      console.error('Failed to add to applications:', err);
      toast.error('Failed to add school. Please try again.', {
        duration: 3000,
      });
    }
  };

  const handleViewDetails = async (school) => {
    setSelectedSchool(school);

    await logSchoolDetailViewed(
      user?.id,
      school.id,
      school.name,
      school.matchScore || 0,
      school.category || 'match'
    );
  };

  const handleCompareSchool = (school) => {
    const gate = canAccessFeature('comparison');
    if (!gate.allowed) { setShowUpgrade(true); return; }
    navigate(`/schools/compare?schools=${school.id}`);
  };

  // --------------- Render-phase filtering ---------------
  const filterSchoolsByState = (schools) => {
    if (!userProfile || !userProfile.state || stateFilter === 'all') {
      return schools;
    }

    const homeState = userProfile.state.toUpperCase();

    if (stateFilter === 'home') {
      return schools.filter(school => {
        const schoolState = (school.state || '').toUpperCase();
        const schoolStateCode = (school.stateCode || school.state_code || '').toUpperCase();
        return schoolState === homeState || schoolStateCode === homeState;
      });
    } else if (stateFilter === 'out-of-state') {
      return schools.filter(school => {
        const schoolState = (school.state || '').toUpperCase();
        const schoolStateCode = (school.stateCode || school.state_code || '').toUpperCase();
        return schoolState !== homeState && schoolStateCode !== homeState;
      });
    }

    return schools;
  };

  // Apply state filtering
  const stateFilteredSchools = {
    reach: filterSchoolsByState(matchedSchools.reach),
    match: filterSchoolsByState(matchedSchools.match),
    safety: filterSchoolsByState(matchedSchools.safety)
  };

  // Apply progressive enhancement limiting
  let displaySchools = stateFilteredSchools;

  if (!isProfileEnhanced && showLimitedResults) {
    displaySchools = {
      reach: stateFilteredSchools.reach.slice(0, 15),
      match: stateFilteredSchools.match.slice(0, 20),
      safety: stateFilteredSchools.safety.slice(0, 15)
    };
  }

  const totalMatches = displaySchools.reach.length + displaySchools.match.length + displaySchools.safety.length;

  // Progressive enhancement limiting for scholarships
  let displayScholarships = matchedScholarships;

  if (!isProfileEnhanced && showLimitedResults && matchedScholarships.length > 5) {
    displayScholarships = matchedScholarships.slice(0, 5);
  }

  // --------------- Return ---------------
  return {
    // Data
    loading,
    error,
    userProfile,
    normalizedProfile,
    displaySchools,
    totalMatches,
    displayScholarships,
    totalMatchedSchools,
    selectedSchool,
    showUpgrade,
    showLimitedResults,
    isProfileEnhanced,
    applications,
    limits,
    scholarships,
    // Show-more state
    showMoreReach, setShowMoreReach,
    showMoreMatch, setShowMoreMatch,
    showMoreSafety, setShowMoreSafety,
    // Filters
    stateFilter, setStateFilter,
    // Handlers
    handleAddToApplications,
    handleViewDetails,
    handleCompareSchool,
    setSelectedSchool,
    setShowUpgrade,
    loadDataAndMatch,
    unlockAllResults,
  };
}
