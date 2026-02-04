import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { SchoolService } from '../services/schools/SchoolService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { ScholarshipService } from '../services/scholarships/ScholarshipService';
import { ScholarshipMatchingService } from '../services/scholarships/ScholarshipMatchingService';
import { calculateMatchScore, calculateProgramFit } from '../services/matching';
import { EnhancedMatchingService } from '../services/matching/EnhancedMatchingService';
import { ThreeDimensionMatchService } from '../services/matching/ThreeDimensionMatchService';
import { logSchoolAdded, logSchoolDetailViewed } from '../utils/activityLogger';
import { classifySchool } from '../services/classification/classifySchool';
import { filterIrrelevantSchools } from '../services/matching/filters/seminaryFilter';
import { StorageHelper } from '../utils/storage';
import GuestModeBanner from '../components/ui/GuestModeBanner';
import Modal from '../components/ui/Modal';
import EnhancementEngagementCard from '../components/engagement/EnhancementEngagementCard';
import toast from 'react-hot-toast';
import { useStatePersistence } from '../hooks/useStatePersistence';
import { normalizeStudentProfile } from '../types/StudentProfile.types';
import { useBatchSchoolEarnings, useSchoolEarnings } from '../hooks/useSchoolEarnings';
import { useProfile } from '../hooks/useProfile';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';

/**
 * Convert profile with range data to specific values for matching algorithm
 * @param {Object} rangeProfile - Profile with gpa_range and test_score_range
 * @returns {Object|null} Profile with converted gpa and sat values
 */
function convertProfileForMatching(rangeProfile) {
  if (!rangeProfile) return null;
  
  // Convert ranges to midpoint values for matching algorithm
  const gpa = rangeProfile.gpa_range 
    ? (rangeProfile.gpa_range.min + rangeProfile.gpa_range.max) / 2
    : rangeProfile.gpa || null;
    
  const sat = rangeProfile.test_score_range
    ? (rangeProfile.test_score_range.min + rangeProfile.test_score_range.max) / 2
    : rangeProfile.satScore || null;
  
  return {
    ...rangeProfile,
    gpa: gpa,
    satScore: sat,
    // Keep original ranges for display purposes
    gpa_range: rangeProfile.gpa_range,
    test_score_range: rangeProfile.test_score_range
  };
}

/**
 * Results Page - Matched Schools Display
 *
 * ALPHA DESIGN EXTRACTED:
 * - Layout: Vertical stacked sections (Preferred, Match, Reach, Safety)
 * - Bucket Headers: Emoji + Title (🎯 Great Matches, 🚀 Reach Schools, ✅ Safety Schools)
 * - School Cards: Name, location, match score, admission probability, actions
 * - Actions: "Add to Applications", "View Details"
 * - Filter: Hide schools already in applications
 * - Expand/Collapse: Each section shows 3 initially, "Show More" to expand
 *
 * KEY FEATURES:
 * 1. Run matching algorithm on mount using MatchingService
 * 2. Classify schools into reach/match/safety using classifySchool
 * 3. Display schools in buckets with proper UI
 * 4. Add to applications functionality
 * 5. View school details modal
 */

const ResultsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // State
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
  const [isProfileEnhanced, setIsProfileEnhanced] = useState(false); // Has user enhanced profile?
  const [showLimitedResults, setShowLimitedResults] = useState(true); // Show limited or all?
  const [totalMatchedSchools, setTotalMatchedSchools] = useState({
    reach: 0,
    match: 0,
    safety: 0
  }); // Track TOTAL matches (before limiting)

  // Show more states
  const [showMoreReach, setShowMoreReach] = useState(false);
  const [showMoreMatch, setShowMoreMatch] = useState(false);
  const [showMoreSafety, setShowMoreSafety] = useState(false);

  // State filter: 'all' | 'home' | 'out-of-state'
  const [stateFilter, setStateFilter] = useState('all');

  // Use unified profile hook for consistent field access
  const { profile: normalizedProfile } = useProfile();
  const { checkSchoolLimit, limits } = useFeatureGate();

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

  // Load data and run matching
  useEffect(() => {
    // Run for both authenticated and guest users
    loadDataAndMatch();
  }, [user]);

  const loadDataAndMatch = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);
      console.log(`🔍 Guest mode: ${isGuest}`);

      // Get profile first
      const profile = await getUserProfile();

      if (!profile) {
        setError('Missing profile data. Please complete your profile first.');
        setLoading(false);
        return;
      }

      // Load schools, applications, and scholarships
      let allSchools, existingApps, allScholarships;

      if (isGuest) {
        // GUEST MODE: Load from localStorage
        console.log('💾 Guest mode - loading from localStorage');
        [allSchools, allScholarships] = await Promise.all([
          SchoolService.getAll(),
          ScholarshipService.getAll()
        ]);
        existingApps = StorageHelper.load('applications') || []; // Load saved applications from localStorage
        console.log('📦 Loaded applications from localStorage:', existingApps.length);
      } else {
        // AUTHENTICATED MODE: Load from database
        console.log('🔐 Authenticated mode - loading from database');
        [allSchools, existingApps, allScholarships] = await Promise.all([
          SchoolService.getAll(),
          ApplicationsService.getAll(user.id),
          ScholarshipService.getAll()
        ]);
      }

      console.log('📊 Loaded:', {
        schools: allSchools.length,
        applications: existingApps.length,
        scholarships: allScholarships.length,
        profile: profile
      });

      setSchools(allSchools);
      setApplications(existingApps);
      setScholarships(allScholarships);
      setUserProfile(profile);

      // Run matching algorithm
      if (profile && allSchools.length > 0) {
        await runMatching(profile, allSchools, existingApps);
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
    // Check if guest mode
    const isGuest = StorageHelper.isGuest(user);

    if (isGuest) {
      // GUEST MODE: Load from localStorage using correct key
      console.log('💾 Loading profile from localStorage');
      // Load profile from correct key 'pathwise-profile' (StorageHelper.load('profile') uses this internally)
      const rangeProfile = StorageHelper.load('profile');

      if (!rangeProfile) {
        console.error('❌ No profile found in localStorage');
        return null;
      }

      // Convert range data to specific values for matching algorithm
      const matchingProfile = convertProfileForMatching(rangeProfile);

      console.log('✅ Profile loaded:', matchingProfile);
      console.log('GPA for matching:', matchingProfile?.gpa);
      console.log('SAT for matching:', matchingProfile?.satScore);

      // Map budget string to number if needed
      const budgetMap = {
        'low': 20000,
        'medium': 35000,
        'high': 60000
      };

      if (matchingProfile.budget && typeof matchingProfile.budget === 'string') {
        matchingProfile.budget = budgetMap[matchingProfile.budget] || matchingProfile.budget;
      }

      // Return profile with converted values for matching
      return matchingProfile;
    }

    // AUTHENTICATED MODE: Get from user object
    // TODO: Query from user_profiles table when schema is ready
    console.log('🔐 Loading profile from user object');
    return {
      gpa: parseFloat(user.gpa) || 3.5,
      // ✅ FIXED: Don't default test scores - keep null for students without scores
      satScore: user.sat_score ? parseInt(user.sat_score) : null,
      actScore: user.act_score ? parseInt(user.act_score) : null,
      major: user.intended_majors || user.interests || [], // FIX: Use 'major' not 'intendedMajors'
      homeState: user.home_state || user.state || 'CA',
      preferredSize: user.school_size_preference || 'any', // FIX: Use 'preferredSize' not 'schoolSizePreference'
      budget: user.budget || 35000
    };
  };

  // ============================================
  // Check if profile has enhancements (ECAs, Awards, Demographics)
  // ============================================
  const checkProfileEnhancement = (profile) => {
    const hasECAs = profile.extracurriculars && profile.extracurriculars.length > 0;
    const hasAwards = profile.awards && profile.awards.length > 0;
    const hasDemographics = profile.first_generation !== undefined ||
                            profile.financial_need_level !== undefined;

    return hasECAs || hasAwards || hasDemographics;
  };

  const runMatching = async (profile, allSchools, existingApps) => {
    console.log('🔴 [STEP 1] RAW PROFILE INPUT:', {
      gpa: profile?.gpa,
      gpa_range: profile?.gpa_range,
      satScore: profile?.satScore,
      test_score_range: profile?.test_score_range,
      profileType: typeof profile
    });
    
    console.log('🎯 RUNNING REAL MATCHING ALGORITHMS FROM ALPHA');
    console.log('📊 Total schools received:', allSchools.length);
    console.log('👤 Original Profile:', profile);

    console.log('🔴 PROFILE LOADED:', JSON.stringify({
      gpa: profile?.gpa,
      gpa_range: profile?.gpa_range,
      satScore: profile?.satScore,
      test_score_range: profile?.test_score_range
    }, null, 2));

    // Transform profile if it has ranges (from quick profile)
    // Use normalization function to ensure consistent field names
    // This fixes the 35% match accuracy loss from field name mismatches
    let matchingProfile = normalizeStudentProfile(profile);

    console.log('🟡 [STEP 2] AFTER NORMALIZE:', {
      gpa: matchingProfile?.gpa,
      satScore: matchingProfile?.satScore,
      gpa_min: matchingProfile?.gpa_min,
      sat_min: matchingProfile?.sat_min
    });

    console.log('🟡 NORMALIZED PROFILE:', JSON.stringify({
      gpa: matchingProfile?.gpa,
      satScore: matchingProfile?.satScore,
      gpa_min: matchingProfile?.gpa_min,
      gpa_max: matchingProfile?.gpa_max
    }, null, 2));

    // Verification logging to confirm profile data is being passed correctly
    console.log('🎯 MATCHING PROFILE VERIFICATION:', {
      gpa: matchingProfile.gpa,
      satScore: matchingProfile.satScore,
      gpa_range: matchingProfile.gpa_range,
      test_score_range: matchingProfile.test_score_range,
      major: matchingProfile.major || matchingProfile.interests,
      homeState: matchingProfile.homeState || matchingProfile.state
    });

    if (profile.gpa_range) {
      // Convert range to midpoint for matching algorithm
      const gpaRange = profile.gpa_range;
      matchingProfile.gpa = (gpaRange.min + gpaRange.max) / 2;
      matchingProfile.gpa_min = gpaRange.min;
      matchingProfile.gpa_max = gpaRange.max;
      console.log(`📊 GPA Range: ${gpaRange.display} → Using ${gpaRange.min}-${gpaRange.max} (mid: ${matchingProfile.gpa})`);
    }

    if (profile.test_score_range) {
      const testRange = profile.test_score_range;
      if (testRange.min !== null) {
        matchingProfile.satScore = (testRange.min + testRange.max) / 2;
        matchingProfile.sat_min = testRange.min;
        matchingProfile.sat_max = testRange.max;
        console.log(`📊 Test Range: ${testRange.display} → Using ${testRange.min}-${testRange.max} (mid: ${matchingProfile.satScore})`);
      } else {
        matchingProfile.satScore = null;
      }
    }

    console.log('🟢 [STEP 3] FINAL MATCHING PROFILE:', {
      gpa: matchingProfile.gpa,
      satScore: matchingProfile.satScore,
      CRITICAL: 'These values must be DIFFERENT for different user inputs!'
    });

    console.log('👤 Transformed Profile for Matching:', matchingProfile);

    if (allSchools.length === 0) {
      console.error('❌ No schools returned from database!');
      setError('No schools found in database');
      return;
    }

    // Filter out schools already in applications (only by ID, not name)
    // IMPORTANT: Convert all IDs to numbers for consistent comparison
    const existingSchoolIds = new Set(
      existingApps
        .map(app => {
          const id = app.school_id;
          // Convert to number if it's a string number
          return typeof id === 'string' && !isNaN(id) ? Number(id) : id;
        })
        .filter(id => id !== null && id !== undefined) // Only include valid IDs
    );

    console.log(`🔍 Total schools before filtering: ${allSchools.length}`);
    console.log(`🔍 Existing applications: ${existingApps.length}`);
    console.log(`🔍 Existing app school IDs:`, Array.from(existingSchoolIds));
    console.log(`🔍 Sample school ID type:`, allSchools.length > 0 ? `${allSchools[0].id} (${typeof allSchools[0].id})` : 'N/A');

    const availableSchools = allSchools.filter(school => {
      // Normalize school.id for comparison
      const schoolId = typeof school.id === 'string' && !isNaN(school.id) ? Number(school.id) : school.id;
      return !existingSchoolIds.has(schoolId);
    });

    console.log(`🔍 Schools after filtering: ${availableSchools.length} (removed ${allSchools.length - availableSchools.length})`);

    // Debug: Show which schools were filtered out
    if (allSchools.length - availableSchools.length > 0) {
      const filteredOut = allSchools.filter(school => existingSchoolIds.has(school.id));
      console.log(`🚫 Filtered out schools:`, filteredOut.map(s => `${s.name} (${s.id})`));
    }

    // ============================================
    // STEP 0.5: Filter out irrelevant specialized schools (seminary bug fix)
    // Remove seminary schools for STEM majors, art schools for non-art majors, etc.
    // ============================================
    console.log(`🔍 BEFORE seminary filter: ${availableSchools.length} schools`);
    console.log(`📋 Major for filtering: ${matchingProfile.major || matchingProfile.interests || 'No major specified'}`);
    const relevantSchoolsAfterSeminaryFilter = filterIrrelevantSchools(availableSchools, matchingProfile);
    console.log(`✅ AFTER seminary filter: ${relevantSchoolsAfterSeminaryFilter.length} schools (filtered ${availableSchools.length - relevantSchoolsAfterSeminaryFilter.length})`);

    // Debug: Show sample of what's left
    if (relevantSchoolsAfterSeminaryFilter.length > 0 && relevantSchoolsAfterSeminaryFilter.length < 100) {
      console.log(`📋 Sample schools after seminary filter:`, relevantSchoolsAfterSeminaryFilter.slice(0, 5).map(s => s.name));
    }

    // ============================================
    // STEP 1: Calculate match scores using Enhanced 3-dimension system
    // Dimensions: Admission Fit, Major Fit, Financial Fit
    // Features: Weighted scoring, deal-breakers, confidence scores
    // NOTE: Bucketing is done separately using original admission probability logic
    // ============================================
    // Use Promise.all for parallel async scoring
    const scoredSchools = await Promise.all(
      relevantSchoolsAfterSeminaryFilter.map(async (school) => {
        // Use Enhanced 3-Dimension Match Service for match quality scoring
        const threeDimMatch = await ThreeDimensionMatchService.calculateMatch(matchingProfile, school);
        
        // Use ORIGINAL classifySchool for bucketing (safety/match/reach based on admission probability)
        if (school.name?.includes('UCLA') || school.name?.includes('Harvard')) {
          console.log(`🟢 CLASSIFYING ${school.name} with profile:`, {
            studentGpa: matchingProfile?.gpa,
            studentSat: matchingProfile?.satScore,
            schoolAcceptance: school.acceptanceRate,
            schoolSat25: school.sat25,
            schoolGpa25: school.gpa25
          });
        }
        
        const classification = classifySchool(matchingProfile, school, true);
        
        if (school.name?.includes('UCLA') || school.name?.includes('Harvard')) {
          console.log(`🔵 CLASSIFICATION RESULT for ${school.name}:`, {
            category: classification?.category,
            admissionProbability: classification?.admissionProbability
          });
        }
        
        // Debug logging for key schools to diagnose matching issues
        const schoolNameLower = (school.name || '').toLowerCase();
        if (schoolNameLower.includes('stanford') || schoolNameLower.includes('ucla') || 
            schoolNameLower.includes('berkeley') || schoolNameLower.includes('rice')) {
          const studentData = {
            gpa: matchingProfile?.gpa ?? 'MISSING',
            satScore: matchingProfile?.satScore ?? matchingProfile?.sat ?? 'MISSING'
          };
          
          const schoolData = {
            acceptanceRate: school?.acceptanceRate ?? school?.ar ?? school?.acceptance_rate ?? 'MISSING',
            gpa25: school?.gpa25 ?? school?.gpa_25th ?? school?.gpa_25 ?? 'MISSING',
            gpa75: school?.gpa75 ?? school?.gpa_75th ?? school?.gpa_75 ?? 'MISSING',
            sat25: school?.sat25 ?? school?.sat_25th ?? school?.sat_lower ?? 'MISSING',
            sat75: school?.sat75 ?? school?.sat_75th ?? school?.sat_upper ?? 'MISSING'
          };
          
          const result = {
            category: classification.category,
            chance: classification.chance
          };
          
          console.log(`🔍 CLASSIFICATION for ${school.name}:`, {
            student: studentData,
            school: schoolData,
            result: result
          });
        }
        
        // Generate bucket reason based on admission probability classification
        let bucketReason = '';
        if (classification.category === 'safety') {
          bucketReason = `High admission probability (${classification.chance}%) - strong candidate`;
        } else if (classification.category === 'match') {
          bucketReason = `Moderate admission probability (${classification.chance}%) - competitive applicant`;
        } else {
          bucketReason = `Lower admission probability (${classification.chance}%) - challenging but possible`;
        }
        
        // Store enhanced 3-dimension match data
        return {
          ...school,
          // 3-dimension match score (for display and sorting)
          matchScore: isNaN(threeDimMatch.weightedScore) ? 0 : threeDimMatch.weightedScore,
          averageScore: isNaN(threeDimMatch.averageScore) ? 0 : threeDimMatch.averageScore,
          letterGrade: threeDimMatch.letterGrade,
          // Enhanced 3-dimension breakdown (for detailed UI)
          threeDimensionMatch: threeDimMatch, // Full breakdown for UI
          admissionFit: threeDimMatch.admissionFit.score,
          majorFit: threeDimMatch.majorFit.score,
          financialFit: threeDimMatch.financialFit.score,
          // Enhanced dimension objects with confidence and reasons
          admissionFitDetail: threeDimMatch.admissionFit,
          majorFitDetail: threeDimMatch.majorFit,
          financialFitDetail: threeDimMatch.financialFit,
          // Deal-breakers and warnings
          dealBreakers: threeDimMatch.dealBreakers,
          warnings: threeDimMatch.warnings,
          // ORIGINAL classification for bucketing (safety/match/reach based on admission probability)
          category: classification.category, // Use original classification for bucket
          admissionProbability: classification.chance, // Use original admission probability
          classificationLabel: classification.label,
          // Bucket reason based on admission probability (not 3-dimension average)
          bucketReason: bucketReason,
          // Keep 3-dimension bucket info for reference (for detailed breakdown)
          threeDimBucketReason: threeDimMatch.bucketReason, // Keep for reference in detailed view
          bucketFactors: threeDimMatch.bucketFactors,
          weights: threeDimMatch.weights,
          // Legacy fields for backward compatibility
          outcomesFit: isNaN(threeDimMatch.financialFit.score) ? 0 : threeDimMatch.financialFit.score,
          programFit: isNaN(threeDimMatch.majorFit.score) ? 0 : threeDimMatch.majorFit.score
        };
      })
    );

    console.log('✅ Calculated match scores for all schools');

    // 📊 DATA QUALITY SUMMARY
    const withRealSAT = scoredSchools.filter(s => s.sat25 && s.sat75).length;
    const withRealGPA = scoredSchools.filter(s => s.gpa25 && s.gpa75).length;
    console.log('📊 MATCHING DATA SUMMARY:', {
      totalSchools: scoredSchools.length,
      schoolsWithRealSATData: withRealSAT,
      schoolsWithRealGPAData: withRealGPA,
      schoolsUsingEstimates: scoredSchools.length - withRealSAT,
      studentProfile: { gpa: matchingProfile.gpa, sat: matchingProfile.satScore }
    });

    // Sample 5 schools across different selectivity tiers
    const sampleSchools = [
      scoredSchools.find(s => s.name?.includes('Harvard')),
      scoredSchools.find(s => s.name?.includes('UCLA')),
      scoredSchools.find(s => s.name?.includes('Berkeley')),
      scoredSchools.find(s => (s.acceptanceRate || 0) > 50),
      scoredSchools.find(s => (s.acceptanceRate || 0) > 70)
    ].filter(Boolean);

    sampleSchools.forEach(s => {
      console.log(`🎯 ${s.name}:`, {
        acceptanceRate: s.acceptanceRate,
        category: s.category,
        admissionProb: s.admissionProbability,
        sat: `${s.sat25}-${s.sat75}`,
        gpa: `${s.gpa25}-${s.gpa75}`
      });
    });

    // ============================================
    // STEP 1.5: FILTER DEAL-BREAKERS
    // CRITICAL: Filter out schools where program is not offered
    // ============================================
    const schoolsWithoutDealBreakers = scoredSchools.filter(school => {
      // If program is not offered (deal-breaker), filter it out completely
      if (school.dealBreakers && school.dealBreakers.some(db => db.includes('Program not offered'))) {
        console.log(`🚫 Filtered out ${school.name} - Program not offered (deal-breaker)`);
        return false;
      }
      return true;
    });

    console.log(`✅ Filtered deal-breakers: ${scoredSchools.length} → ${schoolsWithoutDealBreakers.length} schools`);

    // ============================================
    // STEP 1.6: PROGRAM FIT FILTER
    // RELAXED: More lenient filtering to prevent over-filtering schools
    // CRITICAL FIX: Schools without strengths data are always shown
    // ============================================
    // RELAX PROGRAM FIT FILTER - Make it more lenient
    const relevantSchools = schoolsWithoutDealBreakers.filter(school => {
      // Skip filter if student hasn't selected a major
      if (!matchingProfile.major) {
        return true;
      }

      // ELITE SCHOOL BYPASS: Always show highly selective schools (< 15% acceptance)
      const acceptanceRate = school.acceptance_rate ?? school.acceptanceRate;
      const isEliteSchool =
        typeof acceptanceRate === 'number' && acceptanceRate > 0 && acceptanceRate < 15;

      if (isEliteSchool) {
        return true;
      }

      const programFit = calculateProgramFit(matchingProfile, school);
      const hasStrengthsData = school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0;

      // CRITICAL FIX: If school has no strengths data, ALWAYS show it (don't filter)
      // Many schools in database lack strengths data - we shouldn't penalize them
      if (!hasStrengthsData) {
        console.log(`✅ No strengths data - showing ${school.name} anyway (lenient filter)`);
        return true;
      }

      // Only filter if we have data AND fit is truly poor
      const MIN_THRESHOLD = 1; // Lowered from 2
      return programFit >= MIN_THRESHOLD;
    });

    console.log(`✅ Program fit filter: ${scoredSchools.length} → ${relevantSchools.length} schools (removed ${scoredSchools.length - relevantSchools.length} irrelevant schools)`);

    // ============================================
    // STEP 2: Bucketing done by original classifySchool function
    // Category (safety/match/reach) is based on admission probability
    // 3-dimension match score is used for display and sorting only
    // ============================================
    const classifiedSchools = relevantSchools; // Already classified in STEP 1 using original classifySchool

    console.log('✅ Schools bucketed using original admission probability algorithm');

    // ============================================
    // STEP 3: Sort by match score (best matches first)
    // ============================================
    const sortedSchools = classifiedSchools.sort((a, b) => b.matchScore - a.matchScore);

    // ============================================
    // STEP 4: Bucket schools by category
    // ============================================
    const categorized = {
      reach: sortedSchools.filter(s => s.category === 'reach'),
      match: sortedSchools.filter(s => s.category === 'match' || s.category === 'target'),
      safety: sortedSchools.filter(s => s.category === 'safety')
    };

    console.log('✅ Schools categorized using REAL ALGORITHMS:', {
      reach: categorized.reach.length,
      match: categorized.match.length,
      safety: categorized.safety.length,
      total: sortedSchools.length
    });

    // Log sample schools with their metrics
    if (categorized.reach.length > 0) {
      console.log('🎯 Sample reach school:', {
        name: categorized.reach[0].name,
        matchScore: categorized.reach[0].matchScore,
        admissionProbability: categorized.reach[0].admissionProbability
      });
    }
    if (categorized.match.length > 0) {
      console.log('⚡ Sample match school:', {
        name: categorized.match[0].name,
        matchScore: categorized.match[0].matchScore,
        admissionProbability: categorized.match[0].admissionProbability
      });
    }
    if (categorized.safety.length > 0) {
      console.log('✅ Sample safety school:', {
        name: categorized.safety[0].name,
        matchScore: categorized.safety[0].matchScore,
        admissionProbability: categorized.safety[0].admissionProbability
      });
    }

    // ============================================
    // STEP 5: Store full results (state filtering will happen in render)
    // ============================================

    // Store TOTAL counts for engagement card
    setTotalMatchedSchools({
      reach: categorized.reach.length,
      match: categorized.match.length,
      safety: categorized.safety.length
    });

    // Check if profile is enhanced (has ECAs, awards, or demographics)
    const profileEnhanced = checkProfileEnhancement(profile);
    setIsProfileEnhanced(profileEnhanced);

    // Store ALL schools - filtering and limiting will happen in render phase
    // This allows state tabs to work correctly with progressive enhancement
    setMatchedSchools(categorized);
    setMatchedScholarships(scholarships);
    console.log('🎉 SUCCESS: Real matching complete! Stored all schools for filtering.');
  };

  // ============================================
  // Unlock All Results (called when user clicks "Enhance Profile" or "Skip")
  // ============================================
  const unlockAllResults = () => {
    setShowLimitedResults(false);
    console.log('🔓 User unlocked all results');

    // Re-run matching to show all results
    // The useEffect will trigger when showLimitedResults changes
  };


  const handleAddToApplications = async (school) => {
    try {
      const gate = checkSchoolLimit(applications.length);
      if (!gate.allowed) {
        setShowUpgrade(true);
        return;
      }

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);

      if (isGuest) {
        // GUEST MODE: Save to localStorage
        console.log('💾 Guest mode - saving application to localStorage');
        console.log('🏫 School being added:', school.name, 'ID:', school.id);

        // Load existing applications
        const existingApps = StorageHelper.load('applications') || [];
        console.log('📦 Current applications in localStorage:', existingApps.length);
        console.log('📋 Application school IDs:', existingApps.map(app => `${app.school_name} (${app.school_id})`));

        // Normalize school.id for comparison (handle string/number mismatch)
        const schoolId = typeof school.id === 'string' && !isNaN(school.id) ? Number(school.id) : school.id;

        // Check if already added (with normalized ID comparison)
        if (existingApps.some(app => {
          const appSchoolId = typeof app.school_id === 'string' && !isNaN(app.school_id) ? Number(app.school_id) : app.school_id;
          return appSchoolId === schoolId;
        })) {
          console.warn(`⚠️ School ${school.name} (${school.id}) already exists in applications`);
          toast.error(`${school.name} is already in your applications!`, {
            duration: 2500,
          });
          return;
        }

        console.log('✅ School not in applications, proceeding to add');
        console.log(`📊 School classification: category="${school.category}", admissionProbability=${school.admissionProbability}`);

        // Create new application
        const newApp = {
          id: `app-${Date.now()}`,
          school_id: school.id,
          school_name: school.name,
          status: 'not_started',
          progress_percentage: 0,
          created_at: new Date().toISOString(),
          // Portfolio Balance fields
          category: school.category || 'match',
          admission_probability: school.admissionProbability || 50,
          // Store additional school data for display
          school: {
            id: school.id,
            name: school.name,
            city: school.city,
            state: school.state,
            acceptance_rate: school.acceptance_rate,
            tuition_in_state: school.tuition_in_state,
            category: school.category || 'match'
          }
        };

        // Save to localStorage
        const updated = [...existingApps, newApp];
        StorageHelper.save('applications', updated);

        console.log('✅ Application saved to localStorage');

        // Update local state
        setApplications(updated);
      } else {
        // AUTHENTICATED MODE: Save to database
        console.log('🔐 Authenticated mode - saving to database');

        await ApplicationsService.create({
          user_id: user.id,
          school_id: school.id,
          school_name: school.name,
          status: 'not_started',
          progress_percentage: 0,
          // Portfolio Balance fields
          category: school.category || 'match',
          admission_probability: school.admissionProbability || 50,
          // ML Foundation: Store match context for training
          match_score_at_add: school.matchScore || 0,
          classification_at_add: school.category || 'match',
          algorithm_version: 'v1.0-enhanced'
        });

        console.log('✅ Application saved to database');
      }

      // Remove from matched schools (both modes)
      // Use normalized ID comparison
      const normalizedSchoolId = typeof school.id === 'string' && !isNaN(school.id) ? Number(school.id) : school.id;

      // Log bucket counts before removal
      setMatchedSchools(prev => {
        const reachBefore = prev.reach.length;
        const matchBefore = prev.match.length;
        const safetyBefore = prev.safety.length;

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

        console.log(`🗑️  Bucket counts: Reach ${reachBefore}→${newState.reach.length}, Match ${matchBefore}→${newState.match.length}, Safety ${safetyBefore}→${newState.safety.length}`);

        return newState;
      });

      // Log activity for ML training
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
    
    // Log activity for ML training
    await logSchoolDetailViewed(
      user?.id,
      school.id,
      school.name,
      school.matchScore || 0,
      school.category || 'match'
    );
  };

  const handleCompareSchool = (school) => {
    // Navigate to comparison page with this school pre-selected
    navigate(`/schools/compare?schools=${school.id}`);
  };

  // Loading state
  if (loading) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Your College Matches</h1>
          <p className="text-white/70">Analyzing your profile and matching schools...</p>
        </div>
        <div className="glass rounded-xl p-12 text-center" data-testid="loading-state">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white/70 mx-auto mb-4"></div>
          <p className="text-white/70">Running matching algorithm...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Your College Matches</h1>
          <p className="text-white/70">Something went wrong</p>
        </div>
        <div className="glass rounded-xl p-12 text-center" data-testid="error-state">
          <div className="text-red-400 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-white mb-2">Error</h3>
          <p className="text-white/70 mb-4">{error}</p>
          <div className="flex flex-col md:flex-row gap-3 justify-center">
            <button
              onClick={() => loadDataAndMatch()}
              data-testid="error-retry"
              className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/profile-setup')}
              className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
            >
              Complete Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // RENDER PHASE: Apply state filter FIRST, then progressive enhancement limiting
  // ============================================

  // STEP 1: Filter schools by state based on stateFilter
  const filterSchoolsByState = (schools) => {
    if (!userProfile || !userProfile.state || stateFilter === 'all') {
      return schools;
    }

    const homeState = userProfile.state.toUpperCase();

    if (stateFilter === 'home') {
      return schools.filter(school => {
        // Check both state and state_code to handle inconsistencies
        // (e.g., Stanford has state="California" while Berkeley has state="CA")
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

  // Apply state filtering to ALL matched schools first
  const stateFilteredSchools = {
    reach: filterSchoolsByState(matchedSchools.reach),
    match: filterSchoolsByState(matchedSchools.match),
    safety: filterSchoolsByState(matchedSchools.safety)
  };

  console.log('🗺️ After state filtering:', {
    stateFilter,
    reach: stateFilteredSchools.reach.length,
    match: stateFilteredSchools.match.length,
    safety: stateFilteredSchools.safety.length,
    total: stateFilteredSchools.reach.length + stateFilteredSchools.match.length + stateFilteredSchools.safety.length
  });

  // STEP 2: Apply progressive enhancement limiting to state-filtered schools
  let displaySchools = stateFilteredSchools;

  if (!isProfileEnhanced && showLimitedResults) {
    console.log('📊 Limiting state-filtered results for initial view...');

    displaySchools = {
      reach: stateFilteredSchools.reach.slice(0, 15),    // Top 15 reach
      match: stateFilteredSchools.match.slice(0, 20),    // Top 20 match
      safety: stateFilteredSchools.safety.slice(0, 15)   // Top 15 safety
    };

    console.log('✅ Limited to:', {
      reach: displaySchools.reach.length,
      match: displaySchools.match.length,
      safety: displaySchools.safety.length,
      total: displaySchools.reach.length + displaySchools.match.length + displaySchools.safety.length
    });
  }

  // Final schools to display
  const filteredMatchedSchools = displaySchools;
  const totalMatches = filteredMatchedSchools.reach.length + filteredMatchedSchools.match.length + filteredMatchedSchools.safety.length;

  // STEP 3: Apply progressive enhancement limiting to scholarships
  let displayScholarships = matchedScholarships;

  if (!isProfileEnhanced && showLimitedResults && matchedScholarships.length > 5) {
    displayScholarships = matchedScholarships.slice(0, 5);
    console.log(`📚 Limiting scholarships: ${matchedScholarships.length} → ${displayScholarships.length}`);
  }

  return (
    <div className="fade-in space-y-6">
      <GuestModeBanner />
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="schools"
        currentCount={applications.length}
        limit={limits.schools}
      />

      {/* Refine Profile Banner - P1.11 */}
      <div className="glass rounded-xl p-4 md:p-6 border-2 border-purple-500/30 bg-gradient-to-r from-purple-500/10 to-pink-500/10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✨</span>
              <h3 className="text-lg md:text-xl font-bold text-white">Quick Match Results</h3>
            </div>
            <p className="text-white/70 text-sm md:text-base">
              Want better matches? Add your GPA, test scores, and activities to see more personalized results
            </p>
          </div>
          <button
            onClick={() => navigate('/profile-setup')}
            className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg whitespace-nowrap"
          >
            Refine Profile
          </button>
        </div>
      </div>

      {/* Page Header - Mobile Responsive */}
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 md:mb-4">Your College Matches</h1>
        <p className="text-base md:text-xl text-white/80 mb-3">
          Based on your profile, here are your personalized recommendations
        </p>
        <div>
          <span className="inline-block px-4 py-2 bg-white/10 rounded-full text-white font-medium text-sm md:text-base">
            🎯 {totalMatches} schools matched
          </span>
        </div>
      </div>

      {/* State Filter Tabs */}
      {userProfile && userProfile.state && (
        <div className="flex justify-center">
          <div className="glass rounded-lg p-1 inline-flex gap-1">
            <button
              onClick={() => setStateFilter('all')}
              data-testid="state-filter-all"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'all'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              All States
            </button>
            <button
              onClick={() => setStateFilter('home')}
              data-testid="state-filter-home"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'home'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              🏠 {userProfile.state} (Home)
            </button>
            <button
              onClick={() => setStateFilter('out-of-state')}
              data-testid="state-filter-out"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'out-of-state'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              🌎 Out of State
            </button>
          </div>
        </div>
      )}

      {/* No matches */}
      {totalMatches === 0 && (
        <div className="glass rounded-xl p-12 text-center" data-testid="empty-results">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Matches Found</h3>
          <p className="text-white/70 mb-6">
            Try adjusting your preferences or updating your profile
          </p>
          <button
            onClick={() => navigate('/profile-setup')}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
          >
            Update Profile
          </button>
        </div>
      )}

      {/* Show engagement card if results are limited */}
      {showLimitedResults && !isProfileEnhanced && (
        <EnhancementEngagementCard
          totalSchools={totalMatchedSchools}
          visibleSchools={{
            reach: filteredMatchedSchools.reach.length,
            match: filteredMatchedSchools.match.length,
            safety: filteredMatchedSchools.safety.length
          }}
          totalScholarships={matchedScholarships.length}
          visibleScholarships={displayScholarships.length}
          onEnhanceClick={() => {
            navigate('/profile-enhance'); // Navigate to enhanced profile (ECAs, exact scores, etc.)
          }}
        />
      )}

      {/* Match Schools Section */}
      {filteredMatchedSchools.match.length > 0 && (
        <SchoolSection
          title="🎯 Great Matches"
          description="Schools where you're a competitive applicant"
          schools={filteredMatchedSchools.match}
          showMore={showMoreMatch}
          setShowMore={setShowMoreMatch}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="yellow"
        />
      )}

      {/* Reach Schools Section */}
      {filteredMatchedSchools.reach.length > 0 && (
        <SchoolSection
          title="🚀 Reach Schools"
          description="Selective schools - worth the effort!"
          schools={filteredMatchedSchools.reach}
          showMore={showMoreReach}
          setShowMore={setShowMoreReach}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="red"
        />
      )}

      {/* Safety Schools Section */}
      {filteredMatchedSchools.safety.length > 0 && (
        <SchoolSection
          title="✅ Safety Schools"
          description="Strong likelihood of admission"
          schools={filteredMatchedSchools.safety}
          showMore={showMoreSafety}
          setShowMore={setShowMoreSafety}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="green"
        />
      )}

      {/* Bottom Actions */}
      {totalMatches > 0 && (
        <div className="mt-12 text-center space-x-4">
          <button
            onClick={() => navigate('/profile-setup')}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
          >
            Update Profile
          </button>
          <button
            onClick={() => navigate('/applications')}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            View Applications
          </button>
        </div>
      )}

      {/* School Detail Modal (from alpha) */}
      {selectedSchool && (
        <SchoolDetailModal
          school={selectedSchool}
          userProfile={userProfile}
          scholarships={scholarships}
          isOpen={!!selectedSchool}
          onClose={() => setSelectedSchool(null)}
        />
      )}
    </div>
  );
};

/**
 * School Section Component - P1.11 Mobile Responsive
 * Displays a category of schools (reach/match/safety)
 */
const SchoolSection = ({
  title,
  description,
  schools,
  showMore,
  setShowMore,
  onAddToApplications,
  onViewDetails,
  onCompare,
  userProfile,
  normalizedProfile,
  color
}) => {
  // Use normalized profile for consistent major access
  const studentMajor = normalizedProfile?.major;

  const displayCount = showMore ? schools.length : Math.min(3, schools.length);
  const displayedSchools = schools.slice(0, displayCount);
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

  const colorClasses = {
    red: 'border-red-500/30 bg-red-500/5',
    yellow: 'border-yellow-500/30 bg-yellow-500/5',
    green: 'border-green-500/30 bg-green-500/5'
  };

  return (
    <div className={`glass rounded-xl p-4 md:p-6 mb-6 border ${colorClasses[color]}`}>
      <div className="mb-4 md:mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-white mb-2">{title}</h2>
        <p className="text-white/70 text-sm md:text-base">{description}</p>
        <p className="text-white/50 text-xs md:text-sm mt-1">{schools.length} schools</p>
      </div>

      {/* Mobile: 1 column, Tablet: 2 columns, Desktop: 3 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {displayedSchools.map((school) => {
          const schoolId = String(school.id || school.name);
          const cached = earningsMap.get(schoolId);
          return (
            <SchoolCard
              key={schoolId}
              school={school}
              userProfile={userProfile}
              onAddToApplications={onAddToApplications}
              onViewDetails={onViewDetails}
              onCompare={onCompare}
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

      {schools.length > 3 && (
        <div className="mt-4 md:mt-6 text-center">
          <button
            onClick={() => setShowMore(!showMore)}
            className="w-full md:w-auto px-6 py-2.5 md:py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm md:text-base font-medium"
          >
            {showMore ? '👆 Show Less' : `👇 Show ${schools.length - 3} More`}
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * School Card Component - P1.11 Enhanced
 * Individual school display with scholarship info and mobile-responsive design
 */
const SchoolCard = ({
  school,
  userProfile,
  onAddToApplications,
  onViewDetails,
  onCompare,
  studentMajor,
  prefetchedEarnings
}) => {
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    setAdding(true);
    await onAddToApplications(school);
    setAdding(false);
  };

  // Helper function: Get residency-aware tuition display
  const getTuitionDisplay = () => {
    // Return null if no tuition data
    if (!school.tuition_in_state && !school.tuition_out_state) {
      return null;
    }

    // Determine residency
    const userHomeState = userProfile?.state?.toUpperCase();
    const schoolState = school.state?.toUpperCase();
    const isInState = userHomeState && schoolState && userHomeState === schoolState;

    // Select tuition and label
    let tuition = null;
    let label = 'Tuition';
    let badge = null;

    if (isInState && school.tuition_in_state) {
      tuition = school.tuition_in_state;
      label = 'In-State Tuition';
      badge = <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded">In-State</span>;
    } else if (!isInState && school.tuition_out_state) {
      tuition = school.tuition_out_state;
      label = 'Out-of-State Tuition';
      badge = <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-orange-500/20 text-orange-300 rounded">Out-of-State</span>;
    } else {
      // Fallback: use whatever is available
      tuition = school.tuition_in_state || school.tuition_out_state;
    }

    if (!tuition) return null;

    return (
      <div className="flex justify-between items-center text-white/60">
        <span className="flex items-center gap-1">
          {label}
          {badge}
        </span>
        <span className="font-medium text-white/90">${(tuition / 1000).toFixed(0)}K/year</span>
      </div>
    );
  };

  const getCategoryColor = () => {
    switch (school.category) {
      case 'reach': return 'bg-red-500/20 text-red-200 border-red-500/30';
      case 'match':
      case 'target': return 'bg-yellow-500/20 text-yellow-200 border-yellow-500/30';
      case 'safety': return 'bg-green-500/20 text-green-200 border-green-500/30';
      default: return 'bg-gray-500/20 text-gray-200 border-gray-500/30';
    }
  };

  const getCategoryIcon = () => {
    switch (school.category) {
      case 'reach': return '🎯';
      case 'match':
      case 'target': return '⚡';
      case 'safety': return '✅';
      default: return '📌';
    }
  };

  const formatCategory = (cat) => {
    if (cat === 'target') return 'Match';
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  };

  // P1.11: Estimate potential scholarship based on school and admission probability
  const estimateScholarship = () => {
    if (!school.tuition_in_state) return null;

    // Higher admission probability = more likely to get merit aid
    const admissionProb = school.admissionProbability || 50;
    let scholarshipPercent = 0;

    if (admissionProb > 80) {
      scholarshipPercent = 0.3 + Math.random() * 0.2; // 30-50%
    } else if (admissionProb > 60) {
      scholarshipPercent = 0.2 + Math.random() * 0.15; // 20-35%
    } else if (admissionProb > 40) {
      scholarshipPercent = 0.1 + Math.random() * 0.1; // 10-20%
    } else {
      scholarshipPercent = 0.05 + Math.random() * 0.1; // 5-15%
    }

    const scholarshipAmount = Math.round(school.tuition_in_state * scholarshipPercent);
    return scholarshipAmount;
  };

  const scholarshipEstimate = estimateScholarship();

  const resolvedMajor =
    studentMajor ||
    (Array.isArray(userProfile?.major) ? userProfile.major[0] : userProfile?.major) ||
    (Array.isArray(userProfile?.intendedMajors) ? userProfile.intendedMajors[0] : userProfile?.intendedMajors) ||
    (Array.isArray(userProfile?.intended_majors) ? userProfile.intended_majors[0] : userProfile?.intended_majors);

  const rawScorecardId =
    school.college_scorecard_id ||
    school.scorecard_id ||
    (typeof school.id === 'string' && school.id.startsWith('school-')
      ? school.id.replace('school-', '')
      : '');

  const shouldFetchEarnings = !prefetchedEarnings && !!resolvedMajor && !!rawScorecardId;
  const schoolId = String(school.id || school.name);

  const { earnings, isLoading: earningsLoading } = useSchoolEarnings(
    shouldFetchEarnings ? schoolId : undefined,
    shouldFetchEarnings ? rawScorecardId : undefined,
    shouldFetchEarnings ? resolvedMajor : undefined
  );

  const displayEarnings =
    prefetchedEarnings ||
    (earnings
      ? {
          medianEarnings1yr: earnings.medianEarnings1yr,
          medianEarnings4yr: earnings.medianEarnings4yr,
          medianEarnings5yr: earnings.medianEarnings5yr,
          isLoading: earningsLoading,
        }
      : null);

  const earningsValue =
    displayEarnings?.medianEarnings5yr ||
    displayEarnings?.medianEarnings4yr ||
    displayEarnings?.medianEarnings1yr;
  const earningsIsLoading = displayEarnings?.isLoading ?? earningsLoading;

  const acceptanceRate =
    school.acceptance_rate ?? school.acceptanceRate ?? school.ar ?? null;
  const admissionChance = Math.round(school.admissionProbability || 0);

  return (
    <div
      data-testid="school-card"
      className="bg-white/5 rounded-xl p-4 md:p-5 hover:bg-white/10 transition-all hover:scale-105 duration-200 border border-white/10"
    >
      {/* School Name & Location */}
      <div className="mb-3">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="text-base md:text-lg font-semibold text-white line-clamp-2 flex-1">{school.name}</h3>
          {/* School Type Badge */}
          {school.type && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
              school.type === 'public'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : school.type === 'private'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
            }`}>
              {school.type}
            </span>
          )}
        </div>
        <p className="text-white/60 text-xs md:text-sm flex items-center gap-1">
          <span>📍</span>
          {school.city}, {school.state}
        </p>
      </div>

      {/* Admission Chance Badge - Prominent (from alpha) */}
      {school.admissionProbability && (
        <div className="mb-3">
          <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-green-500 text-white rounded-lg font-semibold text-sm md:text-base shadow-lg">
            <span>🎯</span>
            <span>{school.admissionProbability}% Admission Chance</span>
          </div>
        </div>
      )}

      {/* Earnings Badge */}
      {resolvedMajor ? (
        <div className="mb-3">
          {earningsIsLoading ? (
            <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/20 rounded-lg animate-pulse">
              <div className="h-4 w-16 bg-white/30 rounded"></div>
            </div>
          ) : earningsValue ? (
            <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg font-semibold text-sm md:text-base shadow-lg">
              <span>💰</span>
              <span>${Math.round(earningsValue / 1000)}K {resolvedMajor}</span>
            </div>
          ) : (
            <div
              title="Program earnings data not available for this school"
              className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/10 text-white/60 rounded-lg text-sm font-medium border border-white/20"
            >
              Earnings data unavailable
            </div>
          )}
        </div>
      ) : (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => window.location.href = '/profile-enhance'}
            className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/10 text-white/60 rounded-lg text-sm font-medium border border-white/20 hover:text-white/80 hover:border-white/40 transition-colors"
          >
            Set major for earnings
          </button>
        </div>
      )}

      {/* Category Badge - Enhanced (from alpha) */}
      <div className="mb-3">
        <span className={`inline-flex items-center gap-1.5 px-3 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold border-2 ${getCategoryColor()}`}>
          <span className="text-base md:text-lg">{getCategoryIcon()}</span>
          <span>{formatCategory(school.category)}</span>
        </span>
      </div>

      {/* Key Stats */}
      <div className="mb-3 space-y-2 text-xs md:text-sm">
        {school.acceptance_rate !== null && school.acceptance_rate !== undefined && (
          <div className="flex justify-between text-white/60">
            <span>Acceptance:</span>
            <span className="font-medium text-white/90">{school.acceptance_rate.toFixed(1)}%</span>
          </div>
        )}
        {getTuitionDisplay()}

        {/* P1.11: Scholarship Estimate */}
        {scholarshipEstimate && (
          <div className="flex justify-between items-center bg-green-500/10 rounded-lg px-2 py-1.5 border border-green-500/20">
            <span className="flex items-center gap-1 text-green-200 font-medium">
              <span>🎓</span>
              <span>Est. Scholarship:</span>
            </span>
            <span className="font-bold text-green-300">${(scholarshipEstimate / 1000).toFixed(0)}K</span>
          </div>
        )}
      </div>

      {/* Metrics Line */}
      <div className="mt-2 text-[11px] sm:text-xs text-white/70 flex items-center gap-2 flex-wrap">
        <span>📈</span>
        <span>
          AR {acceptanceRate ?? '?'}% · GPA pct ? · SAT pct ? · Chance {admissionChance}%
          {resolvedMajor && earningsIsLoading && (
            <>
              {' '}
              · <span className="animate-pulse">Loading earnings...</span>
            </>
          )}
          {resolvedMajor && !earningsIsLoading && earningsValue && (
            <>
              {' '}
              · <span className="text-green-400">{resolvedMajor}: ${Math.round(earningsValue / 1000)}K</span>
            </>
          )}
        </span>
      </div>

      {/* Enhanced 3-Dimension Match Score with Explainability */}
      {school.threeDimensionMatch && (
        <div className="mb-4">
          {/* Overall Score */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/70 text-xs">Match Score (Weighted)</span>
            <div className="flex items-center gap-2">
              {school.letterGrade && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  school.letterGrade.startsWith('A') ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  school.letterGrade.startsWith('B') ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  school.letterGrade.startsWith('C') ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                  'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {school.letterGrade}
                </span>
              )}
              <span className="text-white font-bold text-sm">{isNaN(school.matchScore) ? '0' : school.matchScore}%</span>
            </div>
          </div>
          
          {/* Weighted Score Bar */}
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${isNaN(school.matchScore) ? 0 : Math.max(0, Math.min(100, school.matchScore))}%` }}
            ></div>
          </div>

          {/* Deal-Breakers (Critical Issues) */}
          {school.dealBreakers && school.dealBreakers.length > 0 && (
            <div className="mb-3 p-2 rounded-lg text-xs bg-red-500/20 border border-red-500/40">
              <div className="flex items-start gap-2">
                <span className="text-base">🚫</span>
                <div>
                  <div className="font-medium text-red-200 mb-1">Deal-Breakers</div>
                  <ul className="text-red-300 space-y-1">
                    {school.dealBreakers.map((breaker, idx) => (
                      <li key={idx}>• {breaker}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Warnings (Non-Critical Issues) */}
          {school.warnings && school.warnings.length > 0 && (
            <div className="mb-3 p-2 rounded-lg text-xs bg-yellow-500/10 border border-yellow-500/20">
              <div className="flex items-start gap-2">
                <span className="text-base">⚠️</span>
                <div>
                  <div className="font-medium text-yellow-200 mb-1">Warnings</div>
                  <ul className="text-yellow-300 space-y-1">
                    {school.warnings.map((warning, idx) => (
                      <li key={idx}>• {warning}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Bucket Explanation */}
          {school.bucketReason && (
            <div className={`mb-3 p-2 rounded-lg text-xs ${
              school.category === 'safety' ? 'bg-green-500/10 border border-green-500/20' :
              school.category === 'match' ? 'bg-yellow-500/10 border border-yellow-500/20' :
              'bg-red-500/10 border border-red-500/20'
            }`}>
              <div className="flex items-start gap-2">
                <span className="text-base">{school.category === 'safety' ? '✅' : school.category === 'match' ? '🎯' : '🚀'}</span>
                <div>
                  <div className="font-medium text-white mb-1">
                    {school.category === 'safety' ? 'Safety' : school.category === 'match' ? 'Match' : 'Reach'}
                  </div>
                  <div className="text-white/70">{school.bucketReason}</div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced 3-Dimension Breakdown */}
          <details className="mt-2">
            <summary className="text-white/60 hover:text-white text-xs cursor-pointer flex items-center gap-1 mb-2">
              <span>📊</span>
              <span>View Enhanced 3-Dimension Breakdown</span>
            </summary>
            
            <div className="mt-3 space-y-3 pt-2 border-t border-white/10">
              {/* Admission Fit */}
              {school.admissionFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">🎯</span>
                      <span className="text-white/70 text-xs">Admission Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.admissionFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.admissionFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.admissionFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${isNaN(school.admissionFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.admissionFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.admissionFitDetail.score) ? '0' : school.admissionFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.admissionFitDetail.reason}</div>
                  {school.admissionFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.admissionFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Major Fit */}
              {school.majorFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">📚</span>
                      <span className="text-white/70 text-xs">Major Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.majorFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.majorFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.majorFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 transition-all"
                          style={{ width: `${isNaN(school.majorFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.majorFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.majorFitDetail.score) ? '0' : school.majorFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.majorFitDetail.reason}</div>
                  {school.majorFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.majorFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Financial Fit */}
              {school.financialFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">💰</span>
                      <span className="text-white/70 text-xs">Financial Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.financialFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.financialFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.financialFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{ width: `${isNaN(school.financialFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.financialFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.financialFitDetail.score) ? '0' : school.financialFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.financialFitDetail.reason}</div>
                  {school.financialFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.financialFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Score Calculation */}
              <div className="pt-2 mt-2 border-t border-white/10 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-white/90 text-xs font-medium">Weighted Score</span>
                  <span className="text-white text-xs font-bold">
                    {isNaN(school.matchScore) ? '0' : school.matchScore}%
                  </span>
                </div>
                {school.weights && (
                  <div className="text-white/60 text-[10px]">
                    ({Math.round(school.weights.admission * 100)}% × Admission) + ({Math.round(school.weights.major * 100)}% × Major) + ({Math.round(school.weights.financial * 100)}% × Financial)
                  </div>
                )}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-white/70 text-xs">Average Score</span>
                  <span className="text-white/70 text-xs">
                    {isNaN(school.averageScore) ? '0' : school.averageScore}%
                  </span>
                </div>
              </div>
            </div>
          </details>
        </div>
      )}

      {/* Fallback: Show legacy match score if 3-dimension data not available */}
      {!school.threeDimensionMatch && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-white/70 text-xs">Match Score</span>
            <div className="flex items-center gap-2">
              {school.letterGrade && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  school.letterGrade.startsWith('A') ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  school.letterGrade.startsWith('B') ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  school.letterGrade.startsWith('C') ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                  'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {school.letterGrade}
                </span>
              )}
              <span className="text-white font-bold text-sm">{school.matchScore || 0}%</span>
            </div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${school.matchScore || 0}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        <button
          onClick={handleAdd}
          disabled={adding}
          data-testid="add-to-applications"
          className="w-full py-2.5 md:py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg text-xs md:text-sm font-medium transition-all disabled:opacity-50 shadow-lg"
        >
          {adding ? '⏳ Adding...' : '+ Add to Apps'}
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => onViewDetails(school)}
            data-testid="view-details"
            className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs md:text-sm transition-colors"
          >
            Details
          </button>
          <button
            onClick={() => onCompare ? onCompare(school) : null}
            className="flex-1 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 rounded-lg text-xs md:text-sm transition-colors border border-purple-500/30"
          >
            Compare
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * School Detail Modal Component (Gen Alpha Optimized)
 * Shows detailed school information with:
 * - Your Position (SAT/GPA percentiles)
 * - Overall Assessment
 * - Real Scholarship Matches (3-tier system)
 *
 * Design: Mobile-first, swipeable cards, visual tags, TikTok/Instagram style
 */
const SchoolDetailModal = ({ school, userProfile, scholarships, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('scholarships'); // 'scholarships' | 'stats' | 'timeline'

  // Calculate percentile position
  const calculatePercentile = (value, min, max) => {
    if (!value || !min || !max) return null;
    const range = max - min;
    const position = value - min;
    return Math.round((position / range) * 100);
  };

  const satPercentile = userProfile?.sat_score ?
    calculatePercentile(userProfile.sat_score, school.sat_25th, school.sat_75th) : null;

  const gpaPercentile = userProfile?.gpa ?
    calculatePercentile(userProfile.gpa, school.gpa_25th || 3.0, school.gpa_75th || 4.0) : null;

  // Calculate overall assessment
  const getAssessment = () => {
    const admissionProb = school.admissionProbability || 0;
    if (admissionProb >= 70) return { label: 'Strong - Competitive candidate', color: 'text-green-400', icon: '✅' };
    if (admissionProb >= 40) return { label: 'Moderate - Solid chance', color: 'text-yellow-400', icon: '⚡' };
    return { label: 'Reach - Challenging admission', color: 'text-red-400', icon: '🎯' };
  };

  const assessment = getAssessment();

  // REAL Scholarship Matching (3-Tier System) - Using ScholarshipMatchingService
  const getScholarshipEstimates = () => {
    // If no scholarships or userProfile, return empty arrays
    if (!scholarships || scholarships.length === 0 || !userProfile) {
      return { likelyAid: [], priorityApps: [], reachOpps: [] };
    }

    try {
      console.log('🎯 Running scholarship matching with', scholarships.length, 'scholarships');

      // Convert userProfile to StudentProfile format expected by matching service
      const studentProfile = {
        gpa: userProfile.gpa || 0,
        sat_score: userProfile.sat_score || null,
        act_score: userProfile.act_score || null,
        family_income: userProfile.family_income || null,
        state: userProfile.state || null,
        grade_level: userProfile.grade || userProfile.grade_level || null,
        interests: userProfile.interests || [],
        demographics: userProfile.demographics || {}
      };

      // CRITICAL FIX: Filter scholarships applicable to THIS school first
      const schoolState = school.state_code || school.state;
      const schoolName = school.name.toLowerCase();

      const applicableScholarships = scholarships.filter(scholarship => {
        // SCHOOL-SPECIFIC scholarships: Only show if the scholarship name contains the school name
        if (scholarship.scholarship_type === 'school-specific' || scholarship.type === 'school-specific') {
          // Extract school name from scholarship name (e.g., "UC Berkeley Regents Scholarship" → "UC Berkeley")
          const scholarshipName = scholarship.name.toLowerCase();

          // Check if scholarship name contains any part of the school name
          // This handles cases like "University of California, Berkeley" vs "UC Berkeley"
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));

          if (!isMatch) {
            return false; // Don't show UC Berkeley scholarships for Grove City College
          }
        }

        // STATE scholarships: Only apply to schools IN THAT STATE
        if (scholarship.scholarship_type === 'state' || scholarship.type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states ||
                                   scholarship.eligibility?.states ||
                                   [];

          // If scholarship has state restrictions, check if school is in that state
          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }

          // If state scholarship has no state data, skip it (data quality issue)
          return false;
        }

        // Federal/national/institutional scholarships apply to all schools
        return true;
      });

      console.log(`✅ Filtered to ${applicableScholarships.length} scholarships applicable to ${school.name} (${schoolState})`);

      // Run matching algorithm with filtered scholarships
      const matched = ScholarshipMatchingService.matchToProfile(studentProfile, applicableScholarships);

      console.log('✅ Scholarship matching complete:', {
        likelyAid: matched.likelyAid.items.length,
        priority: matched.priorityApplications.items.length,
        reach: matched.reachOpportunities.items.length
      });

      // Transform to UI format
      const transformMatch = (match) => ({
        name: match.scholarship.name,
        amount: match.estimatedAward,
        type: match.tags[0] || (match.tier === 'likely' ? 'AUTO-QUALIFY ✅' : match.tier === 'priority' ? 'PRIORITY' : 'REACH'),
        hours: match.estimatedHours,
        action: match.scholarship.requirements?.summary || 'View requirements',
        deadline: match.scholarship.deadline ? new Date(match.scholarship.deadline).toLocaleDateString() : 'Rolling',
        tier: match.tier,
        color: match.tier === 'likely' ? 'green' : match.tier === 'priority' ? 'yellow' : 'purple',
        tags: match.tags,
        winProbability: match.winProbability
      });

      return {
        likelyAid: matched.likelyAid.items.map(transformMatch),
        priorityApps: matched.priorityApplications.items.map(transformMatch),
        reachOpps: matched.reachOpportunities.items.map(transformMatch)
      };
    } catch (error) {
      console.error('❌ Error in scholarship matching:', error);
      // Fallback to empty arrays
      return { likelyAid: [], priorityApps: [], reachOpps: [] };
    }
  };

  const { likelyAid, priorityApps, reachOpps } = getScholarshipEstimates();

  // Calculate total likely aid
  const totalLikelyAid = likelyAid.reduce((sum, s) => sum + s.amount, 0);
  const totalPriorityPotential = priorityApps.reduce((sum, s) => sum + s.amount, 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} closeOnBackdrop={false} showCloseButton={true}>
      <div className="relative">
        {/* Header - Sticky */}
        <div className="sticky top-0 bg-gradient-to-b from-purple-900/95 to-transparent pb-4 mb-4 z-10 pr-8">
          <h2 className="text-xl md:text-2xl font-bold text-white mb-1">{school.name}</h2>
          <p className="text-white/60 text-sm flex items-center gap-2">
            <span>📍</span>
            {school.city}, {school.state}
          </p>

          {/* Admission Chance - Prominent */}
          {school.admissionProbability && (
            <div className="mt-3">
              <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 bg-green-500 text-white rounded-full font-bold text-sm md:text-base shadow-lg animate-pulse">
                <span className="text-lg">🎯</span>
                <span>{school.admissionProbability}% Admission Chance</span>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation - Gen Alpha Style */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('scholarships')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'scholarships'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            💰 Money
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'stats'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            📊 Your Stats
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'timeline'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            ⏰ Timeline
          </button>
        </div>

        {/* SCHOLARSHIPS TAB - Gen Alpha 3-Tier System */}
        {activeTab === 'scholarships' && (
          <div className="space-y-6">
            {/* Summary Card - Big Numbers */}
            {totalLikelyAid > 0 && (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-2 border-green-500/40">
                <div className="text-center">
                  <div className="text-4xl font-black text-white mb-2">
                    ${(totalLikelyAid / 1000).toFixed(1)}K
                  </div>
                  <div className="text-green-300 font-bold text-sm">Likely Aid (Auto-Qualify)</div>
                  <div className="text-white/60 text-xs mt-1">Complete FAFSA to unlock</div>
                </div>
              </div>
            )}

            {/* TIER 1: Likely Aid - Green Cards */}
            {likelyAid.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  <span>You'll Likely Get</span>
                </h3>
                <div className="space-y-3">
                  {likelyAid.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-green-500/10 to-green-500/5 border border-green-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-black rounded-full">{s.type}</span>
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-2 text-xs text-white/50">
                            <span>⏰ {s.deadline}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-green-400">${(s.amount / 1000).toFixed(1)}K</div>
                          <div className="text-xs text-green-300 font-medium">per year</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TIER 2: Priority Apps - Yellow Cards with Tags */}
            {priorityApps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">🎯</span>
                  <span>Worth Applying For</span>
                </h3>
                <div className="space-y-3">
                  {priorityApps.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            {s.tags && s.tags.map((tag, i) => (
                              <span key={i} className="px-2 py-0.5 bg-yellow-500/20 text-yellow-300 text-xs font-bold rounded-full border border-yellow-500/40">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <span>⏱️ ~{s.hours}hrs</span>
                            <span>•</span>
                            <span>⏰ {s.deadline}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-yellow-400">${(s.amount / 1000).toFixed(1)}K</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TIER 3: Reach - Purple Cards */}
            {reachOpps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">🚀</span>
                  <span>Reach Opportunities</span>
                </h3>
                <div className="space-y-3">
                  {reachOpps.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            {s.tags && s.tags.map((tag, i) => (
                              <span key={i} className="px-2 py-0.5 bg-purple-500/20 text-purple-300 text-xs font-bold rounded-full border border-purple-500/40">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <span>⏱️ ~{s.hours}hrs</span>
                            <span>•</span>
                            <span>⏰ {s.deadline}</span>
                            <span>•</span>
                            <span className="text-purple-300">Competitive</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-purple-400">${(s.amount / 1000).toFixed(1)}K</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {likelyAid.length === 0 && priorityApps.length === 0 && reachOpps.length === 0 && (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">💡</div>
                <p className="text-white/70 text-sm">Complete your profile to see personalized scholarship matches</p>
              </div>
            )}
          </div>
        )}

        {/* STATS TAB - Your Position */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* Overall Assessment */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30">
              <h3 className="text-sm font-bold text-white/70 mb-2">Overall Assessment</h3>
              <div className={`flex items-center gap-2 ${assessment.color} text-lg font-bold`}>
                <span className="text-2xl">{assessment.icon}</span>
                <span>{assessment.label}</span>
              </div>
            </div>

            {/* SAT Percentile */}
            {userProfile?.sat_score && school.sat_25th && school.sat_75th && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-white font-bold">SAT Score</span>
                  <span className="text-white/70 text-sm">{userProfile.sat_score} vs {school.sat_25th}-{school.sat_75th}</span>
                </div>
                <div className="h-4 bg-white/10 rounded-full relative overflow-hidden mb-2">
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '25%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '50%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '75%' }} />
                  {satPercentile && (
                    <div
                      className="absolute h-full w-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full shadow-lg"
                      style={{ left: `${Math.max(0, Math.min(100, satPercentile))}%` }}
                    />
                  )}
                </div>
                {satPercentile && satPercentile >= 75 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-500/20 text-green-300 rounded-full text-xs font-bold">
                    <span>✅</span>
                    <span>Above 75th percentile</span>
                  </div>
                )}
                {satPercentile && satPercentile >= 25 && satPercentile < 75 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500/20 text-yellow-300 rounded-full text-xs font-bold">
                    <span>⚡</span>
                    <span>Within typical range</span>
                  </div>
                )}
              </div>
            )}

            {/* GPA */}
            {userProfile?.gpa && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-white font-bold">GPA</span>
                  <span className="text-white/70 text-sm">{userProfile.gpa.toFixed(2)}</span>
                </div>
                <div className="h-4 bg-white/10 rounded-full relative overflow-hidden">
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '25%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '50%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '75%' }} />
                  {gpaPercentile && (
                    <div
                      className="absolute h-full w-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full shadow-lg"
                      style={{ left: `${Math.max(0, Math.min(100, gpaPercentile))}%` }}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TIMELINE TAB */}
        {activeTab === 'timeline' && (
          <div className="space-y-4">
            <div className="text-center py-8">
              <div className="text-5xl mb-3">📅</div>
              <p className="text-white/70 text-sm">Scholarship application timeline coming soon!</p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ResultsPage;
