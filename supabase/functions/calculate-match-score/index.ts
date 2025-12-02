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
// SIMPLIFIED SCORERS (for now, will expand later)
// ============================================================================

function calculateOutcomesFit(_student: StudentProfile, school: School): number {
  try {
    // Simple implementation - can be expanded
    if (school.careerOutcomes?.employmentRate) {
      return Math.min(10, school.careerOutcomes.employmentRate / 10);
    }
    return 5; // Neutral score
  } catch {
    return 0;
  }
}

function calculateCampusFit(_student: StudentProfile, _school: School): number {
  // Simple neutral score for now
  return 5;
}

function calculateActivityFit(_student: StudentProfile, _school: School): number {
  // Simple neutral score for now
  return 5;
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
