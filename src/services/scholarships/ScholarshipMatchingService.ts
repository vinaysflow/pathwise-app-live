/**
 * Scholarship Matching Service - Gen Alpha Optimized
 *
 * Reality-grounded scholarship matching with 3-tier system:
 * 1. Likely Aid (High confidence estimates)
 * 2. Worth Applying For (Prioritized opportunities)
 * 3. Reach Opportunities (Competitive but high-value)
 *
 * Based on real-world research and best practices
 */

import type { StudentProfile } from '../../types/StudentProfile.types';
import { logError } from '../../utils/monitoring';

export interface Scholarship {
  id: string;
  name: string;
  organization?: string;
  amount_min?: number;
  amount_max?: number;
  deadline?: string;
  application_opens?: string;
  eligibility_criteria?: any;
  requirements?: any;
  essay_required?: boolean;
  estimated_hours?: number;
  effort_level?: 'low' | 'medium' | 'high';
  categories?: string[];
  scholarship_type?: 'federal' | 'state' | 'institutional' | 'national' | 'local' | 'external';
  description?: string;
  website_url?: string;
  acceptance_rate?: number; // If known
}

export interface ScholarshipMatch {
  scholarship: Scholarship;
  matchScore: number; // 0-100
  tier: 'likely' | 'priority' | 'reach';
  eligible: boolean;
  ineligibleReasons: string[];
  estimatedAward: number;
  estimatedHours: number;
  priority: 'high' | 'medium' | 'low';
  urgency: 'urgent' | 'soon' | 'later';
  tags: string[]; // Visual tags like "EASY WIN", "BIG $$", "DUE SOON"
  daysUntilDeadline?: number;
  winProbability?: 'high' | 'medium' | 'low'; // Estimated based on competitiveness
}

export interface ScholarshipBundle {
  likelyAid: {
    total: number;
    items: ScholarshipMatch[];
    confidence: number; // 0-100
  };
  priorityApplications: {
    total: number;
    items: ScholarshipMatch[];
    estimatedHours: number;
  };
  reachOpportunities: {
    total: number;
    items: ScholarshipMatch[];
  };
  actionTimeline: ActionItem[];
}

export interface ActionItem {
  type: 'deadline' | 'document' | 'essay' | 'application';
  title: string;
  dueDate: string;
  scholarshipId: string;
  scholarshipName: string;
  estimatedHours: number;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  completed?: boolean;
}

export class ScholarshipMatchingService {
  /**
   * Match scholarships to student profile with 3-tier system
   * Production-ready with error handling and validation
   */
  static matchToProfile(
    student: StudentProfile,
    allScholarships: Scholarship[]
  ): ScholarshipBundle {
    try {
      // Input validation
      if (!student) {
        logError(new Error('Student profile is required'), {
          component: 'ScholarshipMatchingService',
          action: 'matchToProfile'
        });
        return this.getEmptyBundle();
      }

      if (!Array.isArray(allScholarships)) {
        logError(new Error('Scholarships must be an array'), {
          component: 'ScholarshipMatchingService',
          action: 'matchToProfile',
          metadata: { scholarshipsType: typeof allScholarships }
        });
        return this.getEmptyBundle();
      }

      // Handle empty scholarships array gracefully
      if (allScholarships.length === 0) {
        return this.getEmptyBundle();
      }

      const today = new Date();

    // STEP 1: Filter by basic eligibility
    const eligibleScholarships = allScholarships.map(scholarship => {
      const { eligible, reasons } = this.checkEligibility(student, scholarship);
      return {
        scholarship,
        eligible,
        ineligibleReasons: reasons
      };
    });

    // STEP 2: Calculate match scores and categorize
    const scoredScholarships = eligibleScholarships
      .filter(item => item.eligible)
      .map(item => this.scoreScholarship(student, item.scholarship, today));

    // STEP 3: Categorize into 3 tiers
    const likelyAid = scoredScholarships.filter(s => s.tier === 'likely');
    const priorityApps = scoredScholarships.filter(s => s.tier === 'priority')
      .sort((a, b) => b.matchScore - a.matchScore);
    const reachOpps = scoredScholarships.filter(s => s.tier === 'reach')
      .sort((a, b) => b.estimatedAward - a.estimatedAward);

    // STEP 4: Build action timeline
    const actionTimeline = this.buildTimeline([...priorityApps, ...reachOpps]);

    return {
      likelyAid: {
        total: likelyAid.reduce((sum, s) => sum + s.estimatedAward, 0),
        items: likelyAid,
        confidence: 85 // High confidence for federal/state aid
      },
      priorityApplications: {
        total: priorityApps.reduce((sum, s) => sum + s.estimatedAward, 0),
        items: priorityApps.slice(0, 10), // Top 10 priorities
        estimatedHours: priorityApps.slice(0, 10).reduce((sum, s) => sum + s.estimatedHours, 0)
      },
      reachOpportunities: {
        total: reachOpps.reduce((sum, s) => sum + s.estimatedAward, 0),
        items: reachOpps.slice(0, 5) // Top 5 reach opportunities
      },
      actionTimeline: actionTimeline.slice(0, 15) // Next 15 action items
    };
    } catch (error) {
      // Graceful degradation: return empty bundle
      logError(error as Error, {
        component: 'ScholarshipMatchingService',
        action: 'matchToProfile',
        metadata: {
          hasStudent: !!student,
          scholarshipsCount: allScholarships?.length || 0
        }
      });
      return this.getEmptyBundle();
    }
  }

