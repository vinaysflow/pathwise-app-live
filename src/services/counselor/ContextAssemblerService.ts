/**
 * Context Assembler Service
 *
 * Assembles the CounselorClientContext from PathWiz's Supabase database.
 * This is the bridge between PathWiz's data model and Vidya's contract.
 *
 * PathWiz owns all data fetching — Vidya never queries our database.
 * This service fetches from: users, college_lists, list_schools, essays, etc.
 * and maps them to the CounselorClientContext shape.
 *
 * Usage:
 *   const context = await ContextAssemblerService.assembleContext(userId);
 *   // Then pass `context` as `clientContext` to the CounselorService
 */

import { supabase } from '../../lib/supabase';
import type {
  CounselorClientContext,
  StudentContext,
  ApplicationState,
  BehavioralSignals,
} from './contracts/CounselorContract';
import { getMockCounselorContext } from './contracts/CounselorContract';

// ============================================
// SERVICE
// ============================================

export class ContextAssemblerService {
  /**
   * Assemble the full CounselorClientContext for a user.
   *
   * Fetches from multiple tables in parallel and maps to the contract shape.
   * Returns mock data in development when VITE_USE_MOCK_COUNSELOR_CONTEXT=true.
   *
   * @param userId - The authenticated user's ID
   */
  static async assembleContext(userId: string): Promise<CounselorClientContext> {
    // Mock mode for local development
    if (import.meta.env.VITE_USE_MOCK_COUNSELOR_CONTEXT === 'true') {
      console.log('[ContextAssembler] Using mock context');
      return getMockCounselorContext();
    }

    // Fetch all data in parallel
    const [profile, applications, essaysInProgress, recentActivity] = await Promise.all([
      this.fetchProfile(userId),
      this.fetchApplicationState(userId),
      this.fetchEssaysInProgress(userId),
      this.fetchBehavioralSignals(userId),
    ]);

    return {
      studentContext: profile,
      applicationState: {
        ...applications,
        essaysInProgress,
      },
      behavioralSignals: recentActivity,
    };
  }

  // ============================================
  // PRIVATE DATA FETCHERS
  // ============================================

