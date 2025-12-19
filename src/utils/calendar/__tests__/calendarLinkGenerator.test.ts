import { describe, it, expect } from 'vitest';
import {
  generateGoogleCalendarUrl,
  generateOutlookUrl,
  generateICalFile,
} from '../calendarLinkGenerator';

/**
 * LEGO Brick 1: Calendar Link Generator - Test Suite
 *
 * Testing Strategy:
 * - Test happy paths (valid deadline data)
 * - Test edge cases (null/undefined inputs)
 * - Test date formatting correctness
 * - Test URL encoding
 * - Test iCal RFC 5545 compliance
 *
 * TDD Approach: Write tests FIRST, then implement minimal code to pass
 */

describe('generateGoogleCalendarUrl', () => {
  it('should generate valid Google Calendar URL for valid deadline', () => {
    const deadline = {
      schoolName: 'Stanford University',
      deadline: '2024-01-15',
      applicationId: '123',
    };

    const url = generateGoogleCalendarUrl(deadline);

    expect(url).toContain('https://calendar.google.com/calendar/render');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('text=Stanford+University+Application+Due');
    expect(url).toContain('dates=');
  });

  it('should return empty string for null deadline', () => {
    const url = generateGoogleCalendarUrl(null);
    expect(url).toBe('');
  });

  it('should return empty string for undefined deadline', () => {
    const url = generateGoogleCalendarUrl(undefined);
    expect(url).toBe('');
  });

  it('should return empty string if schoolName is missing', () => {
    const deadline = {
      schoolName: '',
      deadline: '2024-01-15',
      applicationId: '123',
    };

    const url = generateGoogleCalendarUrl(deadline);
    expect(url).toBe('');
  });

  it('should return empty string if deadline date is missing', () => {
    const deadline = {
      schoolName: 'MIT',
      deadline: '',
      applicationId: '123',
    };

    const url = generateGoogleCalendarUrl(deadline);
    expect(url).toBe('');
  });
});

describe('generateOutlookUrl', () => {
  it('should generate valid Outlook Calendar URL for valid deadline', () => {
    const deadline = {
      schoolName: 'Harvard University',
      deadline: '2024-02-01',
      applicationId: '456',
    };

    const url = generateOutlookUrl(deadline);

    expect(url).toContain('https://outlook.office.com/calendar/action/compose');
    expect(url).toContain('subject=Harvard+University+Application+Due');
    expect(url).toContain('startdt=');
    expect(url).toContain('enddt=');
  });

  it('should return empty string for null deadline', () => {
    const url = generateOutlookUrl(null);
    expect(url).toBe('');
  });

  it('should return empty string if schoolName is missing', () => {
    const deadline = {
      schoolName: '',
      deadline: '2024-02-01',
      applicationId: '456',
    };

    const url = generateOutlookUrl(deadline);
    expect(url).toBe('');
  });
});

describe('generateICalFile', () => {
  it('should generate valid iCal file content for valid deadline', () => {
    const deadline = {
      schoolName: 'Princeton University',
      deadline: '2024-03-01',
      applicationId: '789',
    };

    const icsContent = generateICalFile(deadline);

    // Check iCal RFC 5545 format
    expect(icsContent).toContain('BEGIN:VCALENDAR');
    expect(icsContent).toContain('END:VCALENDAR');
    expect(icsContent).toContain('BEGIN:VEVENT');
    expect(icsContent).toContain('END:VEVENT');
    expect(icsContent).toContain('SUMMARY:Princeton University Application Due');
    expect(icsContent).toContain('DTSTART;VALUE=DATE:');
    expect(icsContent).toContain('DTEND;VALUE=DATE:');
  });

  it('should return empty string for null deadline', () => {
    const icsContent = generateICalFile(null);
    expect(icsContent).toBe('');
  });

  it('should include proper line breaks in iCal format', () => {
    const deadline = {
      schoolName: 'Yale University',
      deadline: '2024-04-01',
      applicationId: '101',
    };

    const icsContent = generateICalFile(deadline);

    // iCal format requires \r\n line breaks
    expect(icsContent).toContain('\r\n');
  });
});
