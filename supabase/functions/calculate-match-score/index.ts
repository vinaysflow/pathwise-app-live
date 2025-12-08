/**
 * Supabase Edge Function: Calculate Match Score
 *
 * This function implements the EXACT SAME matching algorithm as the frontend
 * to protect our proprietary "secret sauce" business logic.
 *
 * IMPORTANT: This must stay in sync with frontend algorithms during dual-mode operation.
 *
 * Deploy with:
 * supabase functions deploy calculate-match-score
 *
 * Environment Variables:
 * - SUPABASE_URL: Auto-provided by Supabase
 * - SUPABASE_ANON_KEY: Auto-provided by Supabase
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0';

// ============================================================================
// TYPES
// ============================================================================

interface StudentProfile {
  satScore?: number;
  actScore?: number;
  gpa?: number;
  major?: string | string[];
  homeState?: string;
  budget?: number | string;
  familyIncome?: string;
  activities?: string[];
  preferences?: {
    campusSize?: string;
    campusSetting?: string;
    climate?: string;
  };
  careerEarningsGoal?: number;
}

interface School {
  id: string;
  name: string;
  sat_25th?: number;
  sat_75th?: number;
  sat25?: number;
  sat75?: number;
  gpa_25?: number;
  gpa_75?: number;
  gpa25?: number;
  gpa75?: number;
  acceptance_rate?: number;
  ar?: number;
  acceptanceRate?: number;
  tuition_in_state?: number;
  tuition_out_state?: number;
  tuitionInState?: number;
  tuitionOutState?: number;
  average_net_price?: number;
  averageNetPrice?: number;
  averageNetPriceByIncome?: Record<string, number>;
  state_code?: string;
  stateCode?: string;
  type?: string;
  strengths?: string[] | Record<string, string>;
  enrollment?: number;
  campus_setting?: string;
  campusSetting?: string;
  careerOutcomes?: {
    medianStartingSalary?: number;
    employmentRate?: number;
  };
}

interface MatchScoreRequest {
  student: StudentProfile;
  school: School;
}

interface MatchScoreResponse {
  totalScore: number;
  breakdown: {
    academicFit: number;
    financialFit: number;
    programFit: number;
    outcomesFit: number;
    campusFit: number;
    activityFit: number;
  };
}

// ============================================================================
// ACADEMIC FIT SCORING (mirrors academicFit.ts exactly)
// ============================================================================

const ACADEMIC_FIT_CONFIG = {
  SAT_MAX_POINTS: 15,
  GPA_MAX_POINTS: 10,
  ADMISSION_PROBABILITY_MAX_POINTS: 5,
  SAT_EXCELLENT_THRESHOLD: 50,
  SAT_GOOD_THRESHOLD: 100,
  SAT_FAIR_THRESHOLD: 200,
  SAT_EXCELLENT_POINTS: 15,
  SAT_GOOD_POINTS: 12,
  SAT_FAIR_POINTS: 8,
  SAT_POOR_POINTS: 4,
  GPA_EXCELLENT_THRESHOLD: 0.1,
  GPA_GOOD_THRESHOLD: 0.2,
  GPA_FAIR_THRESHOLD: 0.3,
  GPA_EXCELLENT_POINTS: 10,
  GPA_GOOD_POINTS: 8,
  GPA_FAIR_POINTS: 5,
  GPA_POOR_POINTS: 2,
  ADMISSION_HIGH_THRESHOLD: 0.8,
  ADMISSION_MEDIUM_THRESHOLD: 0.6,
  ADMISSION_LOW_THRESHOLD: 0.4,
  ADMISSION_HIGH_POINTS: 5,
  ADMISSION_MEDIUM_POINTS: 3,
  ADMISSION_LOW_POINTS: 1,
};

function calculateAcademicFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;
    let hasTestScore = false;

    // Normalize field names
    const sat25 = school.sat25 || school.sat_25th;
    const sat75 = school.sat75 || school.sat_75th;
    const gpa25 = school.gpa25 || school.gpa_25;
    const gpa75 = school.gpa75 || school.gpa_75;

    // SAT/ACT score matching (15 points)
    if (student.satScore && sat25 && sat75) {
      hasTestScore = true;
      const satMid = (sat25 + sat75) / 2;

      if (student.satScore > sat75) {
        score += ACADEMIC_FIT_CONFIG.SAT_GOOD_POINTS; // Safety school
      } else {
        const scoreDiff = Math.abs(student.satScore - satMid);

        if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_EXCELLENT_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_EXCELLENT_POINTS;
        } else if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_GOOD_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_GOOD_POINTS;
        } else if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_FAIR_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_FAIR_POINTS;
        } else {
          score += ACADEMIC_FIT_CONFIG.SAT_POOR_POINTS;
        }
      }
    }

    // GPA matching (10 points normally, 25 points if test-optional)
    if (student.gpa && gpa25 && gpa75) {
      const gpaMid = (gpa25 + gpa75) / 2;
      const gpaWeight = hasTestScore ? 1 : 2.5;

      if (student.gpa > gpa75) {
        score += ACADEMIC_FIT_CONFIG.GPA_GOOD_POINTS * gpaWeight;
      } else {
        const gpaDiff = Math.abs(student.gpa - gpaMid);

        if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_EXCELLENT_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_EXCELLENT_POINTS * gpaWeight;
        } else if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_GOOD_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_GOOD_POINTS * gpaWeight;
        } else if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_FAIR_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_FAIR_POINTS * gpaWeight;
        } else {
          score += ACADEMIC_FIT_CONFIG.GPA_POOR_POINTS * gpaWeight;
        }
      }
    }

    // Admission probability (5 points)
    const acceptanceRate = school.ar || school.acceptanceRate || school.acceptance_rate;
    if (acceptanceRate) {
      const admissionRate = acceptanceRate / 100;

      if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_HIGH_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_HIGH_POINTS;
      } else if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_MEDIUM_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_MEDIUM_POINTS;
      } else if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_LOW_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_LOW_POINTS;
      }
    }

    return Math.min(30, score);
  } catch (error) {
    console.error('Error in calculateAcademicFit:', error);
    return 0;
  }
}

// ============================================================================
// FINANCIAL FIT SCORING (mirrors financialFit.ts)
// ============================================================================

const FINANCIAL_FIT_CONFIG = {
  AFFORDABILITY_MAX_POINTS: 15,
  DEBT_RATIO_MAX_POINTS: 5,
  IN_STATE_BONUS_POINTS: 5,
  AFFORDABILITY_EXCELLENT_THRESHOLD: 1.2,
  AFFORDABILITY_GOOD_THRESHOLD: 1.0,
  AFFORDABILITY_FAIR_THRESHOLD: 0.8,
  AFFORDABILITY_EXCELLENT_POINTS: 15,
  AFFORDABILITY_GOOD_POINTS: 12,
  AFFORDABILITY_FAIR_POINTS: 8,
  AFFORDABILITY_POOR_POINTS: 4,
};

function parseBudget(budget: number | string | undefined): number {
  if (!budget) return 0;
  if (typeof budget === 'number') return budget;

  // Parse string budget like "$20K-$50K/year"
  const match = budget.match(/\$?(\d+)[kK]/);
  if (match) {
    return parseInt(match[1]) * 1000;
  }

  return 0;
}

function calculateFinancialFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    const studentBudget = parseBudget(student.budget);
    if (studentBudget === 0) return 10; // Neutral score if no budget specified

    // Normalize field names
    const tuitionInState = school.tuitionInState || school.tuition_in_state;
    const tuitionOutState = school.tuitionOutState || school.tuition_out_state;
    const avgNetPrice = school.averageNetPrice || school.average_net_price;
    const stateCode = school.stateCode || school.state_code;

    // Determine cost based on residency and school type
    let cost = 0;
    const isInState = student.homeState === stateCode;
    const isPublic = school.type?.toLowerCase().includes('public');

    if (isPublic && isInState && tuitionInState) {
      cost = tuitionInState;
    } else if (isPublic && tuitionOutState) {
      cost = tuitionOutState;
    } else if (avgNetPrice) {
      cost = avgNetPrice;
    } else if (tuitionInState) {
      cost = tuitionInState;
    }

    if (cost > 0) {
      const affordabilityRatio = studentBudget / cost;

      if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_POINTS;
      } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_POINTS;
      } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_POINTS;
      } else {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_POOR_POINTS;
      }
    }

    // In-state bonus
    if (isPublic && isInState) {
      score += FINANCIAL_FIT_CONFIG.IN_STATE_BONUS_POINTS;
    }

    return Math.min(25, score);
  } catch (error) {
    console.error('Error in calculateFinancialFit:', error);
    return 0;
  }
}

// ============================================================================
// PROGRAM FIT SCORING (mirrors programFit.ts)
// ============================================================================

function calculateProgramFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    // If no major specified, give neutral score
    if (!student.major) {
      return 10;
    }

    // Normalize major to array
    const majors = Array.isArray(student.major) ? student.major : [student.major];

    // Check strengths
    if (!school.strengths || (Array.isArray(school.strengths) && school.strengths.length === 0)) {
      return 5; // Neutral score for missing data
    }

    // Handle both array and object formats
    const strengths = Array.isArray(school.strengths)
      ? school.strengths
      : Object.keys(school.strengths);

    let matchCount = 0;
    for (const major of majors) {
      if (strengths.some(s => s.toLowerCase().includes(major.toLowerCase()))) {
        matchCount++;
      }
    }

    // 5 points per major match, up to 10 points
    score += Math.min(10, matchCount * 5);

    // Career outcomes (10 points max)
    if (school.careerOutcomes?.medianStartingSalary) {
      const targetSalary = student.careerEarningsGoal || 60000;
      const salaryRatio = school.careerOutcomes.medianStartingSalary / targetSalary;

      if (salaryRatio >= 1.2) {
        score += 10;
      } else if (salaryRatio >= 1.0) {
        score += 7;
      } else if (salaryRatio >= 0.8) {
        score += 4;
      }
    }

    return Math.min(20, score);
  } catch (error) {
    console.error('Error in calculateProgramFit:', error);
    return 0;
  }
}

// ============================================================================
// FULL IMPLEMENTATION - ACTIVITY, CAMPUS, AND OUTCOMES FIT
// ============================================================================

/**
 * Activity Impact Scorer - Ported from frontend ImpactScorer
 */
