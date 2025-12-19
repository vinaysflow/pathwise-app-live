/**
 * LEGO Brick 2: ICS Downloader
 *
 * Purpose: Trigger browser download of .ics calendar files
 *
 * Business Logic:
 * - Creates a Blob with iCal content
 * - Generates a temporary download URL using URL.createObjectURL
 * - Programmatically triggers download via <a> element click
 * - Cleans up temporary URL to prevent memory leaks
 *
 * Zero-Breakage Guarantee:
 * - Pure function: No side effects except file download
 * - Return boolean for success/failure tracking
 * - Graceful error handling for invalid inputs
 * - Cleanup resources (URL.revokeObjectURL)
 *
 * Research Basis:
 * - Uses standard Blob API (supported in all modern browsers)
 * - MIME type 'text/calendar' ensures correct file handling
 * - URL.createObjectURL is standard for client-side file downloads
 * - Download attribute triggers save dialog without navigation
 */

/**
 * Download .ics calendar file to user's device
 *
 * @param filename - Name for the downloaded file (e.g., "Stanford-Application-Due.ics")
 * @param content - iCal file content (RFC 5545 format)
 * @returns true if download was triggered successfully, false otherwise
 *
 * How It Works:
 * 1. Create Blob with iCal content and 'text/calendar' MIME type
 * 2. Generate temporary URL using URL.createObjectURL
 * 3. Create invisible <a> element with download attribute
 * 4. Programmatically click the link to trigger download
 * 5. Clean up temporary URL to prevent memory leaks
 *
 * @example
 * const icsContent = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';
 * downloadICS('my-event.ics', icsContent); // => true (triggers download)
 *
 * @example
 * downloadICS('', 'content'); // => false (empty filename)
 * downloadICS('file.ics', ''); // => false (empty content)
 */
export function downloadICS(filename: string, content: string): boolean {
  // Safety: Return false for invalid inputs
  if (!filename || typeof filename !== 'string' || filename.trim().length === 0) {
    return false;
  }

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return false;
  }

  try {
    // Step 1: Create Blob with iCal content
    const blob = new Blob([content], { type: 'text/calendar' });

    // Step 2: Generate temporary URL
    const url = URL.createObjectURL(blob);

    // Step 3: Create invisible <a> element
    const anchorElement = document.createElement('a');
    anchorElement.href = url;
    anchorElement.download = filename;
    anchorElement.style.display = 'none';

    // Step 4: Trigger download
    anchorElement.click();

    // Step 5: Cleanup (important to prevent memory leaks)
    URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    // Return false if download fails
    console.error('Failed to download ICS file:', error);
    return false;
  }
}