  /**
   * Fetch student profile from the users table.
   * Maps PathWiz fields to the StudentContext shape.
   */
  private static async fetchProfile(userId: string): Promise<StudentContext> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      console.warn('[ContextAssembler] Could not fetch profile, using defaults');
      return this.getDefaultStudentContext();
    }

    // Map PathWiz user fields to contract
    const grade = this.parseGrade(data.grade);
    return {
      grade,
      gradeLevel: this.gradeToLevel(grade),
      gpaRange: this.parseRange(data.gpa_range ?? data.gpa),
      testScoreRange: this.parseTestScores(data),
      testType: data.test_type || null,
      state: data.state || null,
      residencyCountry: data.residency_country || data.country || 'US',
      majorInterests: this.parseArray(data.major_interests ?? data.intended_major),
      budget: data.budget || null,
      firstGeneration: data.first_generation ?? data.first_gen ?? false,
      internationalStatus: data.international_status ?? data.is_international ?? false,
      educationSystem: data.education_system || 'US',
      disabilityStatus: data.disability_status ?? false,
      iepActive: data.iep_active ?? false,
      accommodations: this.parseArray(data.accommodations),
    };
  }

  /**
   * Fetch application state from college_lists and list_schools.
   */
  private static async fetchApplicationState(userId: string): Promise<Omit<ApplicationState, 'essaysInProgress'>> {
    try {
      // Fetch all schools from user's lists with their categories
      const { data: listSchools, error } = await supabase
        .from('list_schools')
        .select(`
          id,
          school_name,
          category,
          status,
          deadline,
          deadline_type,
          college_lists!inner(user_id)
        `)
        .eq('college_lists.user_id', userId);

      if (error || !listSchools) {
        return this.getDefaultApplicationState();
      }

      const total = listSchools.length;
      const submitted = listSchools.filter((s: any) => s.status === 'submitted' || s.status === 'applied').length;
      const reach = listSchools.filter((s: any) => s.category === 'reach').length;
      const match = listSchools.filter((s: any) => s.category === 'match' || s.category === 'target').length;
      const safety = listSchools.filter((s: any) => s.category === 'safety' || s.category === 'likely').length;

      // Calculate portfolio balance (simple version)
      const portfolioBalance = total > 0
        ? Math.min(100, Math.round(
            (reach > 0 ? 33 : 0) +
            (match > 0 ? 34 : 0) +
            (safety > 0 ? 33 : 0)
          ))
        : 0;

      // Get upcoming deadlines (next 5)
      const now = new Date().toISOString();
      const upcomingDeadlines = listSchools
        .filter((s: any) => s.deadline && s.deadline > now && s.status !== 'submitted')
        .sort((a: any, b: any) => (a.deadline > b.deadline ? 1 : -1))
        .slice(0, 5)
        .map((s: any) => ({
          school: s.school_name || 'Unknown School',
          date: s.deadline,
          type: s.deadline_type || 'Regular Decision',
        }));

      return {
        totalApplications: total,
        submittedCount: submitted,
        reachCount: reach,
        matchCount: match,
        safetyCount: safety,
        portfolioBalanceScore: portfolioBalance,
        upcomingDeadlines,
      };
    } catch (err) {
      console.warn('[ContextAssembler] Error fetching application state:', err);
      return this.getDefaultApplicationState();
    }
  }

  /**
   * Fetch essays currently in progress.
   */
  private static async fetchEssaysInProgress(userId: string): Promise<ApplicationState['essaysInProgress']> {
    try {
      const { data: essays, error } = await supabase
        .from('essays')
        .select('id, school_name, prompt, content, word_count, status')
        .eq('user_id', userId)
        .in('status', ['draft', 'in_progress', 'writing'])
        .order('updated_at', { ascending: false })
        .limit(10);

      if (error || !essays) return [];

      return essays.map((e: any) => ({
        school: e.school_name || 'Unknown',
        prompt: (e.prompt || '').slice(0, 200),
        wordCount: e.word_count || (e.content ? e.content.split(/\s+/).length : 0),
      }));
    } catch {
      return [];
    }
  }

  /**
   * Fetch behavioral signals from recent activity.
   */
  private static async fetchBehavioralSignals(userId: string): Promise<BehavioralSignals | undefined> {
    try {
      const { data: user, error } = await supabase
        .from('users')
        .select('updated_at, last_active_at')
        .eq('id', userId)
        .maybeSingle();

      if (error || !user) return undefined;

      const lastActive = user.last_active_at || user.updated_at || new Date().toISOString();

      // Calculate days since last essay edit
      const { data: lastEssay } = await supabase
        .from('essays')
        .select('updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const daysSinceLastEdit = lastEssay?.updated_at
        ? Math.floor((Date.now() - new Date(lastEssay.updated_at).getTime()) / (1000 * 60 * 60 * 24))
        : null;

      // Determine engagement level
      const daysSinceActive = Math.floor(
        (Date.now() - new Date(lastActive).getTime()) / (1000 * 60 * 60 * 24)
      );
      const engagementLevel: 'high' | 'medium' | 'low' =
        daysSinceActive <= 1 ? 'high' :
        daysSinceActive <= 7 ? 'medium' :
        'low';

      return {
        lastActiveAt: lastActive,
        engagementLevel,
        daysSinceLastEssayEdit: daysSinceLastEdit,
      };
    } catch {
      return undefined;
    }
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  private static parseGrade(value: any): 9 | 10 | 11 | 12 {
    const num = parseInt(String(value), 10);
    if (num >= 9 && num <= 12) return num as 9 | 10 | 11 | 12;
    return 11; // Default to junior
  }

  private static gradeToLevel(grade: number): 'freshman' | 'sophomore' | 'junior' | 'senior' {
    switch (grade) {
      case 9: return 'freshman';
      case 10: return 'sophomore';
      case 11: return 'junior';
      case 12: return 'senior';
      default: return 'junior';
    }
  }

  private static parseRange(value: any): [number, number] | null {
    if (Array.isArray(value) && value.length === 2) return value as [number, number];
    if (typeof value === 'number') return [value, value];
    if (typeof value === 'string') {
      const parts = value.split('-').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) return parts as [number, number];
      const single = parseFloat(value);
      if (!isNaN(single)) return [single, single];
    }
    return null;
  }

  private static parseTestScores(data: any): StudentContext['testScoreRange'] {
    const result: { sat?: [number, number]; act?: [number, number] } = {};

    const satRange = this.parseRange(data.sat_score ?? data.sat_range ?? data.sat);
    const actRange = this.parseRange(data.act_score ?? data.act_range ?? data.act);

    if (satRange) result.sat = satRange;
    if (actRange) result.act = actRange;

    return Object.keys(result).length > 0 ? result : null;
  }

  private static parseArray(value: any): string[] {
    if (Array.isArray(value)) return value.filter(Boolean).map(String);
    if (typeof value === 'string' && value.length > 0) {
      return value.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
  }

  private static getDefaultStudentContext(): StudentContext {
    return {
      grade: 11,
      gradeLevel: 'junior',
      gpaRange: null,
      testScoreRange: null,
      testType: null,
      state: null,
      residencyCountry: 'US',
      majorInterests: [],
      budget: null,
      firstGeneration: false,
      internationalStatus: false,
      educationSystem: null,
      disabilityStatus: false,
      iepActive: false,
      accommodations: null,
    };
  }

  private static getDefaultApplicationState(): Omit<ApplicationState, 'essaysInProgress'> {
    return {
      totalApplications: 0,
      submittedCount: 0,
      reachCount: 0,
      matchCount: 0,
      safetyCount: 0,
      portfolioBalanceScore: 0,
      upcomingDeadlines: [],
    };
  }
}
