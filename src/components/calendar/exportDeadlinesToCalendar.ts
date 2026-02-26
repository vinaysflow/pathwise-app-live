/**
 * exportDeadlinesToCalendar
 *
 * Exports college deadlines to iCal format for calendar import
 */

import { Capacitor } from '@capacitor/core';
import type { Deadline } from './CalendarIntegration.types';
import { ICAL_CONSTANTS, DEFAULTS } from './CalendarIntegration.types';

/**
 * Export deadlines to iCal format (.ics file)
 *
 * Creates an iCal-formatted file containing all deadlines and triggers
 * a browser download. Compatible with Google Calendar, Outlook, and Apple Calendar.
 *
 * @param deadlines - Array of deadline objects to export
 * @returns Promise resolving to true on success, false on error
 */
export async function exportDeadlinesToCalendar(deadlines: Deadline[]): Promise<boolean> {
  try {
    // Generate VEVENT entries for each deadline
    const vevents = deadlines.map(deadline => {
      const date = new Date(deadline.date);
      const dateStr = date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const uid = deadline.id || Math.random().toString(36).substr(2, 9);

      return `BEGIN:VEVENT
UID:${uid}@aurviaglobal.com
DTSTAMP:${timestamp}
DTSTART:${dateStr}
DTEND:${dateStr}
SUMMARY:${deadline.school} - ${deadline.type}
DESCRIPTION:${deadline.description || 'College application deadline'}
LOCATION:${deadline.location || 'Online'}
STATUS:CONFIRMED
TRANSP:OPAQUE
END:VEVENT`;
    }).join('\n');

    // Build complete iCal file
    const icalData = `BEGIN:VCALENDAR
VERSION:${ICAL_CONSTANTS.VERSION}
PRODID:${ICAL_CONSTANTS.PRODID}
CALSCALE:${ICAL_CONSTANTS.CALSCALE}
METHOD:${ICAL_CONSTANTS.METHOD}
X-WR-CALNAME:${ICAL_CONSTANTS.CALNAME}
X-WR-CALDESC:${ICAL_CONSTANTS.CALDESC}
X-WR-TIMEZONE:${ICAL_CONSTANTS.TIMEZONE}

${vevents}

END:VCALENDAR`;

    if (Capacitor.isNativePlatform()) {
      // Native: write to cache dir and open share sheet
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      await Filesystem.writeFile({
        path: DEFAULTS.fileDownloadName,
        data: icalData,
        directory: Directory.Cache,
      });
      const uri = await Filesystem.getUri({
        path: DEFAULTS.fileDownloadName,
        directory: Directory.Cache,
      });
      await Share.share({ title: 'College Deadlines', url: uri.uri });
    } else {
      // Web: standard <a>.click() download
      const blob = new Blob([icalData], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = DEFAULTS.fileDownloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    if (import.meta.env.DEV) console.log('📅 Calendar exported successfully');
    return true;
  } catch (error) {
    console.error('❌ Error exporting calendar:', error);
    return false;
  }
}
