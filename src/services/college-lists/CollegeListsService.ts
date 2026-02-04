/**
 * College Lists Service
 *
 * Service for managing college lists, list schools, comparisons, and preferences.
 * Provides smart categorization and list balancing recommendations.
 *
 * Component #46: College Lists System
 */

import { supabase } from '../../lib/supabase';
import { normalizeAcceptanceRate } from '../schools/SchoolService';
import {
  CollegeList,
  ListSchool,
  SchoolComparison,
  ListPreferences,
  ListStats,
  CategoryRecommendation,
  ListBalanceRecommendation,
  ApplicationPipeline,
  SchoolCardData,
  transformCollegeListFromDB,
  transformListSchoolFromDB,
  transformSchoolComparisonFromDB,
  transformListPreferencesFromDB
} from '../../types/college-lists';

function normalizeThreshold(value: number | undefined, fallback: number): number {
  if (value == null || !Number.isFinite(value)) return fallback;
  return value <= 1 ? value * 100 : value;
}

export class CollegeListsService {
  // ==================== COLLEGE LISTS ====================

  /**
   * Create a new college list
   */
  static async createList(
    userId: string,
    name: string,
    listType?: 'reach' | 'match' | 'safety' | 'preferred' | 'custom',
    description?: string
  ): Promise<CollegeList> {
    const { data, error } = await supabase
      .from('college_lists')
      .insert([
        {
          user_id: userId,
          name,
          list_type: listType,
          description,
          is_active: true,
          sort_order: 0
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return transformCollegeListFromDB(data);
  }

  /**
   * Get all lists for a user
   */
  static async getUserLists(userId: string): Promise<CollegeList[]> {
    const { data, error } = await supabase
      .from('college_lists')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return data.map(transformCollegeListFromDB);
  }

  /**
   * Get active lists only
   */
  static async getActiveLists(userId: string): Promise<CollegeList[]> {
    const { data, error } = await supabase
      .from('college_lists')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return data.map(transformCollegeListFromDB);
  }

  /**
   * Update a list
   */
  static async updateList(
    listId: string,
    updates: Partial<Omit<CollegeList, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<CollegeList> {
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.listType !== undefined) dbUpdates.list_type = updates.listType;
    if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
    if (updates.sortOrder !== undefined) dbUpdates.sort_order = updates.sortOrder;

    const { data, error } = await supabase
      .from('college_lists')
      .update(dbUpdates)
      .eq('id', listId)
      .select()
      .single();

    if (error) throw error;
    return transformCollegeListFromDB(data);
  }

  /**
   * Delete a list (CASCADE will delete associated schools)
   */
  static async deleteList(listId: string): Promise<void> {
    const { error } = await supabase
      .from('college_lists')
      .delete()
      .eq('id', listId);

    if (error) throw error;
  }

  // ==================== LIST SCHOOLS ====================

  /**
   * Add a school to a list
   */
  static async addSchoolToList(
    userId: string,
    listId: string,
    schoolId: string,
    schoolName: string,
    options?: {
      category?: 'reach' | 'match' | 'safety';
      priority?: number;
      interestLevel?: number;
      notes?: string;
      tags?: string[];
      deadline?: Date;
    }
  ): Promise<ListSchool> {
    const { data, error } = await supabase
      .from('list_schools')
      .insert([
        {
          list_id: listId,
          user_id: userId,
          school_id: schoolId,
          school_name: schoolName,
          category: options?.category,
          priority: options?.priority || 0,
          interest_level: options?.interestLevel || 0,
          notes: options?.notes,
          tags: options?.tags,
          deadline: options?.deadline?.toISOString(),
          application_status: 'not_started'
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return transformListSchoolFromDB(data);
  }

  /**
   * Get all schools in a list
   */
  static async getListSchools(listId: string): Promise<ListSchool[]> {
    const { data, error } = await supabase
      .from('list_schools')
      .select('*')
      .eq('list_id', listId)
      .order('priority', { ascending: false })
      .order('school_name', { ascending: true });

    if (error) throw error;
    return data.map(transformListSchoolFromDB);
  }

  /**
   * Get all schools for a user across all lists
   */
  static async getAllUserSchools(userId: string): Promise<ListSchool[]> {
    const { data, error } = await supabase
      .from('list_schools')
      .select('*')
      .eq('user_id', userId)
      .order('added_date', { ascending: false });

    if (error) throw error;
    return data.map(transformListSchoolFromDB);
  }

  /**
   * Get schools by category
   */
  static async getSchoolsByCategory(
    userId: string,
    category: 'reach' | 'match' | 'safety'
  ): Promise<ListSchool[]> {
    const { data, error } = await supabase
      .from('list_schools')
      .select('*')
      .eq('user_id', userId)
      .eq('category', category)
      .order('priority', { ascending: false });

    if (error) throw error;
    return data.map(transformListSchoolFromDB);
  }

  /**
   * Update a list school
   */
  static async updateListSchool(
    schoolId: string,
    updates: Partial<Omit<ListSchool, 'id' | 'listId' | 'userId' | 'schoolId' | 'createdAt' | 'updatedAt'>>
  ): Promise<ListSchool> {
    const dbUpdates: any = {};
    if (updates.schoolName !== undefined) dbUpdates.school_name = updates.schoolName;
    if (updates.category !== undefined) dbUpdates.category = updates.category;
    if (updates.applicationStatus !== undefined) dbUpdates.application_status = updates.applicationStatus;
    if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
    if (updates.interestLevel !== undefined) dbUpdates.interest_level = updates.interestLevel;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
    if (updates.deadline !== undefined) dbUpdates.deadline = updates.deadline?.toISOString();
    if (updates.decisionDate !== undefined) dbUpdates.decision_date = updates.decisionDate?.toISOString();

    const { data, error } = await supabase
      .from('list_schools')
      .update(dbUpdates)
      .eq('id', schoolId)
      .select()
      .single();

    if (error) throw error;
    return transformListSchoolFromDB(data);
  }

  /**
   * Remove a school from a list
   */
  static async removeSchoolFromList(schoolId: string): Promise<void> {
    const { error } = await supabase
      .from('list_schools')
      .delete()
      .eq('id', schoolId);

    if (error) throw error;
  }

  /**
   * Update application status
   */
  static async updateApplicationStatus(
    schoolId: string,
    status: 'not_started' | 'in_progress' | 'submitted' | 'accepted' | 'rejected' | 'deferred' | 'waitlisted',
    decisionDate?: Date
  ): Promise<ListSchool> {
    const updates: any = { application_status: status };
    if (decisionDate) {
      updates.decision_date = decisionDate.toISOString();
    }

    const { data, error } = await supabase
      .from('list_schools')
      .update(updates)
      .eq('id', schoolId)
      .select()
      .single();

    if (error) throw error;
    return transformListSchoolFromDB(data);
  }

  // ==================== SMART CATEGORIZATION ====================

  /**
   * Categorize a school based on student profile and school acceptance rate
   */
  static categorizeSchool(
    acceptanceRate: number,
    studentProfile: {
      gpa: number;
      satScore?: number;
      actScore?: number;
    },
    preferences?: ListPreferences
  ): CategoryRecommendation {
    const reachThreshold = normalizeThreshold(preferences?.defaultReachThreshold, 30);
    const matchThreshold = normalizeThreshold(preferences?.defaultMatchThreshold, 50);
    const normalizedRate = normalizeAcceptanceRate(acceptanceRate);
    const effectiveRate = normalizedRate ?? 50;

    // Basic categorization by acceptance rate
    let baseCategory: 'reach' | 'match' | 'safety';
    if (effectiveRate < reachThreshold) {
      baseCategory = 'reach';
    } else if (effectiveRate < matchThreshold) {
      baseCategory = 'match';
    } else {
      baseCategory = 'safety';
    }

    // Adjust based on student profile strength
    const profileStrength = this.calculateProfileStrength(studentProfile);

    let recommendedCategory = baseCategory;
    let confidence = 0.7; // Base confidence
    let reasoning = `School has ${effectiveRate.toFixed(1)}% acceptance rate.`;

    // Strong profile can upgrade category
    if (profileStrength >= 0.85 && baseCategory === 'reach') {
      recommendedCategory = 'match';
      confidence = 0.75;
      reasoning += ' Your strong academic profile makes this more of a match school.';
    } else if (profileStrength >= 0.90 && baseCategory === 'match') {
      recommendedCategory = 'safety';
      confidence = 0.8;
      reasoning += ' Your excellent profile makes this a safety school.';
    }
    // Weak profile can downgrade category
    else if (profileStrength < 0.60 && baseCategory === 'match') {
      recommendedCategory = 'reach';
      confidence = 0.65;
      reasoning += ' Given your current profile, this may be more of a reach.';
    } else if (profileStrength < 0.50 && baseCategory === 'safety') {
      recommendedCategory = 'match';
      confidence = 0.7;
      reasoning += ' Your profile suggests this is more of a match than a safety.';
    } else {
      reasoning += ` Based on your profile, this appears to be a ${baseCategory} school.`;
    }

    return {
      schoolId: '',
      schoolName: '',
      acceptanceRate: effectiveRate,
      recommendedCategory,
      confidence,
      reasoning
    };
  }

  /**
   * Calculate overall profile strength (0-1 scale)
   */
  private static calculateProfileStrength(profile: {
    gpa: number;
    satScore?: number;
    actScore?: number;
  }): number {
    // GPA component (out of 4.0, weighted 50%)
    const gpaScore = Math.min(profile.gpa / 4.0, 1.0) * 0.5;

    // Test score component (weighted 50%)
    let testScore = 0;
    if (profile.satScore) {
      // SAT out of 1600
      testScore = Math.min(profile.satScore / 1600, 1.0) * 0.5;
    } else if (profile.actScore) {
      // ACT out of 36
      testScore = Math.min(profile.actScore / 36, 1.0) * 0.5;
    } else {
      // No test score - use GPA only
      testScore = gpaScore;
    }

    return Math.min(gpaScore + testScore, 1.0);
  }

  /**
   * Auto-categorize all schools for a user
   */
  static async autoCategorizeSchools(
    userId: string,
    studentProfile: {
      gpa: number;
      satScore?: number;
      actScore?: number;
    }
  ): Promise<ListSchool[]> {
    const schools = await this.getAllUserSchools(userId);
    const preferences = await this.getUserPreferences(userId);

    const updates: Promise<ListSchool>[] = [];

    for (const school of schools) {
      // Get school data from schools table to get acceptance rate
      const { data: schoolData } = await supabase
        .from('schools')
        .select('acceptance_rate')
        .eq('id', school.schoolId)
        .single();

      const normalizedRate = normalizeAcceptanceRate(schoolData?.acceptance_rate);
      if (typeof normalizedRate === 'number') {
        const recommendation = this.categorizeSchool(
          normalizedRate,
          studentProfile,
          preferences
        );

        // Update category if different
        if (school.category !== recommendation.recommendedCategory) {
          updates.push(
            this.updateListSchool(school.id, {
              category: recommendation.recommendedCategory
            })
          );
        }
      }
    }

    return Promise.all(updates);
  }

  // ==================== LIST STATISTICS ====================

  /**
   * Calculate statistics for a list
   */
  static async getListStats(listId: string): Promise<ListStats> {
    const schools = await this.getListSchools(listId);

    const stats: ListStats = {
      totalSchools: schools.length,
      reachCount: schools.filter(s => s.category === 'reach').length,
      matchCount: schools.filter(s => s.category === 'match').length,
      safetyCount: schools.filter(s => s.category === 'safety').length,
      notStartedCount: schools.filter(s => s.applicationStatus === 'not_started').length,
      inProgressCount: schools.filter(s => s.applicationStatus === 'in_progress').length,
      submittedCount: schools.filter(s => s.applicationStatus === 'submitted').length,
      acceptedCount: schools.filter(s => s.applicationStatus === 'accepted').length,
      rejectedCount: schools.filter(s => s.applicationStatus === 'rejected').length,
      deferredCount: schools.filter(s => s.applicationStatus === 'deferred').length,
      waitlistedCount: schools.filter(s => s.applicationStatus === 'waitlisted').length,
      upcomingDeadlines: schools
        .filter(s => s.deadline && s.deadline > new Date())
        .map(s => s.deadline!)
        .sort((a, b) => a.getTime() - b.getTime()),
      recentDecisions: schools
        .filter(s => s.decisionDate)
        .map(s => s.decisionDate!)
        .sort((a, b) => b.getTime() - a.getTime())
    };

    // Calculate average acceptance rate if available
    const schoolIds = schools.map(s => s.schoolId);
    if (schoolIds.length > 0) {
      const { data } = await supabase
        .from('schools')
        .select('acceptance_rate')
        .in('id', schoolIds);

      if (data && data.length > 0) {
        const rates = data
          .map(d => normalizeAcceptanceRate(d.acceptance_rate))
          .filter((rate): rate is number => typeof rate === 'number');
        if (rates.length > 0) {
          stats.averageAcceptanceRate =
            rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
        }
      }
    }

    return stats;
  }

  /**
   * Get list balance recommendations
   */
  static getListBalanceRecommendation(stats: ListStats): ListBalanceRecommendation {
    const { reachCount, matchCount, safetyCount } = stats;

    // Ideal balance: 3-4 reaches, 4-6 matches, 2-3 safeties (total 9-13 schools)
    const recommendedReach = 3;
    const recommendedMatch = 5;
    const recommendedSafety = 2;

    const isBalanced =
      reachCount >= 2 &&
      reachCount <= 5 &&
      matchCount >= 3 &&
      matchCount <= 7 &&
      safetyCount >= 2 &&
      safetyCount <= 4;

    const suggestions: string[] = [];

    if (reachCount < 2) {
      suggestions.push('Add more reach schools to challenge yourself.');
    } else if (reachCount > 5) {
      suggestions.push('Consider reducing reach schools to focus on more realistic options.');
    }

    if (matchCount < 3) {
      suggestions.push('Add more match schools - these are your most likely acceptances.');
    } else if (matchCount > 7) {
      suggestions.push('You may have too many match schools. Consider narrowing down.');
    }

    if (safetyCount < 2) {
      suggestions.push('IMPORTANT: Add at least 2 safety schools you would be happy to attend.');
    } else if (safetyCount > 4) {
      suggestions.push('You have plenty of safety schools. Consider focusing on reaches and matches.');
    }

    if (stats.totalSchools < 8) {
      suggestions.push('Your list is quite small. Consider adding more schools for better chances.');
    } else if (stats.totalSchools > 15) {
      suggestions.push('Your list is quite large. Consider narrowing down to focus your efforts.');
    }

    if (isBalanced && suggestions.length === 0) {
      suggestions.push('Your list is well-balanced! Good mix of reach, match, and safety schools.');
    }

    return {
      isBalanced,
      reachCount,
      matchCount,
      safetyCount,
      recommendedReach,
      recommendedMatch,
      recommendedSafety,
      suggestions
    };
  }

  // ==================== APPLICATION PIPELINE ====================

  /**
   * Get application pipeline view
   */
  static async getApplicationPipeline(userId: string): Promise<ApplicationPipeline> {
    const schools = await this.getAllUserSchools(userId);

    const byStatus = {
      notStarted: schools.filter(s => s.applicationStatus === 'not_started'),
      inProgress: schools.filter(s => s.applicationStatus === 'in_progress'),
      submitted: schools.filter(s => s.applicationStatus === 'submitted'),
      accepted: schools.filter(s => s.applicationStatus === 'accepted'),
      rejected: schools.filter(s => s.applicationStatus === 'rejected'),
      deferred: schools.filter(s => s.applicationStatus === 'deferred'),
      waitlisted: schools.filter(s => s.applicationStatus === 'waitlisted')
    };

    const upcomingDeadlines = schools
      .filter(s => s.deadline && s.deadline > new Date())
      .map(s => ({
        school: s,
        deadline: s.deadline!,
        daysUntil: Math.ceil(
          (s.deadline!.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        )
      }))
      .sort((a, b) => a.deadline.getTime() - b.deadline.getTime());

    const completionPercentage =
      schools.length > 0
        ? Math.round(
            ((byStatus.submitted.length +
              byStatus.accepted.length +
              byStatus.rejected.length) /
              schools.length) *
              100
          )
        : 0;

    return {
      userId,
      totalSchools: schools.length,
      byStatus,
      upcomingDeadlines,
      completionPercentage
    };
  }

  // ==================== SCHOOL COMPARISONS ====================

  /**
   * Create a school comparison
   */
  static async createComparison(
    userId: string,
    comparisonName: string,
    schoolIds: string[],
    comparisonCriteria?: Record<string, any>,
    notes?: string
  ): Promise<SchoolComparison> {
    const { data, error } = await supabase
      .from('school_comparisons')
      .insert([
        {
          user_id: userId,
          comparison_name: comparisonName,
          school_ids: schoolIds,
          comparison_criteria: comparisonCriteria,
          notes
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return transformSchoolComparisonFromDB(data);
  }

  /**
   * Get all comparisons for a user
   */
  static async getUserComparisons(userId: string): Promise<SchoolComparison[]> {
    const { data, error } = await supabase
      .from('school_comparisons')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data.map(transformSchoolComparisonFromDB);
  }

  /**
   * Delete a comparison
   */
  static async deleteComparison(comparisonId: string): Promise<void> {
    const { error } = await supabase
      .from('school_comparisons')
      .delete()
      .eq('id', comparisonId);

    if (error) throw error;
  }

  // ==================== LIST PREFERENCES ====================

  /**
   * Get user preferences (or create default)
   */
  static async getUserPreferences(userId: string): Promise<ListPreferences> {
    const { data, error } = await supabase
      .from('list_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // Create default preferences
      return this.createDefaultPreferences(userId);
    }

    return transformListPreferencesFromDB(data);
  }

  /**
   * Create default preferences
   */
  static async createDefaultPreferences(userId: string): Promise<ListPreferences> {
    const { data, error } = await supabase
      .from('list_preferences')
      .insert([
        {
          user_id: userId,
          default_reach_threshold: 30,
          default_match_threshold: 50,
          default_safety_threshold: 100,
          auto_categorize: true,
          show_stats: true,
          preferred_list_view: 'grid'
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return transformListPreferencesFromDB(data);
  }

  /**
   * Update preferences
   */
  static async updatePreferences(
    userId: string,
    updates: Partial<Omit<ListPreferences, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<ListPreferences> {
    const dbUpdates: any = {};
    if (updates.defaultReachThreshold !== undefined)
      dbUpdates.default_reach_threshold = updates.defaultReachThreshold;
    if (updates.defaultMatchThreshold !== undefined)
      dbUpdates.default_match_threshold = updates.defaultMatchThreshold;
    if (updates.defaultSafetyThreshold !== undefined)
      dbUpdates.default_safety_threshold = updates.defaultSafetyThreshold;
    if (updates.autoCategorize !== undefined)
      dbUpdates.auto_categorize = updates.autoCategorize;
    if (updates.showStats !== undefined)
      dbUpdates.show_stats = updates.showStats;
    if (updates.preferredListView !== undefined)
      dbUpdates.preferred_list_view = updates.preferredListView;

    const { data, error } = await supabase
      .from('list_preferences')
      .update(dbUpdates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return transformListPreferencesFromDB(data);
  }
}

export default CollegeListsService;