  /**
   * Get empty bundle for error cases
   */
  private static getEmptyBundle(): ScholarshipBundle {
    return {
      likelyAid: {
        total: 0,
        items: [],
        confidence: 0
      },
      priorityApplications: {
        total: 0,
        items: [],
        estimatedHours: 0
      },
      reachOpportunities: {
        total: 0,
        items: []
      },
      actionTimeline: []
    };
  }

  /**
   * Check if student is eligible for scholarship
   */
  private static checkEligibility(
    student: StudentProfile,
    scholarship: Scholarship
  ): { eligible: boolean; reasons: string[] } {
    const reasons: string[] = [];
    const criteria = scholarship.eligibility_criteria || {};

    // GPA check
    if (criteria.gpa_min && student.gpa < criteria.gpa_min) {
      reasons.push(`Requires GPA ${criteria.gpa_min}, you have ${student.gpa}`);
    }

    // SAT check
    if (criteria.sat_min && student.sat_score && student.sat_score < criteria.sat_min) {
      reasons.push(`Requires SAT ${criteria.sat_min}, you have ${student.sat_score}`);
    }

    // Income check (if applicable)
    if (criteria.income_max && student.family_income && student.family_income > criteria.income_max) {
      reasons.push(`Income limit: $${criteria.income_max}`);
    }

    // State residency
    if (criteria.states && !criteria.states.includes(student.state)) {
      reasons.push(`Only for residents of: ${criteria.states.join(', ')}`);
    }

    // Grade level
    if (criteria.grade && criteria.grade !== student.grade_level) {
      reasons.push(`Only for ${criteria.grade} students`);
    }

    // Major matching (NEW - cross-references student major with scholarship requirements)
    // LENIENT: Only filter if scholarship REQUIRES specific major
    if (criteria.majors && criteria.majors.length > 0 && criteria.major_required === true) {
      const studentMajor = student.major; // Can be string or array from profile

      if (studentMajor) {
        // Normalize to array for consistent handling
        const studentMajors = Array.isArray(studentMajor) ? studentMajor : [studentMajor];

        // Check if any student major matches any eligible major (fuzzy matching)
        const hasMatchingMajor = studentMajors.some(major =>
          criteria.majors.some((eligibleMajor: string) => {
            const studentMajorLower = major.toLowerCase();
            const eligibleMajorLower = eligibleMajor.toLowerCase();

            // Exact match or partial match (e.g., "Computer Science" includes "Computer")
            return studentMajorLower === eligibleMajorLower ||
                   studentMajorLower.includes(eligibleMajorLower) ||
                   eligibleMajorLower.includes(studentMajorLower);
          })
        );

        if (!hasMatchingMajor) {
          reasons.push(`Only for ${criteria.majors.join(', ')} majors`);
        }
      } else {
        // Student hasn't specified major yet
        reasons.push(`Requires one of these majors: ${criteria.majors.join(', ')}`);
      }
    }

    // School-specific scholarships (NEW - institutional/school-restricted aid)
    // LENIENT: Only filter if student has already selected schools (don't filter during exploration)
    if (criteria.applicable_schools && criteria.applicable_schools.length > 0) {
      // Check if student has selected schools or has applications
      const studentSchools = student.selectedSchools || student.applications?.map(app => ({
        id: app.school_id,
        name: app.school_name
      })) || [];

      if (studentSchools.length > 0) {
        // Only filter if student HAS schools - check if any match
        const hasMatchingSchool = studentSchools.some(school =>
          criteria.applicable_schools.some((eligibleSchoolId: string) =>
            school.id === eligibleSchoolId || school.name.toLowerCase().includes(eligibleSchoolId.toLowerCase())
          )
        );

        if (!hasMatchingSchool) {
          const schoolNames = criteria.applicable_school_names || ['specific schools'];
          reasons.push(`Only for students applying to: ${schoolNames.join(', ')}`);
        }
      }
      // LENIENT: If no schools selected yet, don't filter out (let them see all scholarships)
    }

    // Institutional scholarships (university-specific aid)
    // LENIENT: Only filter if scholarship_type is explicitly 'institutional'
    if (scholarship.scholarship_type === 'institutional' && criteria.institution_id) {
      const studentSchools = student.selectedSchools || student.applications?.map(app => ({
        id: app.school_id,
        name: app.school_name
      })) || [];

      if (studentSchools.length > 0) {
        // Only check if student has selected schools
        const isApplyingToInstitution = studentSchools.some(school =>
          school.id === criteria.institution_id
        );

        if (!isApplyingToInstitution) {
          const institutionName = criteria.institution_name || 'this institution';
          reasons.push(`Only for ${institutionName} students`);
        }
      }
      // LENIENT: If no schools selected, don't filter out
    }

    return {
      eligible: reasons.length === 0,
      reasons
    };
  }

