import { TimelineManager } from '../timeline/core/TimelineManager';
import type { Milestone } from '../timeline/types';

type IndiaTestProfile = {
  residency_country?: string | null;
  sat_test_date?: string | null;
  toefl_test_date?: string | null;
  ielts_test_date?: string | null;
  ap_test_dates?: string[] | null; // Array of AP exam dates
  subject_test_dates?: string[] | null; // Array of SAT Subject Test dates
  toefl_score?: number | null; // Current TOEFL score for retake planning
  ielts_score?: number | null; // Current IELTS score for retake planning
  target_toefl_score?: number | null; // Target TOEFL score
  target_ielts_score?: number | null; // Target IELTS score
};

type RecommendedTestDatesParams = {
  grade: '9th' | '10th' | '11th' | '12th';
  applicationDeadline?: string | null;
  today?: Date;
};

type RecommendedTestDates = {
  toeflBy: string;
  satWindow: { start: string; end: string };
  retakeWindow: { start: string; end: string };
  notes: string[];
};

type SATTestCenter = {
  city: string;
  name: string;
  capacity: number;
  registrationDeadline: string;
  nextTestDate: string;
};

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function academicYearEnd(reference: Date): Date {
  const year = reference.getMonth() <= 4 ? reference.getFullYear() : reference.getFullYear() + 1;
  return new Date(year, 4, 31); // May 31
}

function addMilestone(
  manager: TimelineManager,
  milestone: Omit<Milestone, 'id'>
): void {
  manager.addMilestone(milestone);
}

export class IndiaTestTimelineService {
  /**
   * Get recommended test dates for India-based students
   */
  static getRecommendedTestDates(params: RecommendedTestDatesParams): RecommendedTestDates {
    const today = params.today ?? new Date();
    const yearEnd = academicYearEnd(today);
    const notes: string[] = [];

    // TOEFL: by end of Class 11
    const toeflBy = new Date(yearEnd);

    // SAT: summer between Class 11 and 12
    const summerStart = new Date(yearEnd.getFullYear(), 5, 1); // Jun 1
    const summerEnd = new Date(yearEnd.getFullYear(), 7, 31); // Aug 31

    // Retake window: early fall (Sep-Oct) for one more attempt
    const retakeStart = addDays(summerEnd, 30);
    const retakeEnd = addDays(summerEnd, 90);

    const deadline = parseDate(params.applicationDeadline || null);
    if (deadline && deadline < summerEnd) {
      notes.push('Application deadline is earlier than the SAT summer window. Aim for an earlier test date.');
    }

    if (params.grade !== '11th') {
      notes.push('Recommendations are optimized for a typical India Grade 11-12 timeline.');
    }

    return {
      toeflBy: toeflBy.toISOString(),
      satWindow: { start: summerStart.toISOString(), end: summerEnd.toISOString() },
      retakeWindow: { start: retakeStart.toISOString(), end: retakeEnd.toISOString() },
      notes,
    };
  }

  /**
   * Calculate TOEFL gap to target score
   */
  static calculateTOEFLGap(currentScore: number | null | undefined, targetScore: number = 100): number {
    if (!currentScore) return targetScore;
    return Math.max(0, targetScore - currentScore);
  }

  /**
   * Get SAT test centers in India
   */
  static getSATTestCentersIndia(city?: string): SATTestCenter[] {
    const centers: SATTestCenter[] = [
      {
        city: 'Delhi',
        name: 'Prometric Testing Center - New Delhi',
        capacity: 120,
        registrationDeadline: '2026-06-15',
        nextTestDate: '2026-08-24',
      },
      {
        city: 'Mumbai',
        name: 'Prometric Testing Center - Mumbai',
        capacity: 100,
        registrationDeadline: '2026-06-15',
        nextTestDate: '2026-08-24',
      },
      {
        city: 'Bengaluru',
        name: 'Prometric Testing Center - Bengaluru',
        capacity: 90,
        registrationDeadline: '2026-06-15',
        nextTestDate: '2026-08-24',
      },
      {
        city: 'Hyderabad',
        name: 'Prometric Testing Center - Hyderabad',
        capacity: 80,
        registrationDeadline: '2026-06-15',
        nextTestDate: '2026-08-24',
      },
    ];

    if (!city) return centers;
    const normalized = city.trim().toLowerCase();
    return centers.filter(center => center.city.toLowerCase() === normalized);
  }

