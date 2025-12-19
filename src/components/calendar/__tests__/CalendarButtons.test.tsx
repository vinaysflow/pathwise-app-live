import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CalendarButtons } from '../CalendarButtons';

/**
 * LEGO Brick 3: CalendarButtons Component - Test Suite
 *
 * Testing Strategy:
 * - Test component renders with 3 buttons
 * - Test button click handlers (Google, Outlook, iCal)
 * - Test window.open is called with correct URLs
 * - Test component hides when no deadline provided
 * - Test accessibility (button labels)
 *
 * TDD Approach: Write tests FIRST, then implement component
 */

describe('CalendarButtons', () => {
  const mockDeadline = {
    schoolName: 'Stanford University',
    deadline: '2024-01-15',
    applicationId: '123',
  };

  beforeEach(() => {
    // Mock window.open
    global.window.open = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render 3 calendar buttons', () => {
    render(<CalendarButtons deadline={mockDeadline} />);

    expect(screen.getByText(/Google Calendar/i)).toBeInTheDocument();
    expect(screen.getByText(/Outlook/i)).toBeInTheDocument();
    expect(screen.getByText(/Download iCal/i)).toBeInTheDocument();
  });

  it('should open Google Calendar URL when Google button clicked', () => {
    render(<CalendarButtons deadline={mockDeadline} />);

    const googleButton = screen.getByText(/Google Calendar/i);
    fireEvent.click(googleButton);

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('calendar.google.com'),
      '_blank'
    );
  });

  it('should open Outlook URL when Outlook button clicked', () => {
    render(<CalendarButtons deadline={mockDeadline} />);

    const outlookButton = screen.getByText(/Outlook/i);
    fireEvent.click(outlookButton);

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('outlook.office.com'),
      '_blank'
    );
  });

  it('should trigger download when iCal button clicked', () => {
    render(<CalendarButtons deadline={mockDeadline} />);

    const icalButton = screen.getByText(/Download iCal/i);

    // iCal download doesn't use window.open, it uses Blob API
    // Just verify button is clickable without errors
    expect(() => fireEvent.click(icalButton)).not.toThrow();
  });

  it('should not render when deadline is null', () => {
    const { container } = render(<CalendarButtons deadline={null} />);

    expect(container.firstChild).toBeNull();
  });

  it('should not render when deadline is undefined', () => {
    const { container } = render(<CalendarButtons deadline={undefined} />);

    expect(container.firstChild).toBeNull();
  });
});
