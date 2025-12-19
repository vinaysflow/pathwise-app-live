/**
 * LEGO Brick 3: CalendarButtons Component
 *
 * Purpose: Display 3 buttons to add deadline to user's calendar
 *
 * Business Logic:
 * - Google Calendar button: Opens Google Calendar with pre-filled event
 * - Outlook button: Opens Outlook Web Calendar with pre-filled event
 * - Download iCal button: Downloads .ics file for any calendar app
 *
 * Zero-Breakage Guarantee:
 * - Returns null for invalid/missing deadline (no errors thrown)
 * - Uses utility functions (generateGoogleCalendarUrl, generateOutlookUrl, generateICalFile)
 * - Downloads triggered via downloadICS (browser Blob API)
 * - No external dependencies (pure client-side)
 *
 * TDD Approach: Tests written FIRST, implementation written to pass tests
 */

import React from 'react';
import {
  generateGoogleCalendarUrl,
  generateOutlookUrl,
  generateICalFile,
  type DeadlineAlert,
} from '../../utils/calendar/calendarLinkGenerator';
import { downloadICS } from '../../utils/calendar/icsDownloader';

interface CalendarButtonsProps {
  deadline?: DeadlineAlert | null;
}

/**
 * CalendarButtons Component
 *
 * Displays 3 buttons to add deadline to user's calendar:
 * 1. Google Calendar (opens in new tab)
 * 2. Outlook Web Calendar (opens in new tab)
 * 3. Download iCal file (triggers browser download)
 *
 * @param deadline - Deadline alert with schoolName and deadline date
 * @returns React component or null if deadline is missing
 *
 * @example
 * <CalendarButtons deadline={{ schoolName: 'Stanford', deadline: '2024-01-15' }} />
 */
export function CalendarButtons({ deadline }: CalendarButtonsProps): JSX.Element | null {
  // Safety: Return null for invalid deadline (tests #5 and #6)
  if (!deadline || !deadline.schoolName || !deadline.deadline) {
    return null;
  }

  /**
   * Handle Google Calendar button click
   * - Generates Google Calendar URL
   * - Opens URL in new browser tab
   */
  const handleGoogleCalendar = () => {
    const url = generateGoogleCalendarUrl(deadline);
    if (url) {
      window.open(url, '_blank');
    }
  };

  /**
   * Handle Outlook Calendar button click
   * - Generates Outlook Web Calendar URL
   * - Opens URL in new browser tab
   */
  const handleOutlook = () => {
    const url = generateOutlookUrl(deadline);
    if (url) {
      window.open(url, '_blank');
    }
  };

  /**
   * Handle iCal Download button click
   * - Generates iCal file content (RFC 5545 format)
   * - Triggers browser download using Blob API
   */
  const handleDownloadICal = () => {
    const icsContent = generateICalFile(deadline);
    if (icsContent) {
      const filename = `${deadline.schoolName.replace(/\s+/g, '-')}-Application-Due.ics`;
      downloadICS(filename, icsContent);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {/* Google Calendar Button (Test #2) */}
      <button
        onClick={handleGoogleCalendar}
        className="flex items-center gap-2 px-4 py-2 bg-white text-gray-800 rounded-lg hover:bg-gray-100 transition-colors shadow-sm text-sm font-medium"
        aria-label="Add to Google Calendar"
      >
        <span>📅</span>
        <span>Google Calendar</span>
      </button>

      {/* Outlook Calendar Button (Test #3) */}
      <button
        onClick={handleOutlook}
        className="flex items-center gap-2 px-4 py-2 bg-white text-gray-800 rounded-lg hover:bg-gray-100 transition-colors shadow-sm text-sm font-medium"
        aria-label="Add to Outlook Calendar"
      >
        <span>📆</span>
        <span>Outlook</span>
      </button>

      {/* Download iCal Button (Test #4) */}
      <button
        onClick={handleDownloadICal}
        className="flex items-center gap-2 px-4 py-2 bg-white text-gray-800 rounded-lg hover:bg-gray-100 transition-colors shadow-sm text-sm font-medium"
        aria-label="Download iCal file"
      >
        <span>⬇️</span>
        <span>Download iCal</span>
      </button>
    </div>
  );
}