class ImpactScorer {
  private calculateTotalHours(
    hoursPerWeek: number,
    weeksPerYear: number,
    yearsOfParticipation: number
  ): number {
    return hoursPerWeek * weeksPerYear * yearsOfParticipation;
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  scoreCommitment(activity: any): number {
    const totalHours = this.calculateTotalHours(
      activity.hoursPerWeek || 0,
      activity.weeksPerYear || 0,
      activity.yearsOfParticipation || 0
    );

    // Normalize to 0-100 scale
    // Max commitment: 20 hrs/week × 40 weeks/year × 4 years = 3200 hours
    const MAX_HOURS = 3200;
    return this.clamp((totalHours / MAX_HOURS) * 100, 0, 100);
  }

  scoreLeadership(activity: any): number {
    if (!activity.hasLeadershipRole) {
      return 0;
    }

    // Base leadership score
    let score = 50;

    // Boost for specific titles
    const title = (activity.leadershipTitle || '').toLowerCase();
    if (title.includes('president') || title.includes('founder')) {
      score = 100;
    } else if (title.includes('captain') || title.includes('director')) {
      score = 90;
    } else if (title.includes('vp') || title.includes('vice')) {
      score = 80;
    } else if (title.includes('officer') || title.includes('secretary')) {
      score = 70;
    } else if (title.includes('lead') || title.includes('chair')) {
      score = 75;
    }

    return score;
  }

  scoreAchievement(activity: any): number {
    const awards = activity.awardsReceived || [];

    if (awards.length === 0) {
      return 0;
    }

    let score = 0;

    awards.forEach((award: string) => {
      const lowerAward = award.toLowerCase();

      // National/International
      if (
        lowerAward.includes('national') ||
        lowerAward.includes('international') ||
        lowerAward.includes('world')
      ) {
        score += 40;
      }
      // State/Regional
      else if (lowerAward.includes('state') || lowerAward.includes('regional')) {
        score += 25;
      }
      // Local/School
      else {
        score += 10;
      }
    });

    return this.clamp(score, 0, 100);
  }
}

/**
 * Calculate activity fit score (0-10 points)
 * Mirrors frontend implementation exactly
 */
function calculateActivityFit(student: StudentProfile, school: School): number {
  try {
    // If no activities, return 0 (no penalty, just no boost)
    if (!student.extracurriculars || student.extracurriculars.length === 0) {
      return 0;
    }

    // Use ImpactScorer to evaluate all activities
    const impactScorer = new ImpactScorer();

    // Calculate impact scores for each activity
    let maxImpact = 0;

    for (const activity of student.extracurriculars) {
      const commitment = impactScorer.scoreCommitment(activity);
      const leadership = impactScorer.scoreLeadership(activity);
      const achievement = impactScorer.scoreAchievement(activity);

      // Weighted composite: commitment (30%), leadership (50%), achievement (20%)
      const activityScore = (commitment * 0.3) + (leadership * 0.5) + (achievement * 0.2);

      if (activityScore > maxImpact) {
        maxImpact = activityScore;
      }
    }

    const clampedImpact = Math.max(0, Math.min(100, maxImpact));

    // Award points based on impact level
    let points = 0;
    const THRESHOLDS = {
      EXCEPTIONAL: { min: 80, points: 10 },
      STRONG: { min: 60, points: 7 },
      MODERATE: { min: 40, points: 4 },
      LIGHT: { points: 2 }
    };

    if (clampedImpact >= THRESHOLDS.EXCEPTIONAL.min) {
      points = THRESHOLDS.EXCEPTIONAL.points; // 10
      // Bonus for collaborative culture schools
      if (school.culture && Array.isArray(school.culture)) {
        const hasCollaborativeCulture = school.culture.some((c: string) =>
          c.toLowerCase().includes('collaborative') ||
          c.toLowerCase().includes('student-centered')
        );
        if (hasCollaborativeCulture) {
          points = 10; // Max points
        }
      }
    } else if (clampedImpact >= THRESHOLDS.STRONG.min) {
      points = THRESHOLDS.STRONG.points; // 7
    } else if (clampedImpact >= THRESHOLDS.MODERATE.min) {
      points = THRESHOLDS.MODERATE.points; // 4
    } else {
      points = THRESHOLDS.LIGHT.points; // 2
    }

    return Math.min(points, 10);
  } catch (error) {
    console.warn('Error in calculateActivityFit:', (error as Error).message);
    return 0;
  }
}

/**
 * Calculate campus fit score (0-15 points)
 * Mirrors frontend implementation exactly
 */
function calculateCampusFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    const CONFIG = {
      SIZE_MAX_POINTS: 5,
      FACULTY_RATIO_MAX_POINTS: 5,
      FIRST_GEN_MAX_POINTS: 5,
      SMALL_CLASS_RATIO_THRESHOLD: 10,
      LARGE_CLASS_RATIO_THRESHOLD: 20,
      FIRST_GEN_THRESHOLD: 20,
    };

