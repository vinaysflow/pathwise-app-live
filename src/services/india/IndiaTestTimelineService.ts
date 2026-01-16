import { TimelineManager } from '../timeline/core/TimelineManager';
import type { Milestone } from '../timeline/types';

type IndiaTestProfile = {
  residency_country?: string | null;
  sat_test_date?: string | null;
  toefl_test_date?: string | null;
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

function addMilestone(
  manager: TimelineManager,
  milestone: Omit<Milestone, 'id'>
): void {
  manager.addMilestone(milestone);
}

export class IndiaTestTimelineService {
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
    }
  }
}

