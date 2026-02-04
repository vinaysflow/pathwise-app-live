/**
 * Program ROI Service
 * 
 * Provides program/major-specific ROI data for matching algorithm.
 * Uses Full ROI Dataset to enable major-specific ROI calculations.
 */

import { supabase } from '../../lib/supabase';

export interface ProgramROI {
  id: string;
  unit_id: string;
  institution_name: string | null;
  state: string | null;
  program_cip_code: string;
  program_name: string | null;
  program_category: string | null;
  lifetime_roi: number | null;
  roi_age_positive: number | null;
  roi_rank: number | null;
  roi_5_years: number | null;
  roi_6_years: number | null;
  roi_dropout: number | null;
  roi_weighted: number | null;
  earnings_23_25: number | null;
  earnings_26_28: number | null;
  earnings_29_31: number | null;
  earnings_32_34: number | null;
  earnings_35_37: number | null;
  earnings_38_40: number | null;
  completion_4yr: number | null;
  completion_5yr: number | null;
  completion_6yr: number | null;
  annual_net_tuition_cost: number | null;
  four_year_net_tuition_cost: number | null;
}

/**
 * Get program ROI for a specific school and major
 * 
 * @param unitId - School unit ID (College Scorecard ID)
 * @param major - Student's intended major (will match to CIP code or program category)
 * @returns Program ROI data or null if not found
 */
export async function getProgramROI(
  unitId: string,
  major: string
): Promise<ProgramROI | null> {
  try {
    // First, try to find exact match by program name or category
    const { data, error } = await supabase
      .from('program_roi')
      .select('*')
      .eq('unit_id', unitId)
      .or(`program_name.ilike.%${major}%,program_category.ilike.%${major}%`)
      .order('lifetime_roi', { ascending: false, nullsLast: true })
      .limit(1);

    if (error) {
      console.error('Error fetching program ROI:', error);
      return null;
    }

    if (data && data.length > 0) {
      return data[0] as ProgramROI;
    }

    // Fallback: Get best ROI program in same category
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('program_roi')
      .select('*')
      .eq('unit_id', unitId)
      .not('lifetime_roi', 'is', null)
      .order('lifetime_roi', { ascending: false })
      .limit(1);

    if (fallbackError) {
      console.error('Error fetching fallback program ROI:', fallbackError);
      return null;
    }

    return fallbackData && fallbackData.length > 0 ? (fallbackData[0] as ProgramROI) : null;
  } catch (error) {
    console.error('Error in getProgramROI:', error);
    return null;
  }
}

/**
 * Get all program ROIs for a school
 * 
 * @param unitId - School unit ID
 * @returns Array of program ROI records
 */
export async function getSchoolProgramROIs(unitId: string): Promise<ProgramROI[]> {
  try {
    const { data, error } = await supabase
      .from('program_roi')
      .select('*')
      .eq('unit_id', unitId)
      .not('lifetime_roi', 'is', null)
      .order('lifetime_roi', { ascending: false });

    if (error) {
      console.error('Error fetching school program ROIs:', error);
      return [];
    }

    return (data || []) as ProgramROI[];
  } catch (error) {
    console.error('Error in getSchoolProgramROIs:', error);
    return [];
  }
}

/**
 * Get top ROI programs for a major across all schools
 * 
 * @param major - Major name or category
 * @param limit - Number of results to return
 * @returns Top ROI programs
 */
export async function getTopROIPrograms(
  major: string,
  limit: number = 10
): Promise<ProgramROI[]> {
  try {
    const { data, error } = await supabase
      .from('program_roi')
      .select('*')
      .or(`program_name.ilike.%${major}%,program_category.ilike.%${major}%`)
      .not('lifetime_roi', 'is', null)
      .order('lifetime_roi', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching top ROI programs:', error);
      return [];
    }

    return (data || []) as ProgramROI[];
  } catch (error) {
    console.error('Error in getTopROIPrograms:', error);
    return [];
  }
}

/**
 * Calculate program-level ROI score for matching
 * 
 * @param programROI - Program ROI data
 * @returns Score from 0-10
 */
export function calculateProgramROIScore(programROI: ProgramROI | null): number {
  if (!programROI || programROI.lifetime_roi === null) {
    return 0;
  }

  const roi = programROI.lifetime_roi;

  // Score based on ROI value
  // Negative ROI = 0 points
  // 0-100% = 1-3 points
  // 100-200% = 4-6 points
  // 200-300% = 7-8 points
  // 300%+ = 9-10 points

  if (roi < 0) return 0;
  if (roi === 0) return 1;
  if (roi < 100000) return 2; // Low ROI
  if (roi < 500000) return 4; // Moderate ROI
  if (roi < 1000000) return 7; // Good ROI
  if (roi < 2000000) return 9; // Excellent ROI
  return 10; // Outstanding ROI
}