  /**
   * Idempotently syncs India test milestones (SAT/TOEFL) into TimelineManager.
   * Stored in localStorage via TimelineManager.
   */
  static syncFromProfile(profile: IndiaTestProfile): void {
    if ((profile.residency_country || 'US') !== 'India') return;

    const manager = new TimelineManager();

    // Remove previously generated India test milestones
    const existing = manager.getAllMilestones();
    existing
      .filter(m => typeof m.notes === 'string' && m.notes.startsWith('india:test:'))
      .forEach(m => manager.removeMilestone(m.id));

    const satTest = parseDate(profile.sat_test_date);
    if (satTest) {
      const satReg = addDays(satTest, -30);
      const satScore = addDays(satTest, 14);

      addMilestone(manager, {
        type: 'test',
        title: 'SAT Registration Deadline',
        description: 'Register before this deadline to take the SAT.',
        date: satReg,
        completed: false,
        notes: 'india:test:sat:registration',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'SAT Test Date',
        description: 'SAT test day.',
        date: satTest,
        completed: false,
        notes: 'india:test:sat:test',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'SAT Score Available (est.)',
        description: 'Estimated score availability (~2 weeks after test).',
        date: satScore,
        completed: false,
        notes: 'india:test:sat:score',
      });
    }

    const toeflTest = parseDate(profile.toefl_test_date);
    if (toeflTest) {
      const toeflReg = addDays(toeflTest, -21);
      const toeflScore = addDays(toeflTest, 6);

      addMilestone(manager, {
        type: 'test',
        title: 'TOEFL Registration Deadline (est.)',
        description: 'Estimated registration deadline (set your real one if needed).',
        date: toeflReg,
        completed: false,
        notes: 'india:test:toefl:registration',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'TOEFL Test Date',
        description: 'TOEFL test day.',
        date: toeflTest,
        completed: false,
        notes: 'india:test:toefl:test',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'TOEFL Score Available (est.)',
        description: 'Estimated score availability (~6 days after test).',
        date: toeflScore,
        completed: false,
        notes: 'india:test:toefl:score',
      });
      
      // Score reporting deadline (typically 2-4 weeks after score available)
      const scoreReportingDeadline = addDays(toeflScore, 14);
      addMilestone(manager, {
        type: 'test',
        title: 'TOEFL Score Reporting Deadline',
        description: 'Send official TOEFL scores to colleges (if required).',
        date: scoreReportingDeadline,
        completed: false,
        notes: 'india:test:toefl:reporting',
      });
      
      // Retake planning if score below target
      const currentScore = profile.toefl_score;
      const targetScore = profile.target_toefl_score || 100; // Default target
      if (currentScore && currentScore < targetScore) {
        const retakeDate = addDays(toeflTest, 30); // Suggest retake 30 days later
        addMilestone(manager, {
          type: 'test',
          title: 'TOEFL Retake Recommended',
          description: `Current score: ${currentScore}, Target: ${targetScore}. Consider retaking if needed.`,
          date: retakeDate,
          completed: false,
          notes: 'india:test:toefl:retake',
        });
      }
    }

    // IELTS timeline
    const ieltsTest = parseDate(profile.ielts_test_date);
    if (ieltsTest) {
      const ieltsReg = addDays(ieltsTest, -21);
      const ieltsScore = addDays(ieltsTest, 13); // IELTS scores typically available in 13 days

      addMilestone(manager, {
        type: 'test',
        title: 'IELTS Registration Deadline (est.)',
        description: 'Estimated registration deadline (set your real one if needed).',
        date: ieltsReg,
        completed: false,
        notes: 'india:test:ielts:registration',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'IELTS Test Date',
        description: 'IELTS test day.',
        date: ieltsTest,
        completed: false,
        notes: 'india:test:ielts:test',
      });
      addMilestone(manager, {
        type: 'test',
        title: 'IELTS Score Available (est.)',
        description: 'Estimated score availability (~13 days after test).',
        date: ieltsScore,
        completed: false,
        notes: 'india:test:ielts:score',
      });
      
      // Score reporting deadline
      const ieltsReportingDeadline = addDays(ieltsScore, 14);
      addMilestone(manager, {
        type: 'test',
        title: 'IELTS Score Reporting Deadline',
        description: 'Send official IELTS scores to colleges (if required).',
        date: ieltsReportingDeadline,
        completed: false,
        notes: 'india:test:ielts:reporting',
      });
      
      // Retake planning if score below target
      const currentIeltsScore = profile.ielts_score;
      const targetIeltsScore = profile.target_ielts_score || 7.0; // Default target
      if (currentIeltsScore && currentIeltsScore < targetIeltsScore) {
        const ieltsRetakeDate = addDays(ieltsTest, 30);
        addMilestone(manager, {
          type: 'test',
          title: 'IELTS Retake Recommended',
          description: `Current score: ${currentIeltsScore}, Target: ${targetIeltsScore}. Consider retaking if needed.`,
          date: ieltsRetakeDate,
          completed: false,
          notes: 'india:test:ielts:retake',
        });
      }
    }

    // AP exam timeline
    if (profile.ap_test_dates && Array.isArray(profile.ap_test_dates) && profile.ap_test_dates.length > 0) {
      profile.ap_test_dates.forEach((apDateStr, index) => {
        const apTest = parseDate(apDateStr);
        if (!apTest) return;
        
        const apReg = addDays(apTest, -60); // AP registration typically 60 days before
        const apScore = addDays(apTest, 60); // AP scores typically available in July (~60 days after May exams)

        addMilestone(manager, {
          type: 'test',
          title: `AP Exam ${index + 1} Registration Deadline`,
          description: 'Register for AP exam (typically November for May exams).',
          date: apReg,
          completed: false,
          notes: `india:test:ap:${index}:registration`,
        });
        addMilestone(manager, {
          type: 'test',
          title: `AP Exam ${index + 1} Test Date`,
          description: 'AP exam day (typically in May).',
          date: apTest,
          completed: false,
          notes: `india:test:ap:${index}:test`,
        });
        addMilestone(manager, {
          type: 'test',
          title: `AP Exam ${index + 1} Score Available (est.)`,
          description: 'Estimated AP score availability (typically early July).',
          date: apScore,
          completed: false,
          notes: `india:test:ap:${index}:score`,
        });
      });
    }

    // SAT Subject Test timeline
    if (profile.subject_test_dates && Array.isArray(profile.subject_test_dates) && profile.subject_test_dates.length > 0) {
      profile.subject_test_dates.forEach((subjectDateStr, index) => {
        const subjectTest = parseDate(subjectDateStr);
        if (!subjectTest) return;
        
        const subjectReg = addDays(subjectTest, -30);
        const subjectScore = addDays(subjectTest, 14);

        addMilestone(manager, {
          type: 'test',
          title: `SAT Subject Test ${index + 1} Registration Deadline`,
          description: 'Register for SAT Subject Test.',
          date: subjectReg,
          completed: false,
          notes: `india:test:subject:${index}:registration`,
        });
        addMilestone(manager, {
          type: 'test',
          title: `SAT Subject Test ${index + 1} Test Date`,
          description: 'SAT Subject Test day.',
          date: subjectTest,
          completed: false,
          notes: `india:test:subject:${index}:test`,
        });
        addMilestone(manager, {
          type: 'test',
          title: `SAT Subject Test ${index + 1} Score Available (est.)`,
          description: 'Estimated score availability (~2 weeks after test).',
          date: subjectScore,
          completed: false,
          notes: `india:test:subject:${index}:score`,
        });
      });
    }
  }
  
