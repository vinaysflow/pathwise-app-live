import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadICS } from '../icsDownloader';

/**
 * LEGO Brick 2: ICS Downloader - Test Suite
 *
 * Testing Strategy:
 * - Test file download trigger (Blob API)
 * - Test filename generation
 * - Test error handling for invalid inputs
 * - Test cleanup (URL.revokeObjectURL)
 *
 * TDD Approach: Write tests FIRST, then implement minimal code to pass
 */

// Mock browser APIs globally before tests run
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('downloadICS', () => {
  // Mock DOM APIs
  let createElementSpy: any;
  let createObjectURLSpy: any;
  let revokeObjectURLSpy: any;
  let mockAnchorElement: any;

  beforeEach(() => {
    // Create mock anchor element
    mockAnchorElement = {
      href: '',
      download: '',
      click: vi.fn(),
      remove: vi.fn(),
      style: {},
    };

    // Mock document.createElement
    createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(mockAnchorElement);

    // Mock URL.createObjectURL and URL.revokeObjectURL
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should trigger file download with correct filename and content', () => {
    const filename = 'Stanford-Application-Due.ics';
    const content = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';

    downloadICS(filename, content);

    // Verify Blob was created with correct content and MIME type
    expect(createObjectURLSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'text/calendar',
      })
    );

    // Verify anchor element was configured correctly
    expect(mockAnchorElement.href).toBe('blob:mock-url');
    expect(mockAnchorElement.download).toBe(filename);

    // Verify click was triggered
    expect(mockAnchorElement.click).toHaveBeenCalledTimes(1);

    // Verify cleanup happened
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
  });

  it('should return false for empty content', () => {
    const result = downloadICS('test.ics', '');

    expect(result).toBe(false);
    expect(createObjectURLSpy).not.toHaveBeenCalled();
    expect(mockAnchorElement.click).not.toHaveBeenCalled();
  });

  it('should return false for null content', () => {
    const result = downloadICS('test.ics', null as any);

    expect(result).toBe(false);
    expect(createObjectURLSpy).not.toHaveBeenCalled();
    expect(mockAnchorElement.click).not.toHaveBeenCalled();
  });

  it('should return false for empty filename', () => {
    const result = downloadICS('', 'BEGIN:VCALENDAR');

    expect(result).toBe(false);
    expect(createObjectURLSpy).not.toHaveBeenCalled();
    expect(mockAnchorElement.click).not.toHaveBeenCalled();
  });

  it('should return true on successful download', () => {
    const result = downloadICS('event.ics', 'BEGIN:VCALENDAR\r\nEND:VCALENDAR');

    expect(result).toBe(true);
  });
});
