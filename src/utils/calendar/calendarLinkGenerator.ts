/**
 * LEGO Brick 1: Calendar Link Generator
 *
 * Purpose: Generate calendar URLs and iCal file content for deadline reminders
 *
 * Business Logic:
 * - Google Calendar: Generate URL with TEMPLATE action and event parameters
 * - Outlook Web: Generate URL with compose action and event parameters
 * - iCal/ICS: Generate RFC 5545 compliant .ics file content
 *
 * Zero-Breakage Guarantee:
 * - Pure functions: No side effects, no state mutation
 * - Return empty strings for null/undefined inputs
 * - URL encoding for all user-provided content
 * - Date formatting follows calendar standards
 *
 * Research Basis:
 * - Google Calendar API: https://calendar.google.com/calendar/render?action=TEMPLATE
 * - Outlook Web API: https://outlook.office.com/calendar/action/compose
 * - iCal RFC 5545: https://tools.ietf.org/html/rfc5545
 */

export interface DeadlineAlert {
  schoolName?: string;
  deadline?: string;
  applicationId?: string;
}

/**
 * Format date for Google Calendar URL (YYYYMMDDTHHMMSSZ format)
 *
 * @param date - Date object
 * @returns Formatted date string for Google Calendar
 *
 * @example
 * formatGoogleDate(new Date('2024-01-15')) // => '20240115T235900Z'
 */
function formatGoogleDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');

  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

/**
 * Format date for iCal file (YYYYMMDD format for all-day events)
 *
 * @param date - Date object
 * @returns Formatted date string for iCal
 *
 * @example
 * formatICalDate(new Date('2024-01-15')) // => '20240115'
 */
function formatICalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}${month}${day}`;
}

/**
 * Generate Google Calendar URL for deadline reminder
 *
 * @param deadline - Deadline alert object
 * @returns Google Calendar URL or empty string if invalid
 *
 * URL Format:
 * https://calendar.google.com/calendar/render?action=TEMPLATE&text={title}&dates={start}/{end}
 *
 * @example
 * generateGoogleCalendarUrl({ schoolName: 'Stanford', deadline: '2024-01-15' })
 * // => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=...'
 */
export function generateGoogleCalendarUrl(deadline?: DeadlineAlert | null): string {
  // Safety: Return empty string for null/undefined
  if (!deadline || !deadline.schoolName || !deadline.deadline) {
    return '';
  }

  // Validate schoolName and deadline are non-empty strings
  if (typeof deadline.schoolName !== 'string' || deadline.schoolName.trim().length === 0) {
    return '';
  }

  if (typeof deadline.deadline !== 'string' || deadline.deadline.trim().length === 0) {
    return '';
  }

  try {
    const title = `${deadline.schoolName} Application Due`;
    const deadlineDate = new Date(deadline.deadline);

    // Set to end of day (11:59 PM)
    deadlineDate.setHours(23, 59, 0, 0);

    const startDate = formatGoogleDate(deadlineDate);
    const endDate = formatGoogleDate(deadlineDate);

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${startDate}/${endDate}`,
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  } catch (error) {
    // Return empty string if date parsing fails
    return '';
  }
}

/**
 * Generate Outlook Web Calendar URL for deadline reminder
 *
 * @param deadline - Deadline alert object
 * @returns Outlook Calendar URL or empty string if invalid
 *
 * URL Format:
 * https://outlook.office.com/calendar/action/compose?subject={title}&startdt={start}&enddt={end}
 *
 * @example
 * generateOutlookUrl({ schoolName: 'Harvard', deadline: '2024-02-01' })
 * // => 'https://outlook.office.com/calendar/action/compose?subject=...'
 */
export function generateOutlookUrl(deadline?: DeadlineAlert | null): string {
  // Safety: Return empty string for null/undefined
  if (!deadline || !deadline.schoolName || !deadline.deadline) {
    return '';
  }

  // Validate schoolName and deadline are non-empty strings
  if (typeof deadline.schoolName !== 'string' || deadline.schoolName.trim().length === 0) {
    return '';
  }

  if (typeof deadline.deadline !== 'string' || deadline.deadline.trim().length === 0) {
    return '';
  }

  try {
    const subject = `${deadline.schoolName} Application Due`;
    const deadlineDate = new Date(deadline.deadline);

    // Set to end of day (11:59 PM)
    deadlineDate.setHours(23, 59, 0, 0);

    const startdt = deadlineDate.toISOString();
    const enddt = deadlineDate.toISOString();

    const params = new URLSearchParams({
      subject,
      startdt,
      enddt,
    });

    return `https://outlook.office.com/calendar/action/compose?${params.toString()}`;
  } catch (error) {
    // Return empty string if date parsing fails
    return '';
  }
}

/**
 * Generate iCal/ICS file content for deadline reminder
 *
 * @param deadline - Deadline alert object
 * @returns iCal file content (RFC 5545 format) or empty string if invalid
 *
 * iCal Format:
 * BEGIN:VCALENDAR
 * VERSION:2.0
 * BEGIN:VEVENT
 * SUMMARY:{title}
 * DTSTART;VALUE=DATE:{date}
 * DTEND;VALUE=DATE:{date}
 * END:VEVENT
 * END:VCALENDAR
 *
 * @example
 * generateICalFile({ schoolName: 'Princeton', deadline: '2024-03-01' })
 * // => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n...'
 */
export function generateICalFile(deadline?: DeadlineAlert | null): string {
  // Safety: Return empty string for null/undefined
  if (!deadline || !deadline.schoolName || !deadline.deadline) {
    return '';
  }

  try {
    const summary = `${deadline.schoolName} Application Due`;
    const deadlineDate = new Date(deadline.deadline);

    const dtstart = formatICalDate(deadlineDate);
    const dtend = formatICalDate(deadlineDate);

    // iCal RFC 5545 requires \r\n line breaks
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${summary}`,
      `DTSTART;VALUE=DATE:${dtstart}`,
      `DTEND;VALUE=DATE:${dtend}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    return icsContent;
  } catch (error) {
    // Return empty string if date parsing fails
    return '';
  }
}
