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
  ExplorationContext,
  MatchingIntelligence,
  GoalProgress,
  ScholarshipContext,
  IdentityGraphSummary,
  UnderclassmanContext,
  CounselingPreferences,
} from './contracts/CounselorContract';
import { getMockCounselorContext } from './contracts/CounselorContract';
import { getGradeMessaging } from '../../utils/gradeMessaging';
import { deriveCounselingStage } from './CounselingStageService';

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
      if (import.meta.env.DEV) console.log('[ContextAssembler] Using mock context');
      return getMockCounselorContext();
    }

    // Fetch all data in parallel (existing V1 fetchers — DO NOT MODIFY)
    const [profile, applications, essaysInProgress, recentActivity] = await Promise.all([
      this.fetchProfile(userId),
      this.fetchApplicationState(userId),
      this.fetchEssaysInProgress(userId),
      this.fetchBehavioralSignals(userId),
    ]);

    // ── Grade-conditional V2 fetching ──
    const grade = profile.grade;
    const isUnderclassman = grade <= 10;

    // Build V2 fetch list based on grade:
    // - Grade 9: skip matchingIntelligence and scholarships (irrelevant)
    // - Grade 10: skip scholarships
    // - Grade 11-12: fetch everything
    const v2Fetchers: [
      Promise<ExplorationContext | undefined>,
      Promise<MatchingIntelligence | undefined>,
      Promise<GoalProgress | undefined>,
      Promise<ScholarshipContext | undefined>,
      Promise<IdentityGraphSummary | undefined>,
    ] = [
      this.fetchExplorationContext(userId),
      grade === 9
        ? Promise.resolve(undefined)
        : this.fetchMatchingIntelligence(userId),
      this.fetchGoalProgress(userId),
      isUnderclassman
        ? Promise.resolve(undefined)
        : this.fetchScholarshipContext(userId),
      this.fetchGraphSummary(userId),
    ];

    // Enriched context (V2) — all optional, all isolated
    const [exploration, matching, goals, scholarships, graph] =
      await Promise.allSettled(v2Fetchers);

    // ── Build counseling preferences from gradeMessaging ──
    const gradeStr = `${grade}th` as '9th' | '10th' | '11th';
    const country = (profile.residencyCountry === 'India' ? 'India' : 'US') as 'US' | 'India';
    const messaging = getGradeMessaging(grade === 12 ? '12th' : gradeStr, country);
    const counselingPreferences: CounselingPreferences = {
      tone: messaging.validationTone,
      showAlternatives: messaging.showAlternatives,
      emphasizeTimeline: messaging.emphasizeTimeline,
      yearsRemaining: messaging.yearsRemaining,
    };

    // ── Build underclassman context for grades 9-10 ──
    const underclassmanContext = isUnderclassman
      ? this.buildUnderclassmanContext(grade, profile)
      : undefined;

    // ── Derive counseling stage (grades 9-11; grade 12 → undefined, server-derived) ──
    const resolvedGoalProgress = goals.status === 'fulfilled' ? goals.value : undefined;
    const resolvedExploration = exploration.status === 'fulfilled' ? exploration.value : undefined;
    const resolvedMatching = matching.status === 'fulfilled' ? matching.value : undefined;
    const counselingStage = deriveCounselingStage({
      grade,
      assessmentCompleted: resolvedExploration?.assessmentCompleted ?? false,
      goalCount: resolvedGoalProgress?.activeGoals?.length ?? 0,
      currentMonth: new Date().getMonth() + 1,  // 1-indexed
      testScoresAvailable: profile.testScoreRange !== null,
      collegeListSize: resolvedMatching?.topSchools?.length ?? 0,
    });

    return {
      studentContext: profile,
      // Omit applicationState for grades 9-10 (irrelevant, saves tokens, avoids LLM confusion)
      applicationState: isUnderclassman
        ? undefined
        : { ...applications, essaysInProgress },
      behavioralSignals: recentActivity,
      // V2 enriched context — undefined if fetch failed or skipped
      explorationContext: resolvedExploration,
      matchingIntelligence: resolvedMatching,
      goalProgress: resolvedGoalProgress,
      scholarshipContext: scholarships.status === 'fulfilled' ? scholarships.value : undefined,
      graphSummary: graph.status === 'fulfilled' ? graph.value : undefined,
      // V3 grade-aware context
      underclassmanContext,
      counselingPreferences,
      counselingStage,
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
  // ENRICHED CONTEXT FETCHERS (V2)
  // Each has its own try/catch → returns undefined on failure.
  // ============================================

  /**
   * Fetch exploration context from localStorage (underclassmen assessment results).
   */
  private static async fetchExplorationContext(_userId: string): Promise<ExplorationContext | undefined> {
    try {
      if (typeof localStorage === 'undefined') return undefined;

      // StorageHelper uses 'pathwise-' prefix — try both keyed and prefixed
      const raw =
        localStorage.getItem('pathwise-underclassmen_assessment_results') ||
        localStorage.getItem('underclassmen_assessment_results');
      if (!raw) return undefined;

      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return undefined;

      // Map MicroAssessmentResult fields → ExplorationContext contract
      // MicroAssessmentResult has: { grade, academicReadiness, testPrep, activities,
      //   careerMajor, collegeReadiness, overallScore, strengths, weaknesses, actionPlan, timeline }
      // ExplorationContext expects: { assessmentCompleted, riasecScores?, topInterests, explorationProfile? }
      return {
        assessmentCompleted: true,
        riasecScores: undefined, // RIASEC not implemented yet — undefined, not fake data
        topInterests: [
          ...(Array.isArray(data.careerMajor?.interests) ? data.careerMajor.interests : []),
          ...(Array.isArray(data.careerMajor?.careerPathways) ? data.careerMajor.careerPathways : []),
        ].filter((item): item is string => typeof item === 'string').slice(0, 10),
        explorationProfile: {
          strengthAreas: Array.isArray(data.strengths) ? data.strengths : [],
          growthAreas: Array.isArray(data.weaknesses) ? data.weaknesses : [],
          suggestedActivities: [
            ...(Array.isArray(data.activities?.recommendations) ? data.activities.recommendations : []),
            ...(Array.isArray(data.activities?.activityStrategy) ? data.activities.activityStrategy : []),
          ].filter((item): item is string => typeof item === 'string').slice(0, 5),
        },
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Fetch matching intelligence from list_schools (classified schools with fit data).
   */
  private static async fetchMatchingIntelligence(userId: string): Promise<MatchingIntelligence | undefined> {
    try {
      const { data: listSchools, error } = await supabase
        .from('list_schools')
        .select(`
          id,
          school_id,
          school_name,
          category,
          fit_score,
          dimension_scores,
          deal_breakers,
          smart_explanation,
          median_earnings_10yr,
          college_lists!inner(user_id)
        `)
        .eq('college_lists.user_id', userId);

      if (error || !listSchools || listSchools.length === 0) return undefined;

      // Sort by fit_score descending and pick top 5
      const sorted = [...listSchools]
        .filter((s: any) => s.fit_score != null)
        .sort((a: any, b: any) => (b.fit_score ?? 0) - (a.fit_score ?? 0))
        .slice(0, 5);

      if (sorted.length === 0) return undefined;

      const topSchools = sorted.map((s: any) => ({
        schoolName: s.school_name || 'Unknown',
        schoolId: s.school_id || s.id,
        classification: this.mapCategory(s.category),
        fitScore: s.fit_score ?? 0,
        dimensions: s.dimension_scores ?? {},
        dealBreakers: Array.isArray(s.deal_breakers) ? s.deal_breakers : [],
        explanation: s.smart_explanation || '',
        medianEarnings10yr: s.median_earnings_10yr ?? undefined,
      }));

      // Compute portfolio balance and grade
      const allSchools = listSchools;
      const hasReach = allSchools.some((s: any) => s.category === 'reach');
      const hasMatch = allSchools.some((s: any) => s.category === 'match' || s.category === 'target');
      const hasSafety = allSchools.some((s: any) => s.category === 'safety' || s.category === 'likely');
      const balanceScore = (hasReach ? 33 : 0) + (hasMatch ? 34 : 0) + (hasSafety ? 33 : 0);
      const grade = balanceScore === 100 ? 'A' : balanceScore >= 67 ? 'B' : balanceScore >= 33 ? 'C' : 'D';

      return {
        topSchools,
        portfolioBalanceScore: balanceScore,
        portfolioGrade: grade,
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Fetch goal progress from user_goals table.
   */
  private static async fetchGoalProgress(userId: string): Promise<GoalProgress | undefined> {
    try {
      const { data: goals, error } = await supabase
        .from('user_goals')
        .select('*')
        .eq('user_id', userId);

      if (error || !goals || goals.length === 0) return undefined;

      const active = goals.filter((g: any) => g.status !== 'completed' && g.status !== 'cancelled');
      const completed = goals.filter((g: any) => g.status === 'completed');

      // Detect stalled goals (not updated in 14+ days)
      const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
      const stalled = active
        .filter((g: any) => g.updated_at && new Date(g.updated_at).getTime() < twoWeeksAgo)
        .map((g: any) => g.target_school_name || g.title || g.id);

      const activeGoals = active.slice(0, 10).map((g: any) => ({
        id: g.id,
        title: g.target_school_name || g.title || 'Goal',
        category: g.priority || 'general',
        progress: g.progress?.completionPercentage ?? 0,
        nextAction: g.action_plan?.items?.[0]?.title || 'Review goal',
        dueDate: g.deadline ?? undefined,
      }));

      const totalGoals = goals.length;
      const completedCount = completed.length;
      const overallProgress = totalGoals > 0
        ? Math.round((completedCount / totalGoals) * 100)
        : 0;

      return {
        activeGoals,
        completedGoalCount: completedCount,
        stalledGoals: stalled,
        overallProgress,
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Fetch scholarship context from scholarship_applications.
   */
  private static async fetchScholarshipContext(userId: string): Promise<ScholarshipContext | undefined> {
    try {
      const { data: apps, error } = await supabase
        .from('scholarship_applications')
        .select('id, scholarship_name, amount, deadline, match_score, status')
        .eq('user_id', userId)
        .order('match_score', { ascending: false });

      if (error || !apps || apps.length === 0) return undefined;

      const totalAid = apps.reduce((sum: number, a: any) => sum + (a.amount ?? 0), 0);

      // Find nearest deadline among non-submitted
      const pending = apps.filter((a: any) => a.status !== 'submitted' && a.deadline);
      const nearestDeadline = pending.length > 0
        ? pending.sort((a: any, b: any) => (a.deadline > b.deadline ? 1 : -1))[0].deadline
        : undefined;

      const topMatches = apps.slice(0, 5).map((a: any) => ({
        name: a.scholarship_name || 'Scholarship',
        amount: a.amount ?? 0,
        deadline: a.deadline || '',
        matchScore: a.match_score ?? 0,
      }));

      return {
        matchedCount: apps.length,
        totalPotentialAid: totalAid,
        nearestDeadline,
        topMatches,
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Fetch Identity Graph V0 summary from users.behavioral_profile JSONB.
   */
  private static async fetchGraphSummary(userId: string): Promise<IdentityGraphSummary | undefined> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('behavioral_profile')
        .eq('id', userId)
        .maybeSingle();

      if (error || !data || !data.behavioral_profile) return undefined;

      const bp = data.behavioral_profile;

      // Only return if there's meaningful data
      if (typeof bp !== 'object' || Object.keys(bp).length === 0) return undefined;

      return {
        engagementScore: bp.engagementScore ?? 0,
        lastCounselorAt: bp.lastCounselorAt ?? undefined,
        topicsDiscussed: Array.isArray(bp.topicsDiscussed) ? bp.topicsDiscussed : [],
        procrastinationSignals: Array.isArray(bp.procrastinationSignals) ? bp.procrastinationSignals : [],
        nudgePreference: bp.nudgePreference ?? 'gentle',
        interactionCount: bp.interactionCount ?? 0,
      };
    } catch {
      return undefined;
    }
  }

  // ── Enriched context helpers ─────────────────────────────

  private static mapCategory(category: string): 'reach' | 'match' | 'safety' {
    switch (category) {
      case 'reach': return 'reach';
      case 'match': case 'target': return 'match';
      case 'safety': case 'likely': return 'safety';
      default: return 'match';
    }
  }

  /**
   * Build underclassman-specific context for grades 9-10.
   * Uses data already available in the profile — no additional DB queries.
   */
  private static buildUnderclassmanContext(
    grade: 9 | 10 | 11 | 12,
    profile: StudentContext,
  ): UnderclassmanContext {
    const ctx: UnderclassmanContext = {};

    if (grade === 9) {
      // Grade 9: focus on course rigor and activity breadth
      ctx.courseRigor = {
        currentHonorsAP: 0,           // Will be enriched when course data is available
        availableNext: [],             // Will be enriched when course catalog is available
      };
      ctx.activityBreadth = {
        count: 0,                      // Will be enriched when activity tracking is available
        categories: [],
      };
    }

    if (grade === 10) {
      // Grade 10: PSAT awareness and activity depth
      const hasTestScores = profile.testScoreRange !== null;
      ctx.psatStatus = hasTestScores ? 'completed' : 'not-taken';
      ctx.psatScore = undefined;       // PSAT-specific score not yet tracked separately
      ctx.activityDepth = {
        activities: [],                // Will be enriched when activity tracking is available
        leadershipRoles: 0,
      };
      ctx.collegePreferences = {
        size: undefined,
        location: undefined,
        vibe: undefined,
      };
    }

    return ctx;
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