    // Campus size preference (5 points)
    if (student.preferredSize === school.size) {
      score += CONFIG.SIZE_MAX_POINTS;
    }

    // Student-faculty ratio (5 points)
    if (school.studentFacultyRatio && typeof school.studentFacultyRatio === 'number') {
      const ratio = school.studentFacultyRatio;

      if (
        student.preferredClassSize === 'small' &&
        ratio < CONFIG.SMALL_CLASS_RATIO_THRESHOLD
      ) {
        score += CONFIG.FACULTY_RATIO_MAX_POINTS;
      } else if (
        student.preferredClassSize === 'medium' &&
        ratio >= CONFIG.SMALL_CLASS_RATIO_THRESHOLD &&
        ratio < CONFIG.LARGE_CLASS_RATIO_THRESHOLD
      ) {
        score += CONFIG.FACULTY_RATIO_MAX_POINTS;
      } else if (
        student.preferredClassSize === 'large' &&
        ratio >= CONFIG.LARGE_CLASS_RATIO_THRESHOLD
      ) {
        score += CONFIG.FACULTY_RATIO_MAX_POINTS;
      }
    }

    // First-generation support (5 points)
    if (
      student.firstGeneration &&
      school.demographics &&
      school.demographics.firstGeneration &&
      school.demographics.firstGeneration > CONFIG.FIRST_GEN_THRESHOLD
    ) {
      score += CONFIG.FIRST_GEN_MAX_POINTS;
    }

