/**
 * School Service
 *
 * Supabase-backed service for school data operations.
 * Component #43.5: School Database Integration
 *
 * This service provides CRUD operations and search functionality for schools
 * stored in the Supabase database.
 */

import { supabase } from '../../lib/supabase';
import { SCHOOL_DATABASE } from '../../data/schools';
import type { School } from '../../types/School.types';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) console.log(...args); };

export function normalizeAcceptanceRate(rawRate: number | null | undefined): number | null {
  if (rawRate == null) return null;
  if (!Number.isFinite(rawRate) || rawRate < 0) return null;

  // Treat zero as missing data (some rows use 0 as a placeholder)
  if (rawRate === 0) return null;

  // DB stores decimals (0.50 = 50%), app expects percent (50)
  return rawRate <= 1 ? rawRate * 100 : rawRate;
}

/**
 * Normalize Supabase row to School type
 *
 * Maps actual database columns to School type.
 * ACTUAL database columns (from load_1000_schools.sql):
 * - sat_lower, sat_upper, act_lower, act_upper
 * - city, state (separate columns, not location)
 * - acceptance_rate, ranking, tuition, room_and_board, total_cost, total_students, website
 */
function normalizeSchoolData(row: any): School {
  // Calculate combined SAT scores for V2 scorers
  // FIXED: Use correct database field names (sat_25th_reading not sat_ebrw_25th)
  const sat25Combined = row.sat_25th_reading && row.sat_25th_math
    ? row.sat_25th_reading + row.sat_25th_math
    : row.sat_lower ?? row.sat_25th ?? null;
  const sat75Combined = row.sat_75th_reading && row.sat_75th_math
    ? row.sat_75th_reading + row.sat_75th_math
    : row.sat_upper ?? row.sat_75th ?? null;
  const normalizedAcceptanceRate = normalizeAcceptanceRate(
    row.acceptance_rate ?? row.acceptanceRate ?? row.ar
  );

  // Debug logging to verify SAT score combination (only for schools with reading data)
  if (row.sat_25th_reading) {
    devLog(`SAT mapping for ${row.name}: ${row.sat_25th_reading} + ${row.sat_25th_math ?? 'MISSING'} = ${sat25Combined} (75th: ${row.sat_75th_reading ?? 'MISSING'} + ${row.sat_75th_math ?? 'MISSING'} = ${sat75Combined})`);
  }

  return {
    // ID (CRITICAL for tracking applications)
    id: row.id,

    // Basic Info
    name: row.name,
    location: row.city && row.state ? `${row.city}, ${row.state}` : row.city || row.state || 'Unknown',
    state: row.state, // ✅ HYBRID: Add state field
    type: row.school_type ?? (
      // Infer school type from tuition data if not in DB
      row.tuition_in_state && row.tuition_out_of_state && row.tuition_in_state !== row.tuition_out_of_state
        ? 'public'
        : row.tuition_in_state && row.tuition_out_of_state && row.tuition_in_state === row.tuition_out_of_state
        ? 'private'
        : null
    ),
    region: null, // Not in actual schema
    urbanType: row.location ?? null, // ✅ From College Scorecard API (urban/suburban/town/rural)
    website: row.website,
    tour: null, // Not in actual schema

    // Admission Stats - HYBRID NAMING (camelCase + snake_case)
    acceptanceRate: normalizedAcceptanceRate, // ✅ Percentage format (0-100)
    acceptance_rate: normalizedAcceptanceRate, // ✅ Percentage format for legacy consumers
    ar: normalizedAcceptanceRate, // ✅ Alternative field name (percentage)
    admissionProbability: undefined, // Calculated elsewhere
    gpa25: row.gpa_25 ?? null,
    gpa75: row.gpa_75 ?? null,
    gpa_25th: row.gpa_25 ?? null, // ✅ V2 scorers
    gpa_75th: row.gpa_75 ?? null, // ✅ V2 scorers
    sat25: sat25Combined,
    sat75: sat75Combined,
    sat_math_25th: row.sat_25th_math ?? null, // ✅ V2 scorers (fixed DB field name)
    sat_math_75th: row.sat_75th_math ?? null, // ✅ V2 scorers (fixed DB field name)
    sat_ebrw_25th: row.sat_25th_reading ?? null, // ✅ V2 scorers (fixed DB field name)
    sat_ebrw_75th: row.sat_75th_reading ?? null, // ✅ V2 scorers (fixed DB field name)
    act25: row.act_lower ?? row.act_25th ?? null,
    act75: row.act_upper ?? row.act_75th ?? null,
    testOptional: null, // Not in actual schema
    yieldRate: null, // Not in actual schema

    // Financial Info - HYBRID NAMING
    tuition: row.tuition,
    tuitionInState: row.tuition_in_state ?? row.tuition, // Traditional scorers
    tuitionOutState: row.tuition_out_of_state ?? row.tuition, // Traditional scorers
    tuition_in_state: row.tuition_in_state ?? row.tuition, // ✅ V2 scorers
    tuition_out_of_state: row.tuition_out_of_state ?? row.tuition, // ✅ V2 scorers
    tuition_out_state: row.tuition_out_of_state ?? row.tuition, // ✅ V2 alternative name
    stateCode: row.state_code ?? row.state,
    totalCostOfAttendance: row.total_cost,
    averageNetPrice: row.avg_net_price ?? null, // Traditional scorers
    avg_net_price: row.avg_net_price ?? null, // ✅ V2 scorers
    averageNetPriceByIncome: row.average_net_price_by_income ?? null, // Traditional scorers
    average_net_price_by_income: row.average_net_price_by_income ?? null, // ✅ V2 scorers
    pell_grant_rate: row.pell_grant_rate ?? null, // ✅ FitScoreService Financial Fit — from enrichment script
    needBlindAdmissions: null, // Not in actual schema
    meritAidAvailable: null, // Not in actual schema

    // Academic Info - HYBRID NAMING
    ranking: row.ranking,
    size: row.size ?? (row.enrollment ?? row.total_students ?
      ((row.enrollment ?? row.total_students) < 5000 ? 'small' :
       (row.enrollment ?? row.total_students) < 15000 ? 'medium' : 'large') : null),
    enrollment: row.enrollment ?? row.total_students ?? null, // ✅ Numeric undergrad count for FitScoreService culture fit
    strengths: row.strengths ?? null, // Already shared name
    programs: row.programs ?? null, // Already shared name (JSONB)
    culture: null, // Not in actual schema
    features: null, // Not in actual schema
    studentFacultyRatio: row.student_faculty_ratio ?? null, // Traditional scorers
    student_faculty_ratio: row.student_faculty_ratio ?? null, // ✅ V2 scorers

    // Outcomes - HYBRID NAMING
    fourYearGraduationRate: row.four_year_graduation_rate ? row.four_year_graduation_rate * 100 : null, // Traditional (percentage)
    four_year_graduation_rate: row.four_year_graduation_rate, // ✅ V2 scorers (decimal)
    sixYearGraduationRate: row.six_year_graduation_rate ? row.six_year_graduation_rate * 100 : null, // Traditional (percentage)
    six_year_graduation_rate: row.six_year_graduation_rate, // ✅ V2 scorers (decimal)
    retentionRate: row.retention_rate ? row.retention_rate * 100 : null, // Traditional (percentage)
    retention_rate: row.retention_rate, // ✅ V2 scorers (decimal)
    percentLiveOnCampus: null, // Not in actual schema
    careerOutcomes: row.career_outcomes ?? null, // Traditional scorers
    career_outcomes: row.career_outcomes ?? null, // ✅ V2 scorers (JSONB)
    demographics: row.demographics ?? null, // Already shared name (JSONB)

    // Earnings Data - V2 ONLY (used by OutcomesFit scorer)
    median_earnings_6_yrs: row.median_earnings_6_yrs ?? null, // ✅ V2 scorers
    median_earnings_8_yrs: row.median_earnings_8_yrs ?? null, // ✅ V2 scorers
    median_earnings_10_yrs: row.median_earnings_10_yrs ?? null, // ✅ V2 scorers
    median_debt_completers: row.median_debt_completers ?? null, // ✅ FitScoreService Outcomes Fit — from enrichment script

    // Demonstrated Interest (CDS Section C7)
    demonstratedInterestImportance: row.demonstrated_interest_importance ?? 'unknown',
    demonstrated_interest_importance: row.demonstrated_interest_importance ?? 'unknown',
    demonstratedInterestTracked: row.demonstrated_interest_importance
      ? row.demonstrated_interest_importance !== 'not_considered' && row.demonstrated_interest_importance !== 'unknown'
      : null,

    // Metadata
    dataSource: 'College Scorecard',
    lastUpdated: row.created_at,
    dataCompleteness: 50, // Estimated
  } as any; // Type assertion needed for hybrid fields
}