  /**
   * Score and categorize scholarship
   */
  private static scoreScholarship(
    student: StudentProfile,
    scholarship: Scholarship,
    today: Date
  ): ScholarshipMatch {
    let avgAward = this.calculateAvgAward(scholarship);
    const estimatedHours = scholarship.estimated_hours || this.estimateHours(scholarship);
    const daysUntilDeadline = scholarship.deadline
      ? this.daysBetween(today, new Date(scholarship.deadline))
      : null;

    // NEW: Calculate in-state/out-of-state savings if applicable
    const tuitionSavings = this.calculateTuitionSavings(student, scholarship);
    if (tuitionSavings > 0) {
      avgAward += tuitionSavings; // Add tuition waiver value to total award
    }

    // Determine tier
    const tier = this.determineTier(scholarship, student);

    // Calculate match score (0-100)
    const matchScore = this.calculateMatchScore(scholarship, student, avgAward, estimatedHours, daysUntilDeadline);

    // Determine urgency
    const urgency = this.determineUrgency(daysUntilDeadline);

    // Determine priority
    const priority = this.determinePriority(tier, matchScore, avgAward, urgency);

    // Generate visual tags
    const tags = this.generateTags(scholarship, avgAward, estimatedHours, urgency, tier);

    // Estimate win probability
    const winProbability = this.estimateWinProbability(scholarship, tier);

    return {
      scholarship,
      matchScore,
      tier,
      eligible: true,
      ineligibleReasons: [],
      estimatedAward: avgAward,
      estimatedHours,
      priority,
      urgency,
      tags,
      daysUntilDeadline: daysUntilDeadline || undefined,
      winProbability
    };
  }