    return Math.min(CONFIG.SIZE_MAX_POINTS + CONFIG.FACULTY_RATIO_MAX_POINTS + CONFIG.FIRST_GEN_MAX_POINTS, score);
  } catch (error) {
    console.warn('Error in calculateCampusFit:', (error as Error).message);
    return 0;
  }
}

/**
 * Calculate outcomes fit score (0-10 points)
 * Mirrors frontend implementation exactly
 */
function calculateOutcomesFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    const CONFIG = {
      GRADUATION_RATE_MAX_POINTS: 5,
      ROI_MAX_POINTS: 5,
      GRADUATION_RATE_EXCELLENT_THRESHOLD: 0.8,
      GRADUATION_RATE_GOOD_THRESHOLD: 0.6,
      GRADUATION_RATE_EXCELLENT_POINTS: 5,
      GRADUATION_RATE_GOOD_POINTS: 3,
      GRADUATION_RATE_ACCEPTABLE_POINTS: 1,
      ROI_EXCELLENT_THRESHOLD: 2.0,
      ROI_GOOD_THRESHOLD: 1.0,
      ROI_EXCELLENT_POINTS: 5,
      ROI_GOOD_POINTS: 3,
      ROI_ACCEPTABLE_POINTS: 1,
    };

    // Graduation rate (5 points)
    if (school.fourYearGraduationRate && typeof school.fourYearGraduationRate === 'number') {
      const gradRate = school.fourYearGraduationRate / 100;

      if (gradRate >= CONFIG.GRADUATION_RATE_EXCELLENT_THRESHOLD) {
        score += CONFIG.GRADUATION_RATE_EXCELLENT_POINTS;
      } else if (gradRate >= CONFIG.GRADUATION_RATE_GOOD_THRESHOLD) {
        score += CONFIG.GRADUATION_RATE_GOOD_POINTS;
      } else {
        score += CONFIG.GRADUATION_RATE_ACCEPTABLE_POINTS;
      }
    }

    // ROI calculation (5 points)
    if (
      school.careerOutcomes &&
      school.careerOutcomes.medianStartingSalary &&
      school.averageNetPrice
    ) {
      const netPrice = school.averageNetPrice || school.tuition;
      if (netPrice && netPrice > 0) {
        const roi =
          (school.careerOutcomes.medianStartingSalary - netPrice * 4) / (netPrice * 4);

        if (roi >= CONFIG.ROI_EXCELLENT_THRESHOLD) {
          score += CONFIG.ROI_EXCELLENT_POINTS;
        } else if (roi >= CONFIG.ROI_GOOD_THRESHOLD) {
          score += CONFIG.ROI_GOOD_POINTS;
        } else {
          score += CONFIG.ROI_ACCEPTABLE_POINTS;
        }
      }
    }

    return Math.min(CONFIG.GRADUATION_RATE_MAX_POINTS + CONFIG.ROI_MAX_POINTS, score);
  } catch (error) {
    console.warn('Error in calculateOutcomesFit:', (error as Error).message);
    return 0;
  }
}

