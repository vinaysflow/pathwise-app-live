/**
 * CalendarIntegration Types
 *
 * Type definitions for calendar integration and deadline management
 */

/**
 * School information
 */
export interface School {
  name: string;
  [key: string]: any; // Allow additional school properties
}

/**
 * College application deadline information
 */
export interface Deadline {
  school: string;
  type: string;
  date: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  id?: string;
  location?: string;
}

/**
 * Props for CalendarIntegration component
 */
export interface CalendarIntegrationProps {
  matchedSchools: School[];
  maxDisplayedDeadlines?: number;
}

/**
 * Deadline types with their default dates
 */
export const DEADLINE_TYPES = {
  EARLY_DECISION: {
    type: 'Early Decision',
    monthDay: '11-01',
    description: 'Early Decision application deadline',
    priority: 'high' as const
  },
  EARLY_ACTION: {
    type: 'Early Action',
    monthDay: '11-15',
    description: 'Early Action application deadline',
    priority: 'high' as const
  },
  REGULAR_DECISION: {
    type: 'Regular Decision',
    monthDay: '01-01',
    description: 'Regular Decision application deadline',
    priority: 'medium' as const,
    nextYear: true
  },
  FAFSA: {
    type: 'FAFSA Deadline',
    monthDay: '03-01',
    description: 'FAFSA financial aid deadline',
    priority: 'high' as const,
    nextYear: true
  }
} as const;

/**
 * Priority color mappings
 */
export const PRIORITY_COLORS = {
  high: {
    bg: 'bg-red-500/20',
    text: 'text-red-400'
  },
  medium: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400'
  },
  low: {
    bg: 'bg-green-500/20',
    text: 'text-green-400'
  }
} as const;

/**
 * iCal format constants
 */
export const ICAL_CONSTANTS = {
  VERSION: '2.0',
  PRODID: '-//MyPathWiz//College Planning//EN',
  CALSCALE: 'GREGORIAN',
  METHOD: 'PUBLISH',
  CALNAME: 'MyPathWiz College Deadlines',
  CALDESC: 'Important college application deadlines',
  TIMEZONE: 'America/New_York'
} as const;

/**
 * Default configuration values
 */
export const DEFAULTS = {
  maxDisplayedDeadlines: 8,
  fileDownloadName: 'mypathwiz-college-deadlines.ics'
} as const;