  /**
   * Calculate in-state vs out-of-state tuition savings (NEW)
   *
   * Checks if scholarship waives out-of-state tuition for students
   * applying to schools outside their home state.
   */
  private static calculateTuitionSavings(
    student: StudentProfile,
    scholarship: Scholarship
  ): number {
    const criteria = scholarship.eligibility_criteria || {};

    // Check if scholarship waives out-of-state tuition
    if (!criteria.waives_out_of_state_tuition) {
      return 0;
    }

    // Get student's selected schools
    const studentSchools = student.selectedSchools || student.applications?.map(app => ({
      id: app.school_id,
      name: app.school_name,
      state: app.state
    })) || [];

    if (studentSchools.length === 0) {
      return 0;
    }

    // Calculate total out-of-state premium across all schools
    let totalSavings = 0;
    const studentHomeState = student.homeState || student.state;

    studentSchools.forEach(school => {
      // If school is out-of-state
      if (school.state && school.state !== studentHomeState) {
        // Average out-of-state premium is ~$15,000/year (4 years = $60k)
        // If scholarship specifies a waiver amount, use that
        const waiverAmount = criteria.waiver_amount || 15000;
        const waiverYears = scholarship.renewable_years || 1;
        totalSavings += (waiverAmount * waiverYears);
      }
    });

    // If scholarship applies to specific schools, average savings across them
    if (criteria.applicable_schools && criteria.applicable_schools.length > 0) {
      const applicableCount = studentSchools.filter(school =>
        criteria.applicable_schools.some((eligibleSchoolId: string) =>
          school.id === eligibleSchoolId
        )
      ).length;

      if (applicableCount > 0) {
        return totalSavings / applicableCount;
      }
      return 0;
    }

    // Average across all out-of-state schools
    const outOfStateCount = studentSchools.filter(school =>
      school.state && school.state !== studentHomeState
    ).length;

    return outOfStateCount > 0 ? totalSavings / outOfStateCount : 0;
  }

  /**
   * Determine scholarship tier based on type and criteria
   */
  private static determineTier(scholarship: Scholarship, student: StudentProfile): 'likely' | 'priority' | 'reach' {
    // TIER 1: Likely Aid (Federal, State, Automatic)
    if (
      scholarship.scholarship_type === 'federal' ||
      scholarship.scholarship_type === 'state' ||
      scholarship.eligibility_criteria?.automatic
    ) {
      return 'likely';
    }

    // TIER 3: Reach (National, competitive, low acceptance)
    if (
      scholarship.scholarship_type === 'national' ||
      (scholarship.acceptance_rate && scholarship.acceptance_rate < 0.05) ||
      (scholarship.amount_min && scholarship.amount_min > 15000)
    ) {
      return 'reach';
    }

    // TIER 2: Priority (Everything else - local, institutional, etc.)
    return 'priority';
  }

  /**
   * Calculate match score (0-100)
   */
  private static calculateMatchScore(
    scholarship: Scholarship,
    student: StudentProfile,
    avgAward: number,
    estimatedHours: number,
    daysUntilDeadline: number | null
  ): number {
    let score = 50; // Base score

    // Award value (higher = better)
    if (avgAward > 10000) score += 20;
    else if (avgAward > 5000) score += 15;
    else if (avgAward > 2000) score += 10;
    else score += 5;

    // Time investment (lower = better)
    if (estimatedHours < 2) score += 15;
    else if (estimatedHours < 4) score += 10;
    else if (estimatedHours < 6) score += 5;

    // Deadline urgency (sooner = more urgent, but not necessarily higher score)
    if (daysUntilDeadline !== null) {
      if (daysUntilDeadline > 60) score += 5; // Good amount of time
      else if (daysUntilDeadline > 30) score += 10; // Should start soon
      else if (daysUntilDeadline > 7) score += 15; // Priority
    }

    // Type bonus
    if (scholarship.scholarship_type === 'local') score += 10; // Local = less competition
    if (scholarship.scholarship_type === 'institutional') score += 8;

    return Math.min(100, Math.max(0, score));
  }

  /**
   * Generate visual tags for Gen Alpha UI
   */
  private static generateTags(
    scholarship: Scholarship,
    avgAward: number,
    estimatedHours: number,
    urgency: string,
    tier: string
  ): string[] {
    const tags: string[] = [];

    // Award tags
    if (avgAward >= 10000) tags.push('BIG $$');
    if (avgAward >= 20000) tags.push('HUGE 💰');

    // Effort tags
    if (estimatedHours <= 1) tags.push('QUICK');
    if (estimatedHours <= 2) tags.push('EASY WIN');

    // Urgency tags
    if (urgency === 'urgent') tags.push('DUE SOON ⏰');

    // Type tags
    if (scholarship.scholarship_type === 'local') tags.push('LOCAL');
    if (tier === 'likely') tags.push('AUTO-QUALIFY ✅');
    if (!scholarship.essay_required) tags.push('NO ESSAY');

    // NEW: Out-of-state tuition waiver tag
    const criteria = scholarship.eligibility_criteria || {};
    if (criteria.waives_out_of_state_tuition) {
      tags.push('OUT-OF-STATE 🌎');
    }

    // State-specific tag
    if (criteria.states && criteria.states.length === 1) {
      tags.push(`${criteria.states[0]} ONLY`);
    }

    // Major-specific tag
    if (criteria.majors && criteria.majors.length > 0 && criteria.majors.length <= 2) {
      tags.push(criteria.majors[0].toUpperCase());
    }

    return tags;
  }

