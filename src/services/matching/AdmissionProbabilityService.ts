/**
 * Admission Probability Service
 * Phase 1.2: Service Layer with Supabase Integration
 *
 * Connects the pure calculation engine (admissionProbability.js) to the database.
 * Fetches school data from Supabase and calculates admission probabilities.
 */

import { supabase } from '../../lib/supabase';
import { calculateAdmissionProbability } from './admissionProbability';

/**
 * User profile for admission calculations
 */
export interface UserProfile {
  gpa: number;
  sat_score?: number | null;
  act_score?: number | null;
}

/**
 * School data from database
 */
interface SchoolData {
  id?: string;
  name: string;
  acceptance_rate: number | null;
  gpa_25?: number | null;
  gpa_75?: number | null;
  gpa_lower?: number | null;  // Alternative field name
  gpa_upper?: number | null;  // Alternative field name
  sat_25th?: number | null;
  sat_75th?: number | null;
  sat_lower?: number | null;  // Alternative field name
  sat_upper?: number | null;  // Alternative field name
  act_25th?: number | null;
  act_75th?: number | null;
  act_lower?: number | null;  // Alternative field name
  act_upper?: number | null;  // Alternative field name
}

/**
 * Result of admission probability calculation
 */
export interface AdmissionProbabilityResult {
  probability: number;
  category: string;
  factors: {
    gpa: number;
    testScore: number;
    base: number;
  };
  metadata: {
    gpaDataSource: string;
    testScoreDataSource: string;
    schoolName: string;
  };
  schoolName?: string;
  error?: string;
}

/**
 * Cache for school data (5 minute TTL)
 */
const schoolDataCache = new Map<string, { data: SchoolData[], timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Admission Probability Service
 *
 * Provides methods to calculate admission probabilities for schools
 * by fetching data from Supabase and using the core algorithm.
 */
export class AdmissionProbabilityService {

  /**
   * Calculate admission probability for a single school by name
   */
  static async calculateForSchool(
    userProfile: UserProfile,
    schoolName: string
  ): Promise<AdmissionProbabilityResult> {
    try {
      // Validate inputs
      if (!userProfile || !schoolName) {
        return {
          probability: 0,
          category: 'unknown',
          factors: { gpa: 0, testScore: 0, base: 0 },
          metadata: { gpaDataSource: 'none', testScoreDataSource: 'none', schoolName: '' },
          error: 'Missing user profile or school name'
        };
      }

      // Fetch school data
      const schools = await this.getSchoolData(schoolName);

      if (!schools || schools.length === 0) {
        return {
          probability: 0,
          category: 'unknown',
          factors: { gpa: 0, testScore: 0, base: 0 },
          metadata: { gpaDataSource: 'none', testScoreDataSource: 'none', schoolName },
          error: `School '${schoolName}' not found in database`
        };
      }

      const schoolData = schools[0];

      // Transform to format expected by core algorithm
      const transformedSchool = this.transformSchoolData(schoolData);

      // Calculate using core algorithm
      const result = calculateAdmissionProbability(userProfile, transformedSchool);

      return {
        ...result,
        schoolName: schoolData.name
      };
    } catch (error) {
      console.error('Error calculating admission probability:', error);
      return {
        probability: 0,
        category: 'unknown',
        factors: { gpa: 0, testScore: 0, base: 0 },
        metadata: { gpaDataSource: 'none', testScoreDataSource: 'none', schoolName },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Calculate admission probability by school ID
   */
  static async calculateForSchoolId(
    userProfile: UserProfile,
    schoolId: string
  ): Promise<AdmissionProbabilityResult> {
    try {
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single();

      if (error || !data) {
        return {
          probability: 0,
          category: 'unknown',
          factors: { gpa: 0, testScore: 0, base: 0 },
          metadata: { gpaDataSource: 'none', testScoreDataSource: 'none', schoolName: '' },
          error: 'School not found'
        };
      }

      const transformedSchool = this.transformSchoolData(data);
      const result = calculateAdmissionProbability(userProfile, transformedSchool);

      return {
        ...result,
        schoolName: data.name
      };
    } catch (error) {
      console.error('Error calculating admission probability by ID:', error);
      return {
        probability: 0,
        category: 'unknown',
        factors: { gpa: 0, testScore: 0, base: 0 },
        metadata: { gpaDataSource: 'none', testScoreDataSource: 'none', schoolName: '' },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Calculate admission probabilities for multiple schools
   */
  static async calculateForMultipleSchools(
    userProfile: UserProfile,
    schoolNames: string[]
  ): Promise<AdmissionProbabilityResult[]> {
    if (!schoolNames || schoolNames.length === 0) {
      return [];
    }

    // Calculate for each school (in parallel for performance)
    const promises = schoolNames.map(schoolName =>
      this.calculateForSchool(userProfile, schoolName)
    );

    return Promise.all(promises);
  }

  /**
   * Fetch school data from Supabase (with caching)
   */
  private static async getSchoolData(schoolName: string): Promise<SchoolData[]> {
    // Check cache first
    const cached = schoolDataCache.get(schoolName);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    // Fetch from database
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .ilike('name', schoolName)
      .limit(1);

    if (error) {
      console.error('Error fetching school data:', error);
      return [];
    }

    // Cache the result
    if (data) {
      schoolDataCache.set(schoolName, {
        data: data as SchoolData[],
        timestamp: Date.now()
      });
    }

    return (data as SchoolData[]) || [];
  }

  /**
   * Transform database schema to algorithm format
   * Handles multiple possible field names (hybrid naming)
   */
  private static transformSchoolData(school: any): any {
    return {
      name: school.name,
      // FIX: Database stores acceptance_rate as percentage (3.91 = 3.91%)
      // Algorithm expects decimal (0.0391), so divide by 100
      acceptance_rate: school.acceptance_rate ? school.acceptance_rate / 100 : null,

      // GPA - try multiple field names
      gpa_lower: school.gpa_lower || school.gpa_25 || school.gpa_25th || null,
      gpa_upper: school.gpa_upper || school.gpa_75 || school.gpa_75th || null,

      // SAT - try multiple field names
      sat_25th: school.sat_25th || school.sat_lower || school.sat_25 || null,
      sat_75th: school.sat_75th || school.sat_upper || school.sat_75 || null,

      // ACT - try multiple field names
      act_25th: school.act_25th || school.act_lower || school.act_25 || null,
      act_75th: school.act_75th || school.act_upper || school.act_75 || null,
    };
  }

  /**
   * Clear the cache (useful for testing)
   */
  static clearCache(): void {
    schoolDataCache.clear();
  }
}