// ============================================================================
// MAIN HANDLER
// ============================================================================

serve(async (req) => {
  // CORS headers
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    // Verify authentication by validating JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client to verify the JWT token
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify the JWT token and get user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Invalid or expired authentication token' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Log successful authentication (for debugging, remove in production)
    console.log(`✅ Authenticated user: ${user.id}`);

    // Parse request body
    const { student, school }: MatchScoreRequest = await req.json();

    // Validate required fields
    if (!student || !school) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: student and school' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate SAT score if provided
    if (student.satScore && (student.satScore < 400 || student.satScore > 1600)) {
      return new Response(
        JSON.stringify({ error: 'Invalid SAT score. Must be between 400 and 1600' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Calculate scores using mirrored algorithms
    const academicFit = calculateAcademicFit(student, school);
    const financialFit = calculateFinancialFit(student, school);
    const programFit = calculateProgramFit(student, school);
    const outcomesFit = calculateOutcomesFit(student, school);
    const campusFit = calculateCampusFit(student, school);
    const activityFit = calculateActivityFit(student, school);

    const totalScore = academicFit + financialFit + programFit + outcomesFit + campusFit + activityFit;

    const response: MatchScoreResponse = {
      totalScore,
      breakdown: {
        academicFit,
        financialFit,
        programFit,
        outcomesFit,
        campusFit,
        activityFit,
      },
    };

    return new Response(
      JSON.stringify(response),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (error) {
    console.error('Error in calculate-match-score:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