/**
 * School Service
 */
export class SchoolService {
  /**
   * Get all schools
   *
   * @returns Promise<School[]> - All schools from database
   *
   * @example
   * ```typescript
   * const schools = await SchoolService.getAll();
   * console.log(`Loaded ${schools.length} schools`);
   * ```
   */
  static async getAll(): Promise<School[]> {
    devLog('🚀 FETCHING ALL SCHOOLS WITH PAGINATION');

    try {
      const allSchools: any[] = [];
      const BATCH_SIZE = 1000;
      let offset = 0;
      let hasMore = true;

      while (hasMore) {
        devLog(`📦 Fetching batch starting at offset ${offset}...`);

        const { data, error } = await supabase
          .from('schools')
          .select('*')
          .order('name', { ascending: true })
          .range(offset, offset + BATCH_SIZE - 1);

        if (error) {
          console.error('❌ Error fetching schools:', error);
          throw new Error(`Failed to fetch schools: ${error.message}`);
        }

        if (!data || data.length === 0) {
          hasMore = false;
          devLog('✅ No more schools to fetch');
        } else {
          devLog(`✅ Fetched ${data.length} schools in this batch`);
          allSchools.push(...data);

          // If we got less than BATCH_SIZE, we've reached the end
          if (data.length < BATCH_SIZE) {
            hasMore = false;
            devLog('✅ Reached end of schools');
          } else {
            offset += BATCH_SIZE;
          }
        }
      }

      devLog(`✅ SUCCESS! Got ${allSchools.length} total schools`);

      if (allSchools.length === 0 && (import.meta.env.VITE_USE_LOCAL_SCHOOLS === 'true' || import.meta.env.DEV)) {
        devLog('🧪 Using local school dataset fallback (empty remote)');
        return SCHOOL_DATABASE;
      }

      // Transform using existing function
      return allSchools.map((row: any) => normalizeSchoolData(row));

    } catch (err) {
      console.error('❌ FETCH FAILED:', err);
      if (import.meta.env.VITE_USE_LOCAL_SCHOOLS === 'true') {
        devLog('🧪 Using local school dataset fallback');
        return SCHOOL_DATABASE;
      }
      throw err;
    }
  }

