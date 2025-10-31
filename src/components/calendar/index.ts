/**
 * Calendar Components
 *
 * Components for managing college application deadlines and calendar integration
 */

export { CalendarIntegration } from './CalendarIntegration';
export { generateCollegeDeadlines } from './generateCollegeDeadlines';
export { exportDeadlinesToCalendar } from './exportDeadlinesToCalendar';
export type {
  School,
  Deadline,
  CalendarIntegrationProps
} from './CalendarIntegration.types';
export {
  DEADLINE_TYPES,
  PRIORITY_COLORS,
  ICAL_CONSTANTS,
  DEFAULTS
} from './CalendarIntegration.types';