  /**
   * Get test prep recommendations based on test dates and current scores
   */
  static getTestPrepRecommendations(profile: IndiaTestProfile): Array<{
    test: string;
    recommendation: string;
    priority: 'high' | 'medium' | 'low';
    timeline: string;
  }> {
    const recommendations: Array<{
      test: string;
      recommendation: string;
      priority: 'high' | 'medium' | 'low';
      timeline: string;
    }> = [];
    
    // SAT prep recommendations
    const satTest = parseDate(profile.sat_test_date);
    if (satTest) {
      const daysUntil = Math.ceil((satTest.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      if (daysUntil > 0 && daysUntil <= 90) {
        recommendations.push({
          test: 'SAT',
          recommendation: daysUntil <= 30 
            ? 'Intensive SAT prep - test is soon!' 
            : 'Continue SAT prep and take practice tests',
          priority: daysUntil <= 30 ? 'high' : 'medium',
          timeline: `${daysUntil} days until test`
        });
      }
    }
    
    // TOEFL prep recommendations
    const toeflTest = parseDate(profile.toefl_test_date);
    if (toeflTest) {
      const daysUntil = Math.ceil((toeflTest.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      const currentScore = profile.toefl_score;
      const targetScore = profile.target_toefl_score || 100;
      
      if (currentScore && currentScore < targetScore) {
        recommendations.push({
          test: 'TOEFL',
          recommendation: `Focus on TOEFL prep - current score ${currentScore} below target ${targetScore}`,
          priority: 'high',
          timeline: daysUntil > 0 ? `${daysUntil} days until test` : 'Test passed - consider retake'
        });
      } else if (daysUntil > 0 && daysUntil <= 60) {
        recommendations.push({
          test: 'TOEFL',
          recommendation: 'Continue TOEFL prep and practice speaking/writing',
          priority: daysUntil <= 21 ? 'high' : 'medium',
          timeline: `${daysUntil} days until test`
        });
      }
    }
    
    // IELTS prep recommendations
    const ieltsTest = parseDate(profile.ielts_test_date);
    if (ieltsTest) {
      const daysUntil = Math.ceil((ieltsTest.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      const currentScore = profile.ielts_score;
      const targetScore = profile.target_ielts_score || 7.0;
      
      if (currentScore && currentScore < targetScore) {
        recommendations.push({
          test: 'IELTS',
          recommendation: `Focus on IELTS prep - current score ${currentScore} below target ${targetScore}`,
          priority: 'high',
          timeline: daysUntil > 0 ? `${daysUntil} days until test` : 'Test passed - consider retake'
        });
      } else if (daysUntil > 0 && daysUntil <= 60) {
        recommendations.push({
          test: 'IELTS',
          recommendation: 'Continue IELTS prep and practice all sections',
          priority: daysUntil <= 21 ? 'high' : 'medium',
          timeline: `${daysUntil} days until test`
        });
      }
    }
    
    return recommendations;
  }
}

