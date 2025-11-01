/**
 * Status Workflow Configuration
 *
 * Defines valid status transitions and workflow rules.
 */

import { ApplicationStatus } from '../types';
import type { StatusWorkflowMap, StatusDisplayConfig } from '../types/Status.types';

/**
 * Valid Status Transitions
 * Maps each status to allowed next statuses
 */
export const STATUS_WORKFLOW: StatusWorkflowMap = {
  [ApplicationStatus.NOT_STARTED]: [
    ApplicationStatus.RESEARCHING,
    ApplicationStatus.IN_PROGRESS,
  ],

  [ApplicationStatus.RESEARCHING]: [
    ApplicationStatus.NOT_STARTED, // Can go back
    ApplicationStatus.IN_PROGRESS,
  ],

  [ApplicationStatus.IN_PROGRESS]: [
    ApplicationStatus.RESEARCHING, // Can go back to research
    ApplicationStatus.READY_TO_SUBMIT,
  ],

  [ApplicationStatus.READY_TO_SUBMIT]: [
    ApplicationStatus.IN_PROGRESS, // Can go back to work more
    ApplicationStatus.SUBMITTED,
  ],

  [ApplicationStatus.SUBMITTED]: [
    ApplicationStatus.UNDER_REVIEW, // Automatic or manual transition
  ],

  [ApplicationStatus.UNDER_REVIEW]: [
    ApplicationStatus.DECISION_RECEIVED,
  ],

  [ApplicationStatus.DECISION_RECEIVED]: [
    ApplicationStatus.COMPLETE,
  ],

  [ApplicationStatus.COMPLETE]: [
    // Terminal state - no transitions allowed
  ],
};

/**
 * Status Display Configuration
 * UI presentation for each status
 */
export const STATUS_DISPLAY: Record<ApplicationStatus, StatusDisplayConfig> = {
  [ApplicationStatus.NOT_STARTED]: {
    status: ApplicationStatus.NOT_STARTED,
    label: 'Not Started',
    shortLabel: 'Not Started',
    color: '#9CA3AF', // gray-400
    bgColor: 'bg-gray-500/20',
    icon: '⏸️',
    description: 'Application not yet begun',
    order: 1,
  },

  [ApplicationStatus.RESEARCHING]: {
    status: ApplicationStatus.RESEARCHING,
    label: 'Researching',
    shortLabel: 'Research',
    color: '#3B82F6', // blue-500
    bgColor: 'bg-blue-500/20',
    icon: '🔍',
    description: 'Gathering information about school',
    order: 2,
  },

  [ApplicationStatus.IN_PROGRESS]: {
    status: ApplicationStatus.IN_PROGRESS,
    label: 'In Progress',
    shortLabel: 'In Progress',
    color: '#F59E0B', // yellow-500
    bgColor: 'bg-yellow-500/20',
    icon: '📝',
    description: 'Actively working on application',
    order: 3,
  },

  [ApplicationStatus.READY_TO_SUBMIT]: {
    status: ApplicationStatus.READY_TO_SUBMIT,
    label: 'Ready to Submit',
    shortLabel: 'Ready',
    color: '#8B5CF6', // purple-500
    bgColor: 'bg-purple-500/20',
    icon: '✅',
    description: 'All requirements complete, ready to submit',
    order: 4,
  },

  [ApplicationStatus.SUBMITTED]: {
    status: ApplicationStatus.SUBMITTED,
    label: 'Submitted',
    shortLabel: 'Submitted',
    color: '#10B981', // green-500
    bgColor: 'bg-green-500/20',
    icon: '📤',
    description: 'Application submitted to school',
    order: 5,
  },

  [ApplicationStatus.UNDER_REVIEW]: {
    status: ApplicationStatus.UNDER_REVIEW,
    label: 'Under Review',
    shortLabel: 'Review',
    color: '#06B6D4', // cyan-500
    bgColor: 'bg-cyan-500/20',
    icon: '👀',
    description: 'School is reviewing application',
    order: 6,
  },

  [ApplicationStatus.DECISION_RECEIVED]: {
    status: ApplicationStatus.DECISION_RECEIVED,
    label: 'Decision Received',
    shortLabel: 'Decision',
    color: '#EC4899', // pink-500
    bgColor: 'bg-pink-500/20',
    icon: '📧',
    description: 'Decision received from school',
    order: 7,
  },

  [ApplicationStatus.COMPLETE]: {
    status: ApplicationStatus.COMPLETE,
    label: 'Complete',
    shortLabel: 'Complete',
    color: '#059669', // green-600
    bgColor: 'bg-green-600/20',
    icon: '🎉',
    description: 'All follow-up actions complete',
    order: 8,
  },
};

/**
 * Get display config for a status
 */
export function getStatusDisplay(status: ApplicationStatus): StatusDisplayConfig {
  return STATUS_DISPLAY[status];
}

/**
 * Get all valid next statuses for a given status
 */
export function getValidNextStatuses(currentStatus: ApplicationStatus): ApplicationStatus[] {
  return STATUS_WORKFLOW[currentStatus] || [];
}

/**
 * Check if a status transition is valid
 */
export function canTransitionTo(
  currentStatus: ApplicationStatus,
  newStatus: ApplicationStatus
): boolean {
  const validNext = STATUS_WORKFLOW[currentStatus] || [];
  return validNext.includes(newStatus);
}

/**
 * Status order for sorting
 */
export const STATUS_ORDER: Record<ApplicationStatus, number> = {
  [ApplicationStatus.NOT_STARTED]: 1,
  [ApplicationStatus.RESEARCHING]: 2,
  [ApplicationStatus.IN_PROGRESS]: 3,
  [ApplicationStatus.READY_TO_SUBMIT]: 4,
  [ApplicationStatus.SUBMITTED]: 5,
  [ApplicationStatus.UNDER_REVIEW]: 6,
  [ApplicationStatus.DECISION_RECEIVED]: 7,
  [ApplicationStatus.COMPLETE]: 8,
};