  /**
   * Get school by ID
   *
   * @param id - School UUID from database
   * @returns Promise<School | null> - School or null if not found
   *
   * @example
   * ```typescript
   * const school = await SchoolService.getById('uuid-here');
   * if (school) {
   *   console.log(school.name);
   * }
   * ```
   */
  static async getById(id: string): Promise<School | null> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Not found
        return null;
      }
      console.error('Error fetching school by ID:', error);
      throw new Error(`Failed to fetch school: ${error.message}`);
    }

    return data ? normalizeSchoolData(data) : null;
  }

  /**
   * Search schools by name or location
   *
   * Uses case-insensitive pattern matching.
   *
   * @param query - Search query string
   * @returns Promise<School[]> - Matching schools
   *
   * @example
   * ```typescript
   * const results = await SchoolService.search('stanford');
   * console.log(`Found ${results.length} schools matching "stanford"`);
   * ```
   */
  static async search(query: string): Promise<School[]> {
    if (!query || query.trim() === '') {
      return this.getAll();
    }

    const searchPattern = `%${query}%`;

    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .or(`name.ilike.${searchPattern},city.ilike.${searchPattern},state.ilike.${searchPattern}`)
      .order('name', { ascending: true });

    if (error) {
      console.error('Error searching schools:', error);
      if (import.meta.env.VITE_USE_LOCAL_SCHOOLS === 'true') {
        const lowered = query.toLowerCase();
        return SCHOOL_DATABASE.filter((school) =>
          school.name?.toLowerCase().includes(lowered) ||
          school.location?.toLowerCase().includes(lowered) ||
          school.stateCode?.toLowerCase().includes(lowered)
        );
      }
      throw new Error(`Failed to search schools: ${error.message}`);
    }

    if ((!data || data.length === 0) && (import.meta.env.VITE_USE_LOCAL_SCHOOLS === 'true' || import.meta.env.DEV)) {
      const lowered = query.toLowerCase();
      return SCHOOL_DATABASE.filter((school) =>
        school.name?.toLowerCase().includes(lowered) ||
        school.location?.toLowerCase().includes(lowered) ||
        school.stateCode?.toLowerCase().includes(lowered)
      );
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get schools by state
   *
   * @param stateCode - Two-letter state code (e.g., 'CA', 'NY')
   * @returns Promise<School[]> - Schools in that state
   *
   * @example
   * ```typescript
   * const californiaSchools = await SchoolService.getByState('CA');
   * ```
   */
  static async getByState(stateCode: string): Promise<School[]> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('state', stateCode.toUpperCase())
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching schools by state:', error);
      throw new Error(`Failed to fetch schools by state: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get schools by type
   *
   * @param type - 'Public' or 'Private'
   * @returns Promise<School[]> - Schools of that type
   *
   * @example
   * ```typescript
   * const publicSchools = await SchoolService.getByType('Public');
   * ```
   */
  static async getByType(type: 'Public' | 'Private'): Promise<School[]> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('type', type)
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching schools by type:', error);
      throw new Error(`Failed to fetch schools by type: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get schools by acceptance rate range
   *
   * @param minRate - Minimum acceptance rate (0-100)
   * @param maxRate - Maximum acceptance rate (0-100)
   * @returns Promise<School[]> - Schools in that range
   *
   * @example
   * ```typescript
   * // Get reach schools (acceptance rate < 15%)
   * const reachSchools = await SchoolService.getByAcceptanceRate(0, 15);
   * ```
   */
  static async getByAcceptanceRate(minRate: number, maxRate: number): Promise<School[]> {
    const minDecimal = minRate / 100;
    const maxDecimal = maxRate / 100;

    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .gte('acceptance_rate', minDecimal)
      .lte('acceptance_rate', maxDecimal)
      .order('acceptance_rate', { ascending: true });

    if (error) {
      console.error('Error fetching schools by acceptance rate:', error);
      throw new Error(`Failed to fetch schools by acceptance rate: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get reach schools
   *
   * Schools with acceptance rate < 15%
   *
   * @returns Promise<School[]> - Reach schools
   *
   * @example
   * ```typescript
   * const reachSchools = await SchoolService.getReachSchools();
   * ```
   */
  static async getReachSchools(): Promise<School[]> {
    return this.getByAcceptanceRate(0, 15);
  }

  /**
   * Get match schools
   *
   * Schools with acceptance rate 15-50%
   *
   * @returns Promise<School[]> - Match schools
   *
   * @example
   * ```typescript
   * const matchSchools = await SchoolService.getMatchSchools();
   * ```
   */
  static async getMatchSchools(): Promise<School[]> {
    return this.getByAcceptanceRate(15, 50);
  }

  /**
   * Get safety schools
   *
   * Schools with acceptance rate > 50%
   *
   * @returns Promise<School[]> - Safety schools
   *
   * @example
   * ```typescript
   * const safetySchools = await SchoolService.getSafetySchools();
   * ```
   */
  static async getSafetySchools(): Promise<School[]> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .gt('acceptance_rate', 0.5)
      .order('acceptance_rate', { ascending: true });

    if (error) {
      console.error('Error fetching safety schools:', error);
      throw new Error(`Failed to fetch safety schools: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get schools by ranking range
   *
   * @param minRank - Minimum ranking (1 = best)
   * @param maxRank - Maximum ranking
   * @returns Promise<School[]> - Schools in that ranking range
   *
   * @example
   * ```typescript
   * // Get top 10 schools
   * const top10 = await SchoolService.getByRanking(1, 10);
   * ```
   */
  static async getByRanking(minRank: number, maxRank: number): Promise<School[]> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .gte('ranking', minRank)
      .lte('ranking', maxRank)
      .order('ranking', { ascending: true });

    if (error) {
      console.error('Error fetching schools by ranking:', error);
      throw new Error(`Failed to fetch schools by ranking: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get schools by region
   *
   * @param region - 'Northeast', 'South', 'Midwest', 'West'
   * @returns Promise<School[]> - Schools in that region
   *
   * @example
   * ```typescript
   * const westCoastSchools = await SchoolService.getByRegion('West');
   * ```
   */
  static async getByRegion(region: string): Promise<School[]> {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('region', region)
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching schools by region:', error);
      throw new Error(`Failed to fetch schools by region: ${error.message}`);
    }

    return (data || []).map(normalizeSchoolData);
  }

  /**
   * Get database statistics
   *
   * @returns Promise<object> - Database statistics
   *
   * @example
   * ```typescript
   * const stats = await SchoolService.getStats();
   * console.log(`Total schools: ${stats.total}`);
   * console.log(`Public: ${stats.byType.public}, Private: ${stats.byType.private}`);
   * ```
   */
  static async getStats() {
    const schools = await this.getAll();

    const stats = {
      total: schools.length,
      byType: {
        public: schools.filter(s => s.type === 'Public').length,
        private: schools.filter(s => s.type === 'Private').length,
      },
      byRegion: schools.reduce((acc, s) => {
        const region = s.region || 'Unknown';
        acc[region] = (acc[region] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      byTier: {
        reach: schools.filter(s => s.acceptanceRate && s.acceptanceRate < 15).length,
        match: schools.filter(s => s.acceptanceRate && s.acceptanceRate >= 15 && s.acceptanceRate <= 50).length,
        safety: schools.filter(s => s.acceptanceRate && s.acceptanceRate > 50).length,
      },
      averageAcceptanceRate: schools.reduce((sum, s) => sum + (s.acceptanceRate || 0), 0) / schools.length,
    };

    return stats;
  }

  /**
   * Count schools (efficient - doesn't load full data)
   *
   * @returns Promise<number> - Total number of schools
   *
   * @example
   * ```typescript
   * const count = await SchoolService.count();
   * console.log(`Database has ${count} schools`);
   * ```
   */
  static async count(): Promise<number> {
    const { count, error } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error('Error counting schools:', error);
      throw new Error(`Failed to count schools: ${error.message}`);
    }

    return count || 0;
  }

  /**
   * Save school to user's list
   *
   * @param userId - User's UUID
   * @param schoolId - School ID from database
   * @param schoolName - School name for display
   * @param listId - Optional list ID, defaults to user's default list
   * @returns Promise<{ data: any, error: any }>
   *
   * @example
   * ```typescript
   * const { data, error} = await SchoolService.saveToList(userId, schoolId, schoolName);
   * if (!error) console.log('School saved!');
   * ```
   */
  static async saveToList(
    userId: string,
    schoolId: string,
    schoolName: string,
    listId?: string
  ): Promise<{ data: any; error: any }> {
    try {
      const { data, error } = await supabase
        .from('list_schools')
        .insert({
          user_id: userId,
          school_id: schoolId,
          school_name: schoolName,
          list_id: listId,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving school:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error: any) {
      console.error('Error saving school:', error);
      return { data: null, error };
    }
  }

  /**
   * Remove school from user's list
   *
   * @param userId - User's UUID
   * @param schoolId - School ID to remove
   * @returns Promise<{ error: any }>
   *
   * @example
   * ```typescript
   * const { error } = await SchoolService.removeFromList(userId, schoolId);
   * ```
   */
  static async removeFromList(
    userId: string,
    schoolId: string
  ): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('list_schools')
        .delete()
        .eq('user_id', userId)
        .eq('school_id', schoolId);

      if (error) {
        console.error('Error removing school:', error);
      }

      return { error };
    } catch (error: any) {
      console.error('Error removing school:', error);
      return { error };
    }
  }

  /**
   * Check if school is saved to user's list
   *
   * @param userId - User's UUID
   * @param schoolId - School ID to check
   * @returns Promise<boolean> - true if saved
   *
   * @example
   * ```typescript
   * const isSaved = await SchoolService.isSchoolSaved(userId, schoolId);
   * ```
   */
  static async isSchoolSaved(
    userId: string,
    schoolId: string
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('list_schools')
        .select('id')
        .eq('user_id', userId)
        .eq('school_id', schoolId)
        .maybeSingle();

      if (error) {
        console.error('Error checking if school is saved:', error);
        return false;
      }

      return data !== null;
    } catch (error) {
      console.error('Error checking if school is saved:', error);
      return false;
    }
  }
}

export default SchoolService;
