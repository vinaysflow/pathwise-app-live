/**
 * CalendarIntegration Component Tests
 *
 * Tests for the CalendarIntegration React component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CalendarIntegration } from '../CalendarIntegration';
import type { School } from '../CalendarIntegration.types';

// Mock the utility functions
vi.mock('../generateCollegeDeadlines', () => ({
  generateCollegeDeadlines: vi.fn((schools) => {
    if (schools.length === 0) return [];
    return [
      {
        school: schools[0].name,
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Early Decision deadline',
        priority: 'high'
      },
      {
        school: schools[0].name,
        type: 'Regular Decision',
        date: '2026-01-01',
        description: 'Regular Decision deadline',
        priority: 'medium'
      }
    ];
  })
}));

vi.mock('../exportDeadlinesToCalendar', () => ({
  exportDeadlinesToCalendar: vi.fn(async () => true)
}));

describe('CalendarIntegration', () => {
  const mockSchools: School[] = [
    { name: 'Harvard University' },
    { name: 'MIT' }
  ];

  beforeEach(async () => {
    vi.clearAllMocks();

    // Reset mock implementation to default behavior
    const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
    (generateCollegeDeadlines as any).mockImplementation((schools: School[]) => {
      if (schools.length === 0) return [];
      return [
        {
          school: schools[0].name,
          type: 'Early Decision',
          date: '2025-11-01',
          description: 'Early Decision deadline',
          priority: 'high'
        },
        {
          school: schools[0].name,
          type: 'Regular Decision',
          date: '2026-01-01',
          description: 'Regular Decision deadline',
          priority: 'medium'
        }
      ];
    });
  });

  describe('Rendering', () => {
    it('renders without crashing', () => {
      render(<CalendarIntegration matchedSchools={[]} />);
      expect(screen.getByText(/College Deadlines/i)).toBeInTheDocument();
    });

    it('renders title with calendar emoji', () => {
      render(<CalendarIntegration matchedSchools={[]} />);
      expect(screen.getByText(/📅 College Deadlines/i)).toBeInTheDocument();
    });

    it('has proper container styling', () => {
      const { container } = render(<CalendarIntegration matchedSchools={[]} />);
      const mainDiv = container.firstChild;
      expect(mainDiv).toHaveClass('bg-white/5', 'rounded-lg', 'p-4');
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no schools provided', () => {
      render(<CalendarIntegration matchedSchools={[]} />);
      expect(screen.getByText(/Complete your college matching to see deadlines/i)).toBeInTheDocument();
    });

    it('does not show export button in empty state', () => {
      render(<CalendarIntegration matchedSchools={[]} />);
      expect(screen.queryByText(/Export to Calendar/i)).not.toBeInTheDocument();
    });

    it('does not show deadline count in empty state', () => {
      render(<CalendarIntegration matchedSchools={[]} />);
      expect(screen.queryByText(/deadlines found/i)).not.toBeInTheDocument();
    });
  });

  describe('Deadline Display', () => {
    it('displays deadlines when schools are provided', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        const harvardElements = screen.getAllByText(/Harvard University/i);
        expect(harvardElements.length).toBeGreaterThan(0);
      });
    });

    it('shows deadline count', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/2 deadlines found/i)).toBeInTheDocument();
      });
    });

    it('displays school name for each deadline', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        // School name now appears in heading with emoji
        const schoolHeading = screen.getByRole('heading', { name: /📚 Harvard University/i });
        expect(schoolHeading).toBeInTheDocument();
      });
    });

    it('displays deadline type', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText('Early Decision')).toBeInTheDocument();
        expect(screen.getByText('Regular Decision')).toBeInTheDocument();
      });
    });

    it('displays formatted date', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        // Check for any date format (locale-dependent)
        const dates = screen.queryAllByText(/\/|-|\d{1,2}/);
        expect(dates.length).toBeGreaterThan(0);
      });
    });

    it('displays priority badges', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText('high')).toBeInTheDocument();
        expect(screen.getByText('medium')).toBeInTheDocument();
      });
    });
  });

  describe('Priority Color Coding', () => {
    it('applies red styling to high priority deadlines', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        const highPriorityBadge = screen.getByText('high');
        expect(highPriorityBadge).toHaveClass('bg-red-500/20', 'text-red-400');
      });
    });

    it('applies yellow styling to medium priority deadlines', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        const mediumPriorityBadge = screen.getByText('medium');
        expect(mediumPriorityBadge).toHaveClass('bg-yellow-500/20', 'text-yellow-400');
      });
    });
  });

  describe('Export Functionality', () => {
    it('shows export button when deadlines exist', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });
    });

    it('export button is clickable', async () => {
      const user = userEvent.setup();
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        const exportButton = screen.getByText(/Export to Calendar/i);
        expect(exportButton).toBeEnabled();
      });
    });

    it('calls export function when button clicked', async () => {
      const user = userEvent.setup();
      const { exportDeadlinesToCalendar } = await import('../exportDeadlinesToCalendar');

      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /Export to Calendar/i });
      await user.click(exportButton);

      await waitFor(() => {
        expect(exportDeadlinesToCalendar).toHaveBeenCalled();
      });
    });

    it('shows loading state during export', async () => {
      const user = userEvent.setup();
      const { exportDeadlinesToCalendar } = await import('../exportDeadlinesToCalendar');

      // Make export take time
      (exportDeadlinesToCalendar as any).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /Export to Calendar/i });
      await user.click(exportButton);

      // Should show loading state
      expect(await screen.findByText(/Exporting\.\.\./i)).toBeInTheDocument();
    });

    it('disables button during export', async () => {
      const user = userEvent.setup();
      const { exportDeadlinesToCalendar } = await import('../exportDeadlinesToCalendar');

      (exportDeadlinesToCalendar as any).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /Export to Calendar/i });
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText(/Exporting\.\.\./i)).toBeInTheDocument();
      });

      const disabledButton = screen.getByRole('button', { name: /Exporting\.\.\./i });
      expect(disabledButton).toBeDisabled();
    });

    it('shows spinner during export', async () => {
      const user = userEvent.setup();
      const { exportDeadlinesToCalendar } = await import('../exportDeadlinesToCalendar');

      (exportDeadlinesToCalendar as any).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /Export to Calendar/i });
      await user.click(exportButton);

      await waitFor(() => {
        const spinner = document.querySelector('.animate-spin');
        expect(spinner).toBeInTheDocument();
      });
    });
  });

  describe('Deadline Limiting', () => {
    it('displays maximum of 8 deadlines by default', async () => {
      const manySchools: School[] = Array.from({ length: 5 }, (_, i) => ({
        name: `School ${i + 1}`
      }));

      const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
      (generateCollegeDeadlines as any).mockReturnValue(
        Array.from({ length: 20 }, (_, i) => ({
          school: `School ${i + 1}`,
          type: 'Early Decision',
          date: '2025-11-01',
          description: 'Test',
          priority: 'high'
        }))
      );

      render(<CalendarIntegration matchedSchools={manySchools} />);

      await waitFor(() => {
        const deadlineCards = document.querySelectorAll('.bg-white\\/5.rounded-lg.p-3');
        expect(deadlineCards.length).toBeLessThanOrEqual(8);
      });
    });

    it('shows count of remaining deadlines when more than max', async () => {
      const manySchools: School[] = Array.from({ length: 5 }, (_, i) => ({
        name: `School ${i + 1}`
      }));

      const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
      (generateCollegeDeadlines as any).mockReturnValue(
        Array.from({ length: 15 }, (_, i) => ({
          school: `School ${i + 1}`,
          type: 'Early Decision',
          date: '2025-11-01',
          description: 'Test',
          priority: 'high'
        }))
      );

      render(<CalendarIntegration matchedSchools={manySchools} />);

      await waitFor(() => {
        expect(screen.getByText(/\+7 more deadlines/i)).toBeInTheDocument();
      });
    });

    it('respects custom maxDisplayedDeadlines prop', async () => {
      const manySchools: School[] = Array.from({ length: 5 }, (_, i) => ({
        name: `School ${i + 1}`
      }));

      const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
      (generateCollegeDeadlines as any).mockReturnValue(
        Array.from({ length: 10 }, (_, i) => ({
          school: `School ${i + 1}`,
          type: 'Early Decision',
          date: '2025-11-01',
          description: 'Test',
          priority: 'high'
        }))
      );

      render(<CalendarIntegration matchedSchools={manySchools} maxDisplayedDeadlines={5} />);

      await waitFor(() => {
        const deadlineCards = document.querySelectorAll('.bg-white\\/5.rounded-lg.p-3.border');
        expect(deadlineCards.length).toBeLessThanOrEqual(5);
      });
    });
  });

  describe('Help Text', () => {
    it('displays help text about calendar compatibility', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Import these deadlines into Google Calendar, Outlook, or Apple Calendar/i))
          .toBeInTheDocument();
      });
    });
  });

  describe('Scrolling', () => {
    it('applies scrollable styling to deadline list', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        // Updated to max-h-96 for grouped display
        const scrollContainer = document.querySelector('.max-h-96.overflow-y-auto');
        expect(scrollContainer).toBeInTheDocument();
      });
    });
  });

  describe('Updates', () => {
    it('regenerates deadlines when schools change', async () => {
      const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
      const { rerender } = render(<CalendarIntegration matchedSchools={[{ name: 'First School' }]} />);

      await waitFor(() => {
        expect(generateCollegeDeadlines).toHaveBeenCalledWith([{ name: 'First School' }]);
      });

      rerender(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(generateCollegeDeadlines).toHaveBeenCalledWith(mockSchools);
      });
    });

    it('clears deadlines when schools removed', async () => {
      const { generateCollegeDeadlines } = await import('../generateCollegeDeadlines');
      const { rerender } = render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        // School name now in heading with emoji
        const schoolHeading = screen.getByRole('heading', { name: /📚 Harvard University/i });
        expect(schoolHeading).toBeInTheDocument();
      });

      // Update mock to return empty array for next render
      (generateCollegeDeadlines as any).mockReturnValue([]);

      rerender(<CalendarIntegration matchedSchools={[]} />);

      await waitFor(() => {
        expect(screen.queryByText('Harvard University')).not.toBeInTheDocument();
        expect(screen.getByText(/Complete your college matching/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('export button has proper role', async () => {
      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        const button = screen.getByRole('button', { name: /Export to Calendar/i });
        expect(button).toBeInTheDocument();
      });
    });

    it('disabled button is properly marked', async () => {
      const user = userEvent.setup();
      const { exportDeadlinesToCalendar } = await import('../exportDeadlinesToCalendar');

      (exportDeadlinesToCalendar as any).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<CalendarIntegration matchedSchools={mockSchools} />);

      await waitFor(() => {
        expect(screen.getByText(/Export to Calendar/i)).toBeInTheDocument();
      });

      const exportButton = screen.getByRole('button', { name: /Export to Calendar/i });
      await user.click(exportButton);

      await waitFor(() => {
        const disabledButton = screen.getByRole('button', { name: /Exporting\.\.\./i });
        expect(disabledButton).toHaveAttribute('disabled');
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles undefined matchedSchools', () => {
      render(<CalendarIntegration matchedSchools={undefined as any} />);
      expect(screen.getByText(/Complete your college matching/i)).toBeInTheDocument();
    });

    it('handles null matchedSchools', () => {
      render(<CalendarIntegration matchedSchools={null as any} />);
      expect(screen.getByText(/Complete your college matching/i)).toBeInTheDocument();
    });

    it('handles schools with missing name property', async () => {
      const invalidSchools: School[] = [{ name: '' }];
      render(<CalendarIntegration matchedSchools={invalidSchools} />);

      // Should not crash
      await waitFor(() => {
        expect(screen.getByText(/College Deadlines/i)).toBeInTheDocument();
      });
    });
  });
});
