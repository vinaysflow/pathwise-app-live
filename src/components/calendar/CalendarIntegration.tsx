/**
 * CalendarIntegration Component
 *
 * Displays college application deadlines and allows exporting to calendar
 */

import React, { useState, useEffect } from 'react';
import type { CalendarIntegrationProps, Deadline } from './CalendarIntegration.types';
import { DEFAULTS, PRIORITY_COLORS } from './CalendarIntegration.types';
import { generateCollegeDeadlines } from './generateCollegeDeadlines';
import { exportDeadlinesToCalendar } from './exportDeadlinesToCalendar';

/**
 * CalendarIntegration component
 *
 * Displays college application deadlines with priority-based color coding
 * and allows exporting to iCal format for calendar apps
 */
export const CalendarIntegration: React.FC<CalendarIntegrationProps> = ({
  matchedSchools,
  maxDisplayedDeadlines = DEFAULTS.maxDisplayedDeadlines
}) => {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  // Generate deadlines when schools change
  useEffect(() => {
    if (matchedSchools && matchedSchools.length > 0) {
      const generatedDeadlines = generateCollegeDeadlines(matchedSchools);
      setDeadlines(generatedDeadlines);
    } else {
      setDeadlines([]);
    }
  }, [matchedSchools]);

  // Handle export button click
  const handleExport = async () => {
    setIsExporting(true);
    const success = await exportDeadlinesToCalendar(deadlines);
    setIsExporting(false);

    if (success) {
      if (import.meta.env.DEV) console.log('✅ Calendar exported successfully');
    }
  };

  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Get priority color classes
  const getPriorityClasses = (priority: 'high' | 'medium' | 'low'): string => {
    const colors = PRIORITY_COLORS[priority];
    return `${colors.bg} ${colors.text}`;
  };

  return (
    <div className="bg-white/5 rounded-lg p-4">
      <h4 className="font-semibold text-white mb-4">📅 College Deadlines</h4>

      {deadlines.length > 0 ? (
        <div className="space-y-3">
          {/* Header with count and export button */}
          <div className="flex justify-between items-center mb-3">
            <span className="text-white/80 text-sm">
              {deadlines.length} deadline{deadlines.length !== 1 ? 's' : ''} found
            </span>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              {isExporting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Exporting...
                </>
              ) : (
                <>
                  📅 Export to Calendar
                </>
              )}
            </button>
          </div>

          {/* Scrollable deadline list grouped by school */}
          <div className="max-h-96 overflow-y-auto space-y-4">
            {Array.from(new Set(deadlines.map(d => d.school)))
              .slice(0, Math.ceil(maxDisplayedDeadlines / 4))
              .map(schoolName => {
                const schoolDeadlines = deadlines.filter(d => d.school === schoolName);
                return (
                  <div key={schoolName} className="bg-white/10 rounded-lg p-4 border border-white/20">
                    <h3 className="text-lg font-bold text-white mb-3">
                      📚 {schoolName}
                    </h3>
                    <div className="space-y-2">
                      {schoolDeadlines.map((deadline, index) => (
                        <div
                          key={`${deadline.school}-${deadline.type}-${index}`}
                          className="bg-white/5 rounded-lg p-3 border border-white/10"
                        >
                          <div className="flex justify-between items-start">
                            {/* Type */}
                            <div>
                              <div className="text-white/70 text-sm">
                                {deadline.type}
                              </div>
                            </div>

                            {/* Date and priority */}
                            <div className="text-right">
                              <div className="text-white text-sm font-medium">
                                {formatDate(deadline.date)}
                              </div>
                              <div
                                className={`text-xs px-2 py-1 rounded ${getPriorityClasses(deadline.priority)}`}
                              >
                                {deadline.priority}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Show count of remaining deadlines */}
          {deadlines.length > maxDisplayedDeadlines && (
            <div className="text-center text-white/60 text-sm">
              +{deadlines.length - maxDisplayedDeadlines} more deadline{deadlines.length - maxDisplayedDeadlines !== 1 ? 's' : ''}
            </div>
          )}

          {/* Help text */}
          <div className="text-xs text-white/60 mt-3">
            💡 Import these deadlines into Google Calendar, Outlook, or Apple Calendar
          </div>
        </div>
      ) : (
        // Empty state
        <div className="text-center py-8">
          <div className="text-white/60 text-sm">
            Complete your college matching to see deadlines
          </div>
        </div>
      )}
    </div>
  );
};
