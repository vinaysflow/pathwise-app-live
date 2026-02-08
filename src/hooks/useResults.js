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
import { StorageHelper } from '../utils/storage';
import { convertProfileForMatching } from '../utils/convertProfileForMatching';
import { normalizeStudentProfile } from '../types/StudentProfile.types';
import { useStatePersistence } from './useStatePersistence';
import { useProfile } from './useProfile';
import { useFeatureGate } from './useFeatureGate';
import toast from 'react-hot-toast';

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
  const { user } = useAuth();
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
    // 1. Check localStorage first (fastest path)
    const rangeProfile = StorageHelper.load('profile');

    if (rangeProfile) {
      const matchingProfile = convertProfileForMatching(rangeProfile);

      const budgetMap = { 'low': 20000, 'medium': 35000, 'high': 60000 };
      if (matchingProfile.budget && typeof matchingProfile.budget === 'string') {
        matchingProfile.budget = budgetMap[matchingProfile.budget] || matchingProfile.budget;
      }

      return matchingProfile;
    }

    // 2. localStorage empty — try database (new device, cleared cache)
    if (user?.id) {
      try {
        const { data, error } = await getProfileFromDB(user.id);

        if (data && !error) {
          const profileForStorage = {
            grade: data.grade || data.grade_level,
            state: data.state,
            residency_country: data.residency_country || 'us',
            residency_region: data.residency_region,
            gpa_range: data.gpa_range,
            test_score_range: data.test_score_range,
            budget: data.budget,
            major: data.major || data.major_interests,
            profile_complete: data.profile_complete ?? true,
            quick_profile: data.quick_profile ?? true,
            extracurriculars: data.extracurriculars,
            awards: data.awards,
            first_generation: data.first_generation,
            financial_need_level: data.financial_need_level,
          };
          StorageHelper.save('profile', profileForStorage);

          const matchingProfile = convertProfileForMatching(profileForStorage);
          const budgetMap = { 'low': 20000, 'medium': 35000, 'high': 60000 };
          if (matchingProfile.budget && typeof matchingProfile.budget === 'string') {
            matchingProfile.budget = budgetMap[matchingProfile.budget] || matchingProfile.budget;
          }
          return matchingProfile;
        }
      } catch (err) {
        console.error('Failed to fetch profile from DB:', err);
      }
    }

    // 3. Last resort fallback
    console.warn('Using fallback profile — localStorage and DB both empty');
    return {
      gpa: parseFloat(user?.gpa) || 3.5,
      satScore: user?.sat_score ? parseInt(user.sat_score) : null,
      actScore: user?.act_score ? parseInt(user.act_score) : null,
      major: user?.intended_majors || user?.interests || [],
      homeState: user?.home_state || user?.state || 'CA',
      preferredSize: user?.school_size_preference || 'any',
      budget: user?.budget || 35000
    };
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
    console.log(`📊 [Data Quality Gate] ${relevantSchoolsAfterSeminaryFilter.length} → ${qualifiedSchools.length} schools (removed ${relevantSchoolsAfterSeminaryFilter.length - qualifiedSchools.length} with no data)`);

    // STEP 1: Calculate match scores using Enhanced 3-dimension system
    const scoredSchools = await Promise.all(
      qualifiedSchools.map(async (school) => {
        const threeDimMatch = await ThreeDimensionMatchService.calculateMatch(matchingProfile, school);
        const classification = classifySchool(matchingProfile, school, true);

        let bucketReason = '';
        if (classification.category === 'safety') {
          bucketReason = `High admission probability (${classification.chance}%) - strong candidate`;
        } else if (classification.category === 'match') {
          bucketReason = `Moderate admission probability (${classification.chance}%) - competitive applicant`;
        } else {
          bucketReason = `Lower admission probability (${classification.chance}%) - challenging but possible`;
        }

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
          dealBreakers: threeDimMatch.dealBreakers,
          warnings: threeDimMatch.warnings,
          category: classification.category,
          admissionProbability: classification.chance,
          classificationLabel: classification.label,
          bucketReason: bucketReason,
          threeDimBucketReason: threeDimMatch.bucketReason,
          bucketFactors: threeDimMatch.bucketFactors,
          weights: threeDimMatch.weights,
          outcomesFit: isNaN(threeDimMatch.financialFit.score) ? 0 : threeDimMatch.financialFit.score,
          programFit: isNaN(threeDimMatch.majorFit.score) ? 0 : threeDimMatch.majorFit.score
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
