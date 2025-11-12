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
import type { School } from '../../components/school/types/School.types';

/**
 * Transform Supabase row to School type
 *
 * Maps actual database columns to School type.
 * ACTUAL database columns (from load_1000_schools.sql):
 * - sat_lower, sat_upper, act_lower, act_upper
 * - city, state (separate columns, not location)
 * - acceptance_rate, ranking, tuition, room_and_board, total_cost, total_students, website
 */
function transformToSchool(row: any): School {
  return {
    // ID (CRITICAL for tracking applications)
    id: row.id,

    // Basic Info
    name: row.name,
    location: row.city && row.state ? `${row.city}, ${row.state}` : row.city || row.state || 'Unknown',
    type: null, // Not in actual schema
    region: null, // Not in actual schema
    urbanType: null, // Not in actual schema
    website: row.website,
    tour: null, // Not in actual schema

    // Admission Stats
    acceptanceRate: row.acceptance_rate ? row.acceptance_rate * 100 : null, // Convert to percentage
    admissionProbability: undefined, // Calculated elsewhere
    gpa25: row.gpa_25 ?? null, // ✅ FIXED: Read from database
    gpa75: row.gpa_75 ?? null, // ✅ FIXED: Read from database
    sat25: row.sat_lower ?? row.sat_25th ?? null, // Try both column names
    sat75: row.sat_upper ?? row.sat_75th ?? null, // Try both column names
    act25: row.act_lower ?? row.act_25th ?? null, // Try both column names
    act75: row.act_upper ?? row.act_75th ?? null, // Try both column names
    testOptional: null, // Not in actual schema
    yieldRate: null, // Not in actual schema

    // Financial Info
    tuition: row.tuition,
    tuitionInState: row.tuition,
    tuitionOutState: row.tuition,
    stateCode: row.state,
    totalCostOfAttendance: row.total_cost,
    averageNetPrice: null, // Not in actual schema
    averageNetPriceByIncome: null, // Not in actual schema
    needBlindAdmissions: null, // Not in actual schema
    meritAidAvailable: null, // Not in actual schema

    // Academic Info
    ranking: row.ranking,
    size: row.total_students ?
      (row.total_students < 5000 ? 'Small' :
       row.total_students < 15000 ? 'Medium' : 'Large') : null,
    strengths: null, // Not in actual schema
    culture: null, // Not in actual schema
    features: null, // Not in actual schema
    studentFacultyRatio: null, // Not in actual schema

    // Outcomes
    fourYearGraduationRate: null, // Not in actual schema
    sixYearGraduationRate: null, // Not in actual schema
    retentionRate: null, // Not in actual schema
    percentLiveOnCampus: null, // Not in actual schema
    careerOutcomes: null, // Not in actual schema
    demographics: null, // Not in actual schema

    // Metadata
    dataSource: 'College Scorecard',
    lastUpdated: row.created_at,
    dataCompleteness: 50, // Estimated
  };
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
    console.log('🚀 RAW FETCH ATTEMPT');

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    console.log('ENV CHECK:', {
      hasUrl: !!SUPABASE_URL,
      hasKey: !!SUPABASE_KEY,
      urlPrefix: SUPABASE_URL?.substring(0, 30),
      keyPrefix: SUPABASE_KEY?.substring(0, 20) + '...'
    });

    console.log('🔐 SUPABASE CLIENT CHECK:', {
      clientExists: !!supabase,
      // @ts-ignore
      url: supabase?.supabaseUrl,
      // @ts-ignore
      keyPrefix: supabase?.supabaseKey?.substring(0, 20) + '...',
      // @ts-ignore
      hasRestClient: !!supabase?.rest,
      // @ts-ignore
      restUrl: supabase?.rest?.url
    });

    try {
      const url = `${SUPABASE_URL}/rest/v1/schools?select=*&order=name.asc`;
      console.log('🌐 Fetching:', url);

      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📥 Response:', response.status, response.statusText);

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = await response.json();
      console.log('✅ SUCCESS! Got', data.length, 'schools');

      // Transform using existing function
      return data.map((row: any) => transformToSchool(row));

    } catch (err) {
      console.error('❌ RAW FETCH FAILED:', err);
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

    return data ? transformToSchool(data) : null;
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
      throw new Error(`Failed to search schools: ${error.message}`);
    }

    return (data || []).map(transformToSchool);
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

    return (data || []).map(transformToSchool);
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

    return (data || []).map(transformToSchool);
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
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .gte('acceptance_rate', minRate)
      .lte('acceptance_rate', maxRate)
      .order('acceptance_rate', { ascending: true });

    if (error) {
      console.error('Error fetching schools by acceptance rate:', error);
      throw new Error(`Failed to fetch schools by acceptance rate: ${error.message}`);
    }

    return (data || []).map(transformToSchool);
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
      .gt('acceptance_rate', 50)
      .order('acceptance_rate', { ascending: true });

    if (error) {
      console.error('Error fetching safety schools:', error);
      throw new Error(`Failed to fetch safety schools: ${error.message}`);
    }

    return (data || []).map(transformToSchool);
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

    return (data || []).map(transformToSchool);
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

    return (data || []).map(transformToSchool);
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