  /**
   * Determine urgency based on days until deadline
   */
  private static determineUrgency(daysUntilDeadline: number | null): 'urgent' | 'soon' | 'later' {
    if (!daysUntilDeadline) return 'later';
    if (daysUntilDeadline <= 14) return 'urgent';
    if (daysUntilDeadline <= 30) return 'soon';
    return 'later';
  }

  /**
   * Determine priority level
   */
  private static determinePriority(
    tier: string,
    matchScore: number,
    avgAward: number,
    urgency: string
  ): 'high' | 'medium' | 'low' {
    if (tier === 'likely') return 'high';
    if (urgency === 'urgent') return 'high';
    if (matchScore >= 75 && avgAward >= 5000) return 'high';
    if (matchScore >= 60 || avgAward >= 3000) return 'medium';
    return 'low';
  }

  /**
   * Estimate win probability
   */
  private static estimateWinProbability(
    scholarship: Scholarship,
    tier: string
  ): 'high' | 'medium' | 'low' {
    if (tier === 'likely') return 'high';
    if (tier === 'reach') return 'low';

    // For priority tier, use scholarship type as proxy
    if (scholarship.scholarship_type === 'local') return 'high';
    if (scholarship.scholarship_type === 'institutional') return 'medium';

    return 'medium';
  }

  /**
   * Build action timeline from scholarships
   */
  private static buildTimeline(scholarships: ScholarshipMatch[]): ActionItem[] {
    const actions: ActionItem[] = [];

    scholarships
      .filter(s => s.scholarship.deadline)
      .sort((a, b) => {
        const dateA = new Date(a.scholarship.deadline!).getTime();
        const dateB = new Date(b.scholarship.deadline!).getTime();
        return dateA - dateB;
      })
      .forEach(match => {
        actions.push({
          type: 'application',
          title: `Apply: ${match.scholarship.name}`,
          dueDate: match.scholarship.deadline!,
          scholarshipId: match.scholarship.id,
          scholarshipName: match.scholarship.name,
          estimatedHours: match.estimatedHours,
          priority: match.priority === 'high' ? 'urgent' : match.priority,
          completed: false
        });

        // Add essay action if required
        if (match.scholarship.essay_required) {
          const essayDate = new Date(match.scholarship.deadline!);
          essayDate.setDate(essayDate.getDate() - 7); // 1 week before deadline

          actions.push({
            type: 'essay',
            title: `Write essay for ${match.scholarship.name}`,
            dueDate: essayDate.toISOString(),
            scholarshipId: match.scholarship.id,
            scholarshipName: match.scholarship.name,
            estimatedHours: match.estimatedHours * 0.6, // 60% of time on essay
            priority: 'high',
            completed: false
          });
        }
      });

    return actions.sort((a, b) => {
      const dateA = new Date(a.dueDate).getTime();
      const dateB = new Date(b.dueDate).getTime();
      return dateA - dateB;
    });
  }

  // Helper methods
  private static calculateAvgAward(scholarship: Scholarship): number {
    if (scholarship.amount_min && scholarship.amount_max) {
      return (scholarship.amount_min + scholarship.amount_max) / 2;
    }
    return scholarship.amount_min || scholarship.amount_max || 0;
  }

  private static estimateHours(scholarship: Scholarship): number {
    if (scholarship.effort_level === 'high') return 8;
    if (scholarship.effort_level === 'medium') return 4;
    if (scholarship.effort_level === 'low') return 2;
    return scholarship.essay_required ? 4 : 2;
  }

  private static daysBetween(date1: Date, date2: Date): number {
    const diff = date2.getTime() - date1.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }
}

export default ScholarshipMatchingService;
