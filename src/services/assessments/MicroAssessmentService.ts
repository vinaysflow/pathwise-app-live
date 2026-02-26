/**
 * Micro Assessment Service
 * 
 * Comprehensive assessments for Grade 9, 10, and 11 students covering:
 * - Academic readiness (GPA, course rigor, AP/IB planning)
 * - Test prep planning (SAT/ACT timeline, prep strategy)
 * - Activity planning (extracurriculars, leadership, impact)
 * - Career exploration (major interests, career pathways)
 * - College readiness (timeline awareness, application prep)
 */

import { logError } from '../../utils/monitoring';
import { IndiaTestTimelineService } from '../india/IndiaTestTimelineService';

export type GradeLevel = 9 | 10 | 11;

export interface AcademicReadinessAssessment {
  currentGPA: number;
  gpaTrajectory: 'improving' | 'stable' | 'declining';
  courseRigor: 'high' | 'medium' | 'low';
  apIBCount: number;
  apIBPlanned: number;
  subjectStrengths: string[];
  subjectWeaknesses: string[];
  recommendations: string[];
  score: number; // 0-100
}

export interface TestPrepAssessment {
  testType: 'SAT' | 'ACT' | 'Both' | 'Neither';
  currentScore?: number;
  targetScore?: number;
  testReadiness: 'ready' | 'needs-prep' | 'not-ready';
  timeline: {
    firstTestDate?: string;
    targetTestDate?: string;
    prepStartDate?: string;
  };
  prepStrategy: string[];
  score: number; // 0-100
}

export interface ActivityAssessment {
  currentActivities: string[];
  activityCount: number;
  leadershipRoles: number;
  impactLevel: 'high' | 'medium' | 'low';
  activityStrategy: string[];
  recommendations: string[];
  score: number; // 0-100
}

export interface CareerMajorAssessment {
  interests: string[];
  careerPathways: string[];
  majorResearch: string[];
  industryAlignment: 'strong' | 'moderate' | 'weak';
  recommendations: string[];
  score: number; // 0-100
}

export interface CollegeReadinessAssessment {
  timelineAwareness: 'excellent' | 'good' | 'fair' | 'poor';
  applicationPrepChecklist: {
    essays: boolean;
    recommendations: boolean;
    testScores: boolean;
    transcripts: boolean;
    financialAid: boolean;
  };
  financialPlanning: 'complete' | 'partial' | 'none';
  supportSystem: 'strong' | 'moderate' | 'weak';
  recommendations: string[];
  score: number; // 0-100
}

export interface MicroAssessmentResult {
  grade: GradeLevel;
  academicReadiness: AcademicReadinessAssessment;
  testPrep: TestPrepAssessment;
  activities: ActivityAssessment;
  careerMajor: CareerMajorAssessment;
  collegeReadiness: CollegeReadinessAssessment;
  overallScore: number; // 0-100
  strengths: string[];
  weaknesses: string[];
  actionPlan: ActionPlanItem[];
  timeline: TimelineItem[];
}

export interface ActionPlanItem {
  category: 'academic' | 'test-prep' | 'activities' | 'career' | 'college-readiness';
  task: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  estimatedHours: number;
}

export interface TimelineItem {
  month: string;
  year: number;
  tasks: string[];
  milestones: string[];
}

/**
 * Micro Assessment Service
 * 
 * Provides comprehensive assessments for underclassmen
 */
export class MicroAssessmentService {
  /**
   * Detect country from profile
   */
  private static detectCountry(profile: any): 'US' | 'India' {
    return (profile.residency_country === 'India' || profile.residencyCountry === 'India') 
      ? 'India' 
      : 'US';
  }

