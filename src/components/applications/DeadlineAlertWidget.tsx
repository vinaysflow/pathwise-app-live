/**
 * DeadlineAlertWidget Component
 *
 * Displays urgent deadline alerts for college applications
 * Shows color-coded warnings based on urgency with full accessibility support
 */

import React, { useMemo } from 'react';
import type { DeadlineAlertWidgetProps } from './DeadlineAlertWidget.types';
import { WARNING_LEVEL_STYLES, WARNING_LEVEL_PRIORITY } from './DeadlineAlertWidget.types';
import { formatDate } from '../../services/applications/utils/helpers';
import { CalendarButtons } from '../calendar/CalendarButtons';

/**
 * DeadlineAlertWidget Component
 */
export const DeadlineAlertWidget: React.FC<DeadlineAlertWidgetProps> = ({
  deadlines,
  onClick,
  maxDisplay = 5,
  emptyMessage = 'No urgent deadlines',
  className = '',
}) => {
  // Sort deadlines by priority (most urgent first), then by days until
  const sortedDeadlines = useMemo(() => {
    return [...deadlines].sort((a, b) => {
      const priorityA = WARNING_LEVEL_PRIORITY[a.warningLevel];
      const priorityB = WARNING_LEVEL_PRIORITY[b.warningLevel];

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      return a.daysUntil - b.daysUntil;
    });
  }, [deadlines]);

  // Limit displayed alerts
  const displayedDeadlines = sortedDeadlines.slice(0, maxDisplay);
  const remainingCount = sortedDeadlines.length - displayedDeadlines.length;

  // Format days until text
  const formatDaysUntil = (daysUntil: number): string => {
    if (daysUntil === 0) {
      return 'Due today';
    } else if (daysUntil === 1) {
      return '1 day';
    } else if (daysUntil === -1) {
      return '1 day overdue';
    } else if (daysUntil < 0) {
      return `${Math.abs(daysUntil)} days overdue`;
    } else {
      return `${daysUntil} days`;
    }
  };

  // Handle click
  const handleClick = (applicationId: string) => {
    if (onClick) {
      onClick(applicationId);
    }
  };

  return (
    <div className={`deadline-alert-widget ${className}`}>
      {/* Widget Header */}
      <div className="mb-4">
        <h3 className="text-lg font-bold text-gray-900">
          Deadline Alerts
          {deadlines.length > 0 && (
            <span className="ml-2 text-sm text-gray-600">
              ({deadlines.length})
            </span>
          )}
        </h3>
      </div>

      {/* Alert List */}
      {displayedDeadlines.length === 0 ? (
        /* Empty State */
        <div className="text-center py-8 text-gray-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-3">
          {displayedDeadlines.map((alert) => {
            const style = WARNING_LEVEL_STYLES[alert.warningLevel];
            const isClickable = !!onClick;

            return (
              <div
                key={alert.id}
                data-testid="deadline-alert-item"
                role="alert"
                aria-label={`${alert.schoolName} deadline ${formatDaysUntil(alert.daysUntil)}, ${style.label}`}
                tabIndex={isClickable ? 0 : undefined}
                onClick={() => handleClick(alert.id)}
                onKeyPress={(e) => {
                  if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleClick(alert.id);
                  }
                }}
                className={`
                  bg-gradient-to-br ${style.gradient}
                  ${style.textColor}
                  p-4 rounded-lg shadow-md
                  ${isClickable ? 'cursor-pointer hover:scale-102 transition-transform' : ''}
                `}
              >
                {/* Icon and School Name */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl" aria-hidden="true">
                      {style.icon}
                    </span>
                    <div>
                      <h4 className="font-bold text-lg">
                        {alert.schoolName || 'Unnamed School'}
                      </h4>
                      <span className="text-sm opacity-90">
                        {style.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Deadline Info */}
                <div className="ml-9 space-y-1">
                  <p className="text-sm font-medium">
                    {formatDaysUntil(alert.daysUntil)}
                  </p>
                  <p className="text-xs opacity-75">
                    {formatDate(alert.deadline)}
                  </p>
                </div>

                {/* Calendar Integration Buttons */}
                <div className="mt-3">
                  <CalendarButtons
                    deadline={{
                      schoolName: alert.schoolName,
                      deadline: alert.deadline,
                      applicationId: alert.id,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* "And X more" message */}
          {remainingCount > 0 && (
            <div className="text-center text-sm text-gray-600 pt-2">
              and {remainingCount} more
            </div>
          )}
        </div>
      )}
    </div>
  );
};
