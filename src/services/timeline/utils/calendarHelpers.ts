import { CalendarMonth, CalendarDay, Milestone } from '../types';

/**
 * Calendar utility functions
 */
export const CalendarHelpers = {
  /**
   * Get current academic year (Sep 1 - Aug 31)
   */
  getAcademicYear(): { start: Date; end: Date } {
    const now = new Date();
    const year = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
    return {
      start: new Date(year, 8, 1),     // September 1
      end: new Date(year + 1, 7, 31)   // August 31
    };
  },

  /**
   * Check if date is during school year
   */
  isSchoolYear(date: Date): boolean {
    const { start, end } = CalendarHelpers.getAcademicYear();
    return date >= start && date <= end;
  },

  /**
   * Get current application season
   */
  getApplicationSeason(): 'early' | 'regular' | 'rolling' | 'summer' {
    const month = new Date().getMonth();
    if (month >= 8 && month <= 10) return 'early';     // Sep-Nov: Early apps
    if (month === 11 || month <= 2) return 'regular';  // Dec-Mar: Regular apps
    if (month >= 3 && month <= 4) return 'rolling';    // Apr-May: Rolling
    return 'summer';                                     // Jun-Aug: Summer
  },

  /**
   * Generate calendar for a month with milestones
   */
  generateCalendarMonth(year: number, month: number, milestones: Milestone[]): CalendarMonth {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: CalendarDay[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dayMilestones = milestones.filter(m => {
        const mDate = new Date(m.date);
        return mDate.getFullYear() === year &&
               mDate.getMonth() === month &&
               mDate.getDate() === day;
      });

      days.push({
        date,
        dayOfMonth: day,
        isToday: date.getTime() === today.getTime(),
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        milestones: dayMilestones,
        hasDeadline: dayMilestones.length > 0
      });
    }

    return { year, month, days };
  },

  /**
   * Get months for application season
   */
  getApplicationSeasonMonths(): Date[] {
    const year = new Date().getFullYear();
    return [
      new Date(year, 8),   // September
      new Date(year, 9),   // October
      new Date(year, 10),  // November
      new Date(year, 11),  // December
      new Date(year + 1, 0), // January
      new Date(year + 1, 1), // February
      new Date(year + 1, 2), // March
      new Date(year + 1, 3)  // April
    ];
  },

  /**
   * Format date for display
   */
  formatDate(date: Date, format: 'short' | 'long' | 'relative' = 'short'): string {
    if (format === 'relative') {
      const now = new Date();
      const diffMs = date.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return 'Tomorrow';
      if (diffDays === -1) return 'Yesterday';
      if (diffDays > 0 && diffDays <= 7) return `In ${diffDays} days`;
      if (diffDays < 0 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
    }

    if (format === 'long') {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
};