  /**
   * Assess Grade 9 student
   */
  static assessGrade9(studentProfile: any, country?: 'US' | 'India'): MicroAssessmentResult {
    try {
      const detectedCountry = country || this.detectCountry(studentProfile);
      if (detectedCountry === 'India') {
        return this.assessGrade9India(studentProfile);
      } else {
        return this.assessGrade9US(studentProfile);
      }
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade9'
      });
      return this.getDefaultResult(9);
    }
  }

  /**
   * Assess Grade 9 student - US version
   */
  private static assessGrade9US(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 9 US assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade9US'
        });
        return this.getDefaultResult(9);
      }

      const academicReadiness = this.assessAcademicReadinessUS(9, studentProfile);
      const testPrep = this.assessTestPrep(9, studentProfile);
      const activities = this.assessActivities(9, studentProfile);
      const careerMajor = this.assessCareerMajorUS(9, studentProfile);
      const collegeReadiness = this.assessCollegeReadiness(9, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.3) +
        (testPrep.score * 0.2) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.15)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(9, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(9, actionPlan);

      return {
        grade: 9,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade9'
      });
      return this.getDefaultResult(9);
    }
  }

  /**
   * Assess Grade 10 student
   */
  static assessGrade10(studentProfile: any, country?: 'US' | 'India'): MicroAssessmentResult {
    try {
      const detectedCountry = country || this.detectCountry(studentProfile);
      if (detectedCountry === 'India') {
        return this.assessGrade10India(studentProfile);
      } else {
        return this.assessGrade10US(studentProfile);
      }
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade10'
      });
      return this.getDefaultResult(10);
    }
  }

  /**
   * Assess Grade 10 student - US version
   */
  private static assessGrade10US(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 10 US assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade10US'
        });
        return this.getDefaultResult(10);
      }

      const academicReadiness = this.assessAcademicReadinessUS(10, studentProfile);
      const testPrep = this.assessTestPrep(10, studentProfile);
      const activities = this.assessActivities(10, studentProfile);
      const careerMajor = this.assessCareerMajorUS(10, studentProfile);
      const collegeReadiness = this.assessCollegeReadiness(10, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.3) +
        (testPrep.score * 0.25) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.1)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(10, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(10, actionPlan);

      return {
        grade: 10,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade10'
      });
      return this.getDefaultResult(10);
    }
  }

  /**
   * Assess Grade 11 student
   */
  static assessGrade11(studentProfile: any, country?: 'US' | 'India'): MicroAssessmentResult {
    try {
      const detectedCountry = country || this.detectCountry(studentProfile);
      if (detectedCountry === 'India') {
        return this.assessGrade11India(studentProfile);
      } else {
        return this.assessGrade11US(studentProfile);
      }
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade11'
      });
      return this.getDefaultResult(11);
    }
  }

  /**
   * Assess Grade 11 student - US version
   */
  private static assessGrade11US(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 11 US assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade11US'
        });
        return this.getDefaultResult(11);
      }

      const academicReadiness = this.assessAcademicReadinessUS(11, studentProfile);
      const testPrep = this.assessTestPrep(11, studentProfile);
      const activities = this.assessActivities(11, studentProfile);
      const careerMajor = this.assessCareerMajorUS(11, studentProfile);
      const collegeReadiness = this.assessCollegeReadiness(11, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.25) +
        (testPrep.score * 0.3) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.1)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(11, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(11, actionPlan);

      return {
        grade: 11,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade11'
      });
      return this.getDefaultResult(11);
    }
  }

  /**
   * Assess academic readiness - US version with state context
   */
  private static assessAcademicReadinessUS(
    grade: GradeLevel,
    profile: any
  ): AcademicReadinessAssessment {
    const baseAssessment = this.assessAcademicReadiness(grade, profile);
    const state = profile.state || profile.homeState || '';
    
    // Add state-specific recommendations
    if (state) {
      baseAssessment.recommendations.push(
        `Research in-state tuition benefits for ${state} residents`,
        `Consider state financial aid programs in ${state}`
      );
    }
    
    return baseAssessment;
  }

  /**
   * Assess academic readiness
   */
  private static assessAcademicReadiness(
    grade: GradeLevel,
    profile: any
  ): AcademicReadinessAssessment {
    const gpa = parseFloat(profile.gpa) || 0;
    const gpaTrajectory = this.determineGPATrajectory(profile);
    const courseRigor = this.assessCourseRigor(profile);
    const apIBCount = this.countAPIB(profile);
    const apIBPlanned = this.planAPIB(grade, gpa);
    const subjectStrengths = this.identifySubjectStrengths(profile);
    const subjectWeaknesses = this.identifySubjectWeaknesses(profile);

    // Calculate score
    let score = 0;
    if (gpa >= 3.7) score += 30;
    else if (gpa >= 3.3) score += 20;
    else if (gpa >= 3.0) score += 10;

    if (courseRigor === 'high') score += 25;
    else if (courseRigor === 'medium') score += 15;
    else score += 5;

    score += Math.min(20, apIBCount * 5);
    score += Math.min(15, apIBPlanned * 3);
    score += Math.min(10, subjectStrengths.length * 2);

    const recommendations = this.generateAcademicRecommendations(grade, gpa, courseRigor, apIBCount, apIBPlanned);

    return {
      currentGPA: gpa,
      gpaTrajectory,
      courseRigor,
      apIBCount,
      apIBPlanned,
      subjectStrengths,
      subjectWeaknesses,
      recommendations,
      score: Math.min(100, score)
    };
  }

  /**
   * Assess test prep readiness
   */
  private static assessTestPrep(
    grade: GradeLevel,
    profile: any
  ): TestPrepAssessment {
    const testType = this.determineTestType(profile);
    const currentScore = profile.satScore || profile.actScore || undefined;
    const targetScore = this.calculateTargetScore(grade, profile);
    const testReadiness = this.assessTestReadiness(grade, currentScore, targetScore);

    const timeline = this.calculateTestTimeline(grade, testReadiness);
    const prepStrategy = this.generatePrepStrategy(grade, testType, currentScore, targetScore);

    // Calculate score
    let score = 0;
    if (testReadiness === 'ready') score += 40;
    else if (testReadiness === 'needs-prep') score += 25;
    else score += 10;

    if (currentScore && targetScore) {
      const progress = (currentScore / targetScore) * 100;
      score += Math.min(30, progress * 0.3);
    } else {
      score += 15; // Partial credit for having a plan
    }

    if (timeline.firstTestDate) score += 15;
    if (prepStrategy.length > 0) score += 15;

    return {
      testType,
      currentScore,
      targetScore,
      testReadiness,
      timeline,
      prepStrategy,
      score: Math.min(100, score)
    };
  }

  /**
   * Assess activities
   */
  private static assessActivities(
    grade: GradeLevel,
    profile: any
  ): ActivityAssessment {
    const activities = profile.extracurriculars || profile.activities || [];
    const activityCount = Array.isArray(activities) ? activities.length : 0;
    const leadershipRoles = this.countLeadershipRoles(activities);
    const impactLevel = this.assessImpactLevel(activities, grade);

    const activityStrategy = this.generateActivityStrategy(grade, activityCount, leadershipRoles, impactLevel);
    const recommendations = this.generateActivityRecommendations(grade, activityCount, leadershipRoles, impactLevel);

    // Calculate score
    let score = 0;
    if (activityCount >= 3) score += 30;
    else if (activityCount >= 2) score += 20;
    else if (activityCount >= 1) score += 10;

    score += Math.min(25, leadershipRoles * 8);
    
    if (impactLevel === 'high') score += 25;
    else if (impactLevel === 'medium') score += 15;
    else score += 5;

    score += Math.min(20, activityStrategy.length * 5);

    return {
      currentActivities: Array.isArray(activities) ? activities : [],
      activityCount,
      leadershipRoles,
      impactLevel,
      activityStrategy,
      recommendations,
      score: Math.min(100, score)
    };
  }

  /**
   * Assess career/major interests - US version with basic major guidance
   */
  private static assessCareerMajorUS(
    grade: GradeLevel,
    profile: any
  ): CareerMajorAssessment {
    const baseAssessment = this.assessCareerMajor(grade, profile);
    const state = profile.state || profile.homeState || '';
    
    // Add state-specific major guidance
    if (state && baseAssessment.interests.length > 0) {
      baseAssessment.recommendations.push(
        `Research ${baseAssessment.interests[0]} programs at in-state universities in ${state}`,
        `Consider both in-state and out-of-state options for your major interests`
      );
    }
    
    return baseAssessment;
  }

  /**
   * Assess career/major interests
   */
  private static assessCareerMajor(
    grade: GradeLevel,
    profile: any
  ): CareerMajorAssessment {
    const interests = profile.interests || profile.major || [];
    const interestsArray = Array.isArray(interests) ? interests : (interests ? [interests] : []);
    const careerPathways = this.mapInterestsToCareerPathways(interestsArray);
    const majorResearch = this.generateMajorResearch(interestsArray);
    const industryAlignment = this.assessIndustryAlignment(interestsArray, careerPathways);

    const recommendations = this.generateCareerRecommendations(grade, interestsArray, careerPathways);

    // Calculate score
    let score = 0;
    if (interestsArray.length >= 2) score += 30;
    else if (interestsArray.length >= 1) score += 20;
    else score += 5;

    if (careerPathways.length > 0) score += 25;
    if (majorResearch.length > 0) score += 20;
    
    if (industryAlignment === 'strong') score += 25;
    else if (industryAlignment === 'moderate') score += 15;
    else score += 5;

    return {
      interests: interestsArray,
      careerPathways,
      majorResearch,
      industryAlignment,
      recommendations,
      score: Math.min(100, score)
    };
  }

  /**
   * Assess college readiness
   */
  private static assessCollegeReadiness(
    grade: GradeLevel,
    profile: any
  ): CollegeReadinessAssessment {
    const timelineAwareness = this.assessTimelineAwareness(grade, profile);
    const applicationPrepChecklist = this.buildApplicationChecklist(grade, profile);
    const financialPlanning = this.assessFinancialPlanning(profile);
    const supportSystem = this.assessSupportSystem(profile);

    const recommendations = this.generateCollegeReadinessRecommendations(grade, timelineAwareness, applicationPrepChecklist, financialPlanning, supportSystem);

    // Calculate score
    let score = 0;
    if (timelineAwareness === 'excellent') score += 30;
    else if (timelineAwareness === 'good') score += 20;
    else if (timelineAwareness === 'fair') score += 10;
    else score += 5;

    const checklistComplete = Object.values(applicationPrepChecklist).filter(Boolean).length;
    score += (checklistComplete / 5) * 25;

    if (financialPlanning === 'complete') score += 25;
    else if (financialPlanning === 'partial') score += 15;
    else score += 5;

    if (supportSystem === 'strong') score += 20;
    else if (supportSystem === 'moderate') score += 12;
    else score += 5;

    return {
      timelineAwareness,
      applicationPrepChecklist,
      financialPlanning,
      supportSystem,
      recommendations,
      score: Math.min(100, score)
    };
  }

  // Helper methods
  private static determineGPATrajectory(profile: any): 'improving' | 'stable' | 'declining' {
    // Simplified - would need historical GPA data
    const gpa = parseFloat(profile.gpa) || 0;
    if (gpa >= 3.5) return 'stable';
    if (gpa >= 3.0) return 'improving';
    return 'declining';
  }

  private static assessCourseRigor(profile: any): 'high' | 'medium' | 'low' {
    const apCount = this.countAPIB(profile);
    if (apCount >= 3) return 'high';
    if (apCount >= 1) return 'medium';
    return 'low';
  }

  private static countAPIB(profile: any): number {
    if (!profile) return 0;
    // Check multiple possible field names for AP/IB course data
    if (Array.isArray(profile.apCourses) && profile.apCourses.length > 0) {
      return profile.apCourses.length;
    }
    if (Array.isArray(profile.ap_courses) && profile.ap_courses.length > 0) {
      return profile.ap_courses.length;
    }
    if (Array.isArray(profile.currentCourses)) {
      const apCourses = profile.currentCourses.filter((c: unknown) =>
        typeof c === 'string' && /\b(AP|IB|Advanced Placement|International Baccalaureate)\b/i.test(c)
      );
      if (apCourses.length > 0) return apCourses.length;
    }
    if (typeof profile.apIBCount === 'number') return profile.apIBCount;
    if (typeof profile.ap_ib_count === 'number') return profile.ap_ib_count;
    if (profile.hasHonorsAP === true) return 1;
    return 0;
  }

  private static planAPIB(grade: GradeLevel, gpa: number): number {
    if (grade === 9) return 0; // Too early
    if (grade === 10) return gpa >= 3.5 ? 2 : 1;
    if (grade === 11) return gpa >= 3.5 ? 4 : gpa >= 3.0 ? 2 : 1;
    return 0;
  }

  private static identifySubjectStrengths(profile: any): string[] {
    if (!profile) return [];
    const keywordMap: Record<string, string> = {
      math: 'Mathematics', calculus: 'Mathematics', algebra: 'Mathematics', statistics: 'Mathematics',
      physics: 'Physics', mechanics: 'Physics',
      chemistry: 'Chemistry', chem: 'Chemistry',
      biology: 'Biology', bio: 'Biology',
      english: 'English', literature: 'English', writing: 'English', language: 'English',
      history: 'History', government: 'History', politics: 'History',
      'computer science': 'Computer Science', programming: 'Computer Science', coding: 'Computer Science', cs: 'Computer Science',
      economics: 'Economics', econ: 'Economics',
      art: 'Art', design: 'Art', music: 'Art',
      psychology: 'Psychology', psych: 'Psychology',
    };
    const subjects = new Set<string>();
    const sources: string[] = [
      ...(Array.isArray(profile.apCourses) ? profile.apCourses : []),
      ...(Array.isArray(profile.ap_courses) ? profile.ap_courses : []),
      ...(Array.isArray(profile.currentCourses) ? profile.currentCourses : []),
      ...(Array.isArray(profile.interests) ? profile.interests : []),
      ...(Array.isArray(profile.strongSubjects) ? profile.strongSubjects : []),
      ...(typeof profile.intendedMajor === 'string' ? [profile.intendedMajor] : []),
    ];
    for (const item of sources) {
      if (typeof item !== 'string') continue;
      const lower = item.toLowerCase();
      for (const [keyword, subject] of Object.entries(keywordMap)) {
        if (lower.includes(keyword)) {
          subjects.add(subject);
        }
      }
    }
    return Array.from(subjects).slice(0, 5);
  }

  private static identifySubjectWeaknesses(profile: any): string[] {
    if (!profile) return [];
    const strengths = new Set(this.identifySubjectStrengths(profile));
    const majorRequirements: Record<string, string[]> = {
      engineering: ['Mathematics', 'Physics'],
      'computer science': ['Mathematics', 'Computer Science'],
      medicine: ['Biology', 'Chemistry'],
      premed: ['Biology', 'Chemistry'],
      business: ['Mathematics', 'Economics'],
      law: ['English', 'History'],
      humanities: ['English', 'History'],
      science: ['Mathematics', 'Physics', 'Chemistry', 'Biology'],
    };
    const major = (
      profile.intendedMajor ||
      profile.intended_major ||
      profile.careerInterest ||
      ''
    ).toLowerCase();
    let required: string[] = [];
    for (const [key, subjects] of Object.entries(majorRequirements)) {
      if (major.includes(key)) {
        required = subjects;
        break;
      }
    }
    if (required.length === 0) {
      required = ['Mathematics', 'English']; // universal defaults
    }
    const gaps = required.filter(s => !strengths.has(s));
    return gaps.slice(0, 3);
  }

  private static generateAcademicRecommendations(
    grade: GradeLevel,
    gpa: number,
    courseRigor: string,
    apCount: number,
    apPlanned: number
  ): string[] {
    const recommendations: string[] = [];
    
    if (gpa < 3.0) {
      recommendations.push('Focus on improving grades - aim for at least 3.0 GPA');
    }
    
    if (courseRigor === 'low' && gpa >= 3.0) {
      recommendations.push('Consider adding more challenging courses (AP/IB/Honors)');
    }
    
    if (grade === 10 && apPlanned === 0) {
      recommendations.push('Plan to take 1-2 AP courses in 11th grade');
    }
    
    if (grade === 11 && apCount < 2) {
      recommendations.push('Consider taking 2-3 AP courses to demonstrate academic rigor');
    }

    return recommendations;
  }

  private static determineTestType(profile: any): 'SAT' | 'ACT' | 'Both' | 'Neither' {
    if (profile.satScore && profile.actScore) return 'Both';
    if (profile.satScore) return 'SAT';
    if (profile.actScore) return 'ACT';
    return 'Neither';
  }

  private static calculateTargetScore(grade: GradeLevel, profile: any): number {
    if (!profile) {
      // Fallback grade-based defaults
      if (grade === 9) return 1200;
      if (grade === 10) return 1300;
      return 1400;
    }

    // Priority 1: derive from goal-school SAT medians
    const schools = profile.goals || profile.selectedSchools || profile.selected_schools;
    if (Array.isArray(schools) && schools.length > 0) {
      const medians = schools
        .map((s: any) => s.satMedian ?? s.sat_median ?? s.averageSAT ?? null)
        .filter((v: unknown): v is number => typeof v === 'number' && v >= 400);
      if (medians.length > 0) {
        const avg = Math.round(medians.reduce((a: number, b: number) => a + b, 0) / medians.length);
        return Math.max(1000, Math.min(1600, avg));
      }
    }

    // Priority 2: grade-based default adjusted by GPA
    const baseByGrade: Record<number, number> = { 9: 1200, 10: 1300, 11: 1400 };
    let target = baseByGrade[grade] ?? 1300;
    const gpa = typeof profile.gpa === 'number' ? profile.gpa : null;
    if (gpa !== null) {
      if (gpa >= 3.8) target += 100;
      else if (gpa >= 3.5) target += 50;
      else if (gpa < 2.5) target -= 100;
    }
    return Math.max(1000, Math.min(1600, target));
  }

  private static assessTestReadiness(
    grade: GradeLevel,
    currentScore?: number,
    targetScore?: number
  ): 'ready' | 'needs-prep' | 'not-ready' {
    if (!currentScore) return 'not-ready';
    if (!targetScore) return 'needs-prep';
    
    const gap = targetScore - currentScore;
    if (gap <= 50) return 'ready';
    if (gap <= 150) return 'needs-prep';
    return 'not-ready';
  }

  private static calculateTestTimeline(
    grade: GradeLevel,
    readiness: string
  ): { firstTestDate?: string; targetTestDate?: string; prepStartDate?: string } {
    const now = new Date();
    const timeline: any = {};

    if (grade === 9) {
      timeline.prepStartDate = new Date(now.getFullYear() + 1, 8, 1).toISOString().split('T')[0]; // September next year
      timeline.firstTestDate = new Date(now.getFullYear() + 2, 2, 1).toISOString().split('T')[0]; // March 2 years from now
    } else if (grade === 10) {
      timeline.prepStartDate = new Date(now.getFullYear(), 5, 1).toISOString().split('T')[0]; // June this year
      timeline.firstTestDate = new Date(now.getFullYear() + 1, 2, 1).toISOString().split('T')[0]; // March next year
    } else if (grade === 11) {
      timeline.prepStartDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0]; // January this year
      timeline.firstTestDate = new Date(now.getFullYear(), 2, 1).toISOString().split('T')[0]; // March this year
      timeline.targetTestDate = new Date(now.getFullYear(), 5, 1).toISOString().split('T')[0]; // June this year
    }

    return timeline;
  }

  private static generatePrepStrategy(
    grade: GradeLevel,
    testType: string,
    currentScore?: number,
    targetScore?: number
  ): string[] {
    const strategy: string[] = [];
    
    if (grade === 9) {
      strategy.push('Start building foundational skills in math and reading');
      strategy.push('Take practice tests quarterly to track progress');
    } else if (grade === 10) {
      strategy.push('Begin focused test prep 6 months before first test');
      strategy.push('Take 2-3 practice tests before official test');
    } else if (grade === 11) {
      strategy.push('Intensive prep 3-6 months before test date');
      strategy.push('Take official test in spring, retake in fall if needed');
    }

    if (currentScore && targetScore) {
      const gap = targetScore - currentScore;
      if (gap > 200) {
        strategy.push('Consider test prep course or tutor for significant score improvement');
      }
    }

    return strategy;
  }

  private static countLeadershipRoles(activities: any[]): number {
    if (!Array.isArray(activities)) return 0;
    return activities.filter(a => 
      a && typeof a === 'object' && (
        a.role?.toLowerCase().includes('president') ||
        a.role?.toLowerCase().includes('captain') ||
        a.role?.toLowerCase().includes('leader') ||
        a.role?.toLowerCase().includes('founder')
      )
    ).length;
  }

  private static assessImpactLevel(activities: any[], grade: GradeLevel): 'high' | 'medium' | 'low' {
    if (!Array.isArray(activities)) return 'low';
    const count = activities.length;
    const leadership = this.countLeadershipRoles(activities);
    
    if (count >= 3 && leadership >= 1) return 'high';
    if (count >= 2 || leadership >= 1) return 'medium';
    return 'low';
  }

  private static generateActivityStrategy(
    grade: GradeLevel,
    count: number,
    leadership: number,
    impact: string
  ): string[] {
    const strategy: string[] = [];
    
    if (count < 2) {
      strategy.push('Join 1-2 meaningful activities and commit for multiple years');
    }
    
    if (leadership === 0 && grade >= 10) {
      strategy.push('Seek leadership opportunities in existing activities');
    }
    
    if (impact === 'low') {
      strategy.push('Focus on depth over breadth - make meaningful impact in fewer activities');
    }

    return strategy;
  }

  private static generateActivityRecommendations(
    grade: GradeLevel,
    count: number,
    leadership: number,
    impact: string
  ): string[] {
    const recommendations: string[] = [];
    
    if (grade === 9) {
      recommendations.push('Explore different activities to find your passions');
      recommendations.push('Aim for 2-3 activities by end of 9th grade');
    } else if (grade === 10) {
      recommendations.push('Narrow down to 2-3 core activities and commit deeply');
      recommendations.push('Start seeking leadership roles');
    } else if (grade === 11) {
      recommendations.push('Maintain 2-3 strong activities with leadership roles');
      recommendations.push('Document impact and achievements for applications');
    }

    return recommendations;
  }

  private static mapInterestsToCareerPathways(interests: string[]): string[] {
    const pathwayMap: Record<string, string[]> = {
      'computer science': ['Software Engineering', 'Data Science', 'Cybersecurity'],
      'business': ['Finance', 'Marketing', 'Entrepreneurship', 'Consulting'],
      'engineering': ['Mechanical Engineering', 'Electrical Engineering', 'Biomedical Engineering'],
      'medicine': ['Pre-Med', 'Nursing', 'Public Health', 'Pharmacy'],
      'arts': ['Fine Arts', 'Graphic Design', 'Film', 'Music'],
      'law': ['Pre-Law', 'Political Science', 'Criminal Justice']
    };

    const pathways: string[] = [];
    for (const interest of interests) {
      const lower = interest.toLowerCase();
      for (const [key, values] of Object.entries(pathwayMap)) {
        if (lower.includes(key)) {
          pathways.push(...values);
        }
      }
    }

    return [...new Set(pathways)];
  }

  private static generateMajorResearch(interests: string[]): string[] {
    return interests.map(i => `Research ${i} programs at different colleges`);
  }

  private static assessIndustryAlignment(interests: string[], pathways: string[]): 'strong' | 'moderate' | 'weak' {
    if (interests.length >= 2 && pathways.length >= 3) return 'strong';
    if (interests.length >= 1 && pathways.length >= 1) return 'moderate';
    return 'weak';
  }

  private static generateCareerRecommendations(
    grade: GradeLevel,
    interests: string[],
    pathways: string[]
  ): string[] {
    const recommendations: string[] = [];
    
    if (interests.length === 0) {
      recommendations.push('Explore different career fields through internships, job shadowing, or research');
    }
    
    if (pathways.length === 0) {
      recommendations.push('Research career pathways related to your interests');
    }
    
    if (grade === 11) {
      recommendations.push('Narrow down to 2-3 potential majors for college applications');
    }

    return recommendations;
  }

  private static assessTimelineAwareness(
    grade: GradeLevel,
    profile: any
  ): 'excellent' | 'good' | 'fair' | 'poor' {
    if (!profile) return 'poor';

    let signals = 0;
    if (profile.goals || profile.academicGoals || profile.academic_goals) signals++;
    if (profile.testScores || profile.satScore || profile.sat_score) signals++;
    if (profile.selectedSchools || profile.selected_schools || profile.collegeList) signals++;
    if (profile.deadlineAwareness || profile.deadline_awareness || profile.knowsDeadlines) signals++;

    if (grade === 11) {
      if (signals >= 3) return 'excellent';
      if (signals === 2) return 'good';
      if (signals === 1) return 'fair';
      return 'poor';
    }
    // Grades 9-10: lower bar — they still have time
    if (signals >= 2) return 'good';
    if (signals >= 1) return 'fair';
    return 'fair';
  }

  private static buildApplicationChecklist(
    grade: GradeLevel,
    profile: any
  ): {
    essays: boolean;
    recommendations: boolean;
    testScores: boolean;
    transcripts: boolean;
    financialAid: boolean;
  } {
    return {
      essays: grade === 11 ? (profile.essaysStarted || false) : false,
      recommendations: grade === 11 ? (profile.recommendationsRequested || false) : false,
      testScores: (profile.satScore || profile.actScore) ? true : false,
      transcripts: true, // Usually available
      financialAid: profile.financialAidAwareness || false
    };
  }

  private static assessFinancialPlanning(profile: any): 'complete' | 'partial' | 'none' {
    if (profile.budget && profile.financialAidAwareness) return 'complete';
    if (profile.budget || profile.financialAidAwareness) return 'partial';
    return 'none';
  }

  private static assessSupportSystem(profile: any): 'strong' | 'moderate' | 'weak' {
    if (!profile) return 'weak';

    let signals = 0;
    const isFirstGen = profile.firstGeneration || profile.first_generation || profile.isFirstGen;
    if (!isFirstGen) signals++; // not first-gen is a support signal
    if (profile.counselorAccess || profile.has_counselor || profile.hasCounselor) signals++;
    if (profile.parentInvolvement || profile.parent_involvement || profile.parentSupport) signals++;
    if (profile.mentorAccess || profile.has_mentor || profile.hasMentor) signals++;

    if (signals >= 3) return 'strong';
    if (signals >= 1) return 'moderate';
    // First-gen with zero other signals
    return 'weak';
  }

  private static generateCollegeReadinessRecommendations(
    grade: GradeLevel,
    timelineAwareness: string,
    checklist: any,
    financialPlanning: string,
    supportSystem: string
  ): string[] {
    const recommendations: string[] = [];
    
    if (grade === 11) {
      recommendations.push('Start working on college essays in summer before 12th grade');
      recommendations.push('Request recommendation letters early (September)');
      recommendations.push('Complete FAFSA and CSS Profile when they open (October)');
    } else if (grade === 10) {
      recommendations.push('Research colleges and build a preliminary list');
      recommendations.push('Start thinking about essay topics and experiences');
    } else if (grade === 9) {
      recommendations.push('Focus on building strong academic and extracurricular foundation');
      recommendations.push('Explore different interests and career paths');
    }

    if (financialPlanning === 'none') {
      recommendations.push('Research financial aid options and requirements');
    }

    return recommendations;
  }

  private static identifyStrengths(
    academic: AcademicReadinessAssessment,
    testPrep: TestPrepAssessment,
    activities: ActivityAssessment,
    career: CareerMajorAssessment,
    college: CollegeReadinessAssessment
  ): string[] {
    const strengths: string[] = [];
    
    if (academic.score >= 70) strengths.push('Strong academic performance');
    if (testPrep.score >= 70) strengths.push('Good test prep planning');
    if (activities.score >= 70) strengths.push('Strong extracurricular involvement');
    if (career.score >= 70) strengths.push('Clear career interests');
    if (college.score >= 70) strengths.push('Good college readiness');

    return strengths;
  }

  private static identifyWeaknesses(
    academic: AcademicReadinessAssessment,
    testPrep: TestPrepAssessment,
    activities: ActivityAssessment,
    career: CareerMajorAssessment,
    college: CollegeReadinessAssessment
  ): string[] {
    const weaknesses: string[] = [];
    
    if (academic.score < 50) weaknesses.push('Academic performance needs improvement');
    if (testPrep.score < 50) weaknesses.push('Test prep planning incomplete');
    if (activities.score < 50) weaknesses.push('Limited extracurricular involvement');
    if (career.score < 50) weaknesses.push('Unclear career direction');
    if (college.score < 50) weaknesses.push('College readiness needs work');

    return weaknesses;
  }

  private static generateActionPlan(
    grade: GradeLevel,
    academic: AcademicReadinessAssessment,
    testPrep: TestPrepAssessment,
    activities: ActivityAssessment,
    career: CareerMajorAssessment,
    college: CollegeReadinessAssessment
  ): ActionPlanItem[] {
    const plan: ActionPlanItem[] = [];

    // Academic items
    if (academic.score < 70) {
      plan.push({
        category: 'academic',
        task: 'Improve GPA through focused study and time management',
        priority: 'high',
        estimatedHours: 10
      });
    }

    // Test prep items
    if (testPrep.testReadiness === 'not-ready' || testPrep.testReadiness === 'needs-prep') {
      plan.push({
        category: 'test-prep',
        task: 'Start test prep and take practice tests',
        priority: grade === 11 ? 'high' : 'medium',
        dueDate: testPrep.timeline.prepStartDate,
        estimatedHours: 20
      });
    }

    // Activity items
    if (activities.activityCount < 2) {
      plan.push({
        category: 'activities',
        task: 'Join 1-2 meaningful extracurricular activities',
        priority: 'medium',
        estimatedHours: 5
      });
    }

    // Career items
    if (career.interests.length === 0) {
      plan.push({
        category: 'career',
        task: 'Explore career interests through research and experiences',
        priority: 'medium',
        estimatedHours: 8
      });
    }

    // College readiness items
    if (grade === 11 && !college.applicationPrepChecklist.essays) {
      plan.push({
        category: 'college-readiness',
        task: 'Start brainstorming and drafting college essays',
        priority: 'high',
        estimatedHours: 15
      });
    }

    return plan;
  }

  private static generateTimeline(
    grade: GradeLevel,
    actionPlan: ActionPlanItem[]
  ): TimelineItem[] {
    const now = new Date();
    const timeline: TimelineItem[] = [];

    // Generate 12-month timeline
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const month = date.toLocaleString('default', { month: 'long' });
      const year = date.getFullYear();

      const tasks: string[] = [];
      const milestones: string[] = [];

      // Grade-specific milestones
      if (grade === 9 && i === 2) {
        milestones.push('End of 9th grade - maintain strong GPA');
      } else if (grade === 10 && i === 2) {
        milestones.push('End of 10th grade - take first practice SAT/ACT');
      } else if (grade === 11 && i === 2) {
        milestones.push('End of 11th grade - take official SAT/ACT');
      } else if (grade === 11 && i === 5) {
        milestones.push('Summer before 12th grade - start college essays');
      }

      // Add relevant action plan items
      actionPlan.forEach(item => {
        if (item.dueDate) {
          const dueDate = new Date(item.dueDate);
          if (dueDate.getMonth() === date.getMonth() && dueDate.getFullYear() === date.getFullYear()) {
            tasks.push(item.task);
          }
        }
      });

      if (tasks.length > 0 || milestones.length > 0) {
        timeline.push({ month, year, tasks, milestones });
      }
    }

    return timeline;
  }

  /**
   * Assess Grade 9 student - India version
   */
  private static assessGrade9India(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 9 India assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade9India'
        });
        return this.getDefaultResult(9);
      }

      const academicReadiness = this.assessAcademicReadiness(9, studentProfile);
      const testPrep = this.assessTestPrepIndia(9, studentProfile);
      const activities = this.assessActivities(9, studentProfile);
      const careerMajor = this.assessCareerMajor(9, studentProfile);
      const collegeReadiness = this.assessCollegeReadinessIndia(9, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.3) +
        (testPrep.score * 0.2) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.15)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(9, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(9, actionPlan);

      return {
        grade: 9,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade9India'
      });
      return this.getDefaultResult(9);
    }
  }

  /**
   * Assess Grade 10 student - India version
   */
  private static assessGrade10India(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 10 India assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade10India'
        });
        return this.getDefaultResult(10);
      }

      const academicReadiness = this.assessAcademicReadiness(10, studentProfile);
      const testPrep = this.assessTestPrepIndia(10, studentProfile);
      const activities = this.assessActivities(10, studentProfile);
      const careerMajor = this.assessCareerMajor(10, studentProfile);
      const collegeReadiness = this.assessCollegeReadinessIndia(10, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.3) +
        (testPrep.score * 0.25) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.1)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(10, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(10, actionPlan);

      return {
        grade: 10,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade10India'
      });
      return this.getDefaultResult(10);
    }
  }

  /**
   * Assess Grade 11 student - India version
   */
  private static assessGrade11India(studentProfile: any): MicroAssessmentResult {
    try {
      // Input validation
      if (!studentProfile || typeof studentProfile !== 'object') {
        logError(new Error('Invalid student profile for Grade 11 India assessment'), {
          component: 'MicroAssessmentService',
          action: 'assessGrade11India'
        });
        return this.getDefaultResult(11);
      }

      const academicReadiness = this.assessAcademicReadiness(11, studentProfile);
      const testPrep = this.assessTestPrepIndia(11, studentProfile);
      const activities = this.assessActivities(11, studentProfile);
      const careerMajor = this.assessCareerMajor(11, studentProfile);
      const collegeReadiness = this.assessCollegeReadinessIndia(11, studentProfile);

      const overallScore = Math.round(
        (academicReadiness.score * 0.25) +
        (testPrep.score * 0.3) +
        (activities.score * 0.2) +
        (careerMajor.score * 0.15) +
        (collegeReadiness.score * 0.1)
      );

      const strengths = this.identifyStrengths(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const weaknesses = this.identifyWeaknesses(academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const actionPlan = this.generateActionPlan(11, academicReadiness, testPrep, activities, careerMajor, collegeReadiness);
      const timeline = this.generateTimeline(11, actionPlan);

      return {
        grade: 11,
        academicReadiness,
        testPrep,
        activities,
        careerMajor,
        collegeReadiness,
        overallScore,
        strengths,
        weaknesses,
        actionPlan,
        timeline
      };
    } catch (error) {
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessGrade11India'
      });
      return this.getDefaultResult(11);
    }
  }

  /**
   * Assess test prep readiness - India version with TOEFL/IELTS awareness
   */
  private static assessTestPrepIndia(
    grade: GradeLevel,
    profile: any
  ): TestPrepAssessment {
    const baseAssessment = this.assessTestPrep(grade, profile);
    
    // Add TOEFL/IELTS awareness
    const hasTOEFL = profile.toeflScore || profile.toefl_score;
    const hasIELTS = profile.ieltsScore || profile.ielts_score;
    const toeflTestDate = profile.toefl_test_date;
    const ieltsTestDate = profile.ielts_test_date;
    
    // Get test prep recommendations from IndiaTestTimelineService
    try {
      const testPrepRecs = IndiaTestTimelineService.getTestPrepRecommendations({
        residency_country: 'India',
        sat_test_date: profile.sat_test_date || null,
        toefl_test_date: toeflTestDate || null,
        ielts_test_date: ieltsTestDate || null,
        toefl_score: hasTOEFL ? (profile.toeflScore || profile.toefl_score) : null,
        ielts_score: hasIELTS ? (profile.ieltsScore || profile.ielts_score) : null,
        target_toefl_score: profile.target_toefl_score || 100,
        target_ielts_score: profile.target_ielts_score || 7.0
      });
      
      testPrepRecs.forEach(rec => {
        baseAssessment.prepStrategy.push(`${rec.test}: ${rec.recommendation}`);
      });
    } catch (error) {
      // Graceful degradation if service fails
      logError(error as Error, {
        component: 'MicroAssessmentService',
        action: 'assessTestPrepIndia'
      });
    }
    
    // Add TOEFL/IELTS specific recommendations
    if (!hasTOEFL && !hasIELTS) {
      baseAssessment.prepStrategy.push('Plan for TOEFL or IELTS - required for US college applications');
      baseAssessment.prepStrategy.push('Aim for TOEFL 100+ or IELTS 7.0+ for competitive schools');
    } else if (hasTOEFL && (profile.toeflScore || profile.toefl_score) < 100) {
      baseAssessment.prepStrategy.push('Consider retaking TOEFL to reach 100+ for better school options');
    } else if (hasIELTS && (profile.ieltsScore || profile.ielts_score) < 7.0) {
      baseAssessment.prepStrategy.push('Consider retaking IELTS to reach 7.0+ for better school options');
    }
    
    return baseAssessment;
  }

  /**
   * Assess college readiness - India version with US application focus
   */
  private static assessCollegeReadinessIndia(
    grade: GradeLevel,
    profile: any
  ): CollegeReadinessAssessment {
    const baseAssessment = this.assessCollegeReadiness(grade, profile);
    
    // Add India-specific recommendations
    baseAssessment.recommendations.push(
      'Research credential evaluation services (WES/ECE) for transcript conversion',
      'Understand US application deadlines (typically October-January for fall admission)',
      'Plan for visa timeline (I-20, SEVIS, F-1 visa interview)',
      'Research international student financial aid opportunities'
    );
    
    // Add credential evaluation awareness
    const hasCredentialEvaluation = profile.credential_evaluation_status || false;
    if (!hasCredentialEvaluation && grade >= 10) {
      baseAssessment.recommendations.push(
        'Start credential evaluation process early (WES or ECE) - can take 2-4 weeks'
      );
    }
    
    // Add visa timeline awareness
    if (grade === 11) {
      baseAssessment.recommendations.push(
        'Plan visa timeline: I-20 request (after acceptance), SEVIS payment, visa interview (typically May-July)'
      );
    }
    
    return baseAssessment;
  }

  private static getDefaultResult(grade: GradeLevel): MicroAssessmentResult {
    return {
      grade,
      academicReadiness: {
        currentGPA: 0,
        gpaTrajectory: 'stable',
        courseRigor: 'low',
        apIBCount: 0,
        apIBPlanned: 0,
        subjectStrengths: [],
        subjectWeaknesses: [],
        recommendations: ['Complete assessment to get personalized recommendations'],
        score: 0
      },
      testPrep: {
        testType: 'Neither',
        testReadiness: 'not-ready',
        timeline: {},
        prepStrategy: [],
        score: 0
      },
      activities: {
        currentActivities: [],
        activityCount: 0,
        leadershipRoles: 0,
        impactLevel: 'low',
        activityStrategy: [],
        recommendations: [],
        score: 0
      },
      careerMajor: {
        interests: [],
        careerPathways: [],
        majorResearch: [],
        industryAlignment: 'weak',
        recommendations: [],
        score: 0
      },
      collegeReadiness: {
        timelineAwareness: 'poor',
        applicationPrepChecklist: {
          essays: false,
          recommendations: false,
          testScores: false,
          transcripts: false,
          financialAid: false
        },
        financialPlanning: 'none',
        supportSystem: 'weak',
        recommendations: [],
        score: 0
      },
      overallScore: 0,
      strengths: [],
      weaknesses: ['Complete assessment to identify areas for improvement'],
      actionPlan: [],
      timeline: []
    };
  }
}
