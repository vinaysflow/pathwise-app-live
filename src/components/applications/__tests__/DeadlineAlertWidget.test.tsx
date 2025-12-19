/**
 * DeadlineAlertWidget Component Tests
 *
 * Comprehensive tests for deadline alert system
 * Tests all warning levels, interactions, and edge cases
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DeadlineAlertWidget } from '../DeadlineAlertWidget';
import type { DeadlineAlert } from '../DeadlineAlertWidget.types';
import { DeadlineWarningLevel } from '../../../services/applications/types';

// Sample test data
const createMockAlert = (overrides?: Partial<DeadlineAlert>): DeadlineAlert => ({
  id: 'test-app-1',
  schoolName: 'Test University',
  deadline: '2024-03-15',
  daysUntil: 5,
  warningLevel: DeadlineWarningLevel.URGENT,
  ...overrides,
});

describe('DeadlineAlertWidget', () => {
  describe('Basic Rendering', () => {
    it('renders with no alerts', () => {
      render(<DeadlineAlertWidget deadlines={[]} />);
      expect(screen.queryByTestId('deadline-alert-item')).not.toBeInTheDocument();
    });

    it('renders single alert correctly', () => {
      const alert = createMockAlert();
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByTestId('deadline-alert-item')).toBeInTheDocument();
      expect(screen.getByText('Test University')).toBeInTheDocument();
    });

    it('renders multiple alerts', () => {
      const alerts = [
        createMockAlert({ id: '1', schoolName: 'School A' }),
        createMockAlert({ id: '2', schoolName: 'School B' }),
        createMockAlert({ id: '3', schoolName: 'School C' }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} />);
      expect(screen.getAllByTestId('deadline-alert-item')).toHaveLength(3);
    });

    it('displays school names for all alerts', () => {
      const alerts = [
        createMockAlert({ id: '1', schoolName: 'Harvard University' }),
        createMockAlert({ id: '2', schoolName: 'MIT' }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} />);
      expect(screen.getByText('Harvard University')).toBeInTheDocument();
      expect(screen.getByText('MIT')).toBeInTheDocument();
    });
  });

  describe('Deadline Display', () => {
    it('shows formatted deadline date', () => {
      const alert = createMockAlert({ deadline: '2024-12-25' });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      // Check for date in any format (Month Day, Year)
      expect(screen.getByText(/december|25|2024/i)).toBeInTheDocument();
    });

    it('shows days until deadline for future dates', () => {
      const alert = createMockAlert({ daysUntil: 7 });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/7 days/i)).toBeInTheDocument();
    });

    it('shows "Today" for deadline today', () => {
      const alert = createMockAlert({
        daysUntil: 0,
        warningLevel: DeadlineWarningLevel.DUE_TODAY,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      // Look specifically for "Due today" or "Due Today" text (may appear in multiple places)
      const todayElements = screen.queryAllByText(/due today/i);
      expect(todayElements.length).toBeGreaterThan(0);
    });

    it('shows days overdue for past deadlines', () => {
      const alert = createMockAlert({
        daysUntil: -3,
        warningLevel: DeadlineWarningLevel.OVERDUE,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/3 days overdue/i)).toBeInTheDocument();
    });

    it('shows singular "day" for 1 day until', () => {
      const alert = createMockAlert({ daysUntil: 1 });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/1 day(?!s)/i)).toBeInTheDocument();
    });

    it('shows singular "day" for 1 day overdue', () => {
      const alert = createMockAlert({
        daysUntil: -1,
        warningLevel: DeadlineWarningLevel.OVERDUE,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/1 day overdue/i)).toBeInTheDocument();
    });
  });

  describe('Warning Levels', () => {
    it('renders OVERDUE alert with error styling', () => {
      const alert = createMockAlert({
        daysUntil: -5,
        warningLevel: DeadlineWarningLevel.OVERDUE,
      });
      const { container } = render(<DeadlineAlertWidget deadlines={[alert]} />);
      const alertElement = container.querySelector('[data-testid="deadline-alert-item"]');
      expect(alertElement?.className).toMatch(/(red|error)/i);
    });

    it('renders DUE_TODAY alert with urgent styling', () => {
      const alert = createMockAlert({
        daysUntil: 0,
        warningLevel: DeadlineWarningLevel.DUE_TODAY,
      });
      const { container } = render(<DeadlineAlertWidget deadlines={[alert]} />);
      const alertElement = container.querySelector('[data-testid="deadline-alert-item"]');
      expect(alertElement?.className).toMatch(/(orange|warning|due)/i);
    });

    it('renders URGENT alert with warning styling', () => {
      const alert = createMockAlert({
        daysUntil: 3,
        warningLevel: DeadlineWarningLevel.URGENT,
      });
      const { container } = render(<DeadlineAlertWidget deadlines={[alert]} />);
      const alertElement = container.querySelector('[data-testid="deadline-alert-item"]');
      expect(alertElement?.className).toMatch(/(yellow|urgent)/i);
    });

    it('applies correct icon for OVERDUE', () => {
      const alert = createMockAlert({
        warningLevel: DeadlineWarningLevel.OVERDUE,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/⚠️|🚨/)).toBeInTheDocument();
    });

    it('applies correct icon for DUE_TODAY', () => {
      const alert = createMockAlert({
        warningLevel: DeadlineWarningLevel.DUE_TODAY,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/⏰|🔔/)).toBeInTheDocument();
    });

    it('applies correct icon for URGENT', () => {
      const alert = createMockAlert({
        warningLevel: DeadlineWarningLevel.URGENT,
      });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/⚡|⏱️/)).toBeInTheDocument();
    });
  });

  describe('Sorting and Prioritization', () => {
    it('sorts alerts by urgency (most urgent first)', () => {
      const alerts = [
        createMockAlert({
          id: '1',
          schoolName: 'School A',
          daysUntil: 10,
          warningLevel: DeadlineWarningLevel.WARNING,
        }),
        createMockAlert({
          id: '2',
          schoolName: 'School B',
          daysUntil: -2,
          warningLevel: DeadlineWarningLevel.OVERDUE,
        }),
        createMockAlert({
          id: '3',
          schoolName: 'School C',
          daysUntil: 2,
          warningLevel: DeadlineWarningLevel.URGENT,
        }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} />);

      const alertItems = screen.getAllByTestId('deadline-alert-item');
      expect(alertItems[0]).toHaveTextContent('School B'); // OVERDUE first
      expect(alertItems[1]).toHaveTextContent('School C'); // URGENT second
      expect(alertItems[2]).toHaveTextContent('School A'); // WARNING third
    });

    it('sorts by days until within same warning level', () => {
      const alerts = [
        createMockAlert({ id: '1', schoolName: 'School A', daysUntil: 5 }),
        createMockAlert({ id: '2', schoolName: 'School B', daysUntil: 2 }),
        createMockAlert({ id: '3', schoolName: 'School C', daysUntil: 4 }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} />);

      const alertItems = screen.getAllByTestId('deadline-alert-item');
      expect(alertItems[0]).toHaveTextContent('School B'); // 2 days
      expect(alertItems[1]).toHaveTextContent('School C'); // 4 days
      expect(alertItems[2]).toHaveTextContent('School A'); // 5 days
    });
  });

  describe('Click Interactions', () => {
    it('calls onClick handler when alert is clicked', () => {
      const onClickMock = vi.fn();
      const alert = createMockAlert();
      render(<DeadlineAlertWidget deadlines={[alert]} onClick={onClickMock} />);

      screen.getByTestId('deadline-alert-item').click();
      expect(onClickMock).toHaveBeenCalledWith('test-app-1');
    });

    it('calls onClick with correct application ID', () => {
      const onClickMock = vi.fn();
      const alerts = [
        createMockAlert({ id: 'app-123', schoolName: 'School A' }),
        createMockAlert({ id: 'app-456', schoolName: 'School B' }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} onClick={onClickMock} />);

      screen.getAllByTestId('deadline-alert-item')[1].click();
      expect(onClickMock).toHaveBeenCalledWith('app-456');
    });

    it('does not call onClick when no handler provided', () => {
      const alert = createMockAlert();
      render(<DeadlineAlertWidget deadlines={[alert]} />);

      // Should not throw
      expect(() => screen.getByTestId('deadline-alert-item').click()).not.toThrow();
    });
  });

  describe('Empty States', () => {
    it('shows "No urgent deadlines" message when empty', () => {
      render(<DeadlineAlertWidget deadlines={[]} />);
      expect(screen.getByText(/no urgent deadlines/i)).toBeInTheDocument();
    });

    it('shows custom empty message when provided', () => {
      render(
        <DeadlineAlertWidget
          deadlines={[]}
          emptyMessage="All caught up!"
        />
      );
      expect(screen.getByText('All caught up!')).toBeInTheDocument();
    });
  });

  describe('Max Display Limit', () => {
    it('displays all alerts when under max limit', () => {
      const alerts = [
        createMockAlert({ id: '1', schoolName: 'School 1' }),
        createMockAlert({ id: '2', schoolName: 'School 2' }),
      ];
      render(<DeadlineAlertWidget deadlines={alerts} maxDisplay={5} />);
      expect(screen.getAllByTestId('deadline-alert-item')).toHaveLength(2);
    });

    it('limits displayed alerts to maxDisplay prop', () => {
      const alerts = Array.from({ length: 10 }, (_, i) =>
        createMockAlert({ id: `${i}`, schoolName: `School ${i}` })
      );
      render(<DeadlineAlertWidget deadlines={alerts} maxDisplay={3} />);
      expect(screen.getAllByTestId('deadline-alert-item')).toHaveLength(3);
    });

    it('shows "and X more" message when alerts exceed limit', () => {
      const alerts = Array.from({ length: 7 }, (_, i) =>
        createMockAlert({ id: `${i}`, schoolName: `School ${i}` })
      );
      render(<DeadlineAlertWidget deadlines={alerts} maxDisplay={3} />);
      expect(screen.getByText(/and 4 more/i)).toBeInTheDocument();
    });

    it('defaults to showing 5 alerts when maxDisplay not specified', () => {
      const alerts = Array.from({ length: 10 }, (_, i) =>
        createMockAlert({ id: `${i}`, schoolName: `School ${i}` })
      );
      render(<DeadlineAlertWidget deadlines={alerts} />);
      expect(screen.getAllByTestId('deadline-alert-item')).toHaveLength(5);
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels for alert items', () => {
      const alert = createMockAlert({ schoolName: 'Harvard' });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      const alertElement = screen.getByTestId('deadline-alert-item');
      expect(alertElement).toHaveAttribute('role', 'alert');
    });

    it('provides semantic deadline information', () => {
      const alert = createMockAlert({ daysUntil: 5 });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByTestId('deadline-alert-item')).toHaveAttribute(
        'aria-label',
        expect.stringMatching(/deadline|days|urgent/i)
      );
    });

    it('is keyboard navigable when clickable', () => {
      const onClickMock = vi.fn();
      const alert = createMockAlert();
      render(<DeadlineAlertWidget deadlines={[alert]} onClick={onClickMock} />);

      const alertElement = screen.getByTestId('deadline-alert-item');
      expect(alertElement).toHaveAttribute('tabIndex', '0');
    });
  });

  describe('Widget Container', () => {
    it('renders with widget header', () => {
      const alert = createMockAlert();
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/deadline alert/i)).toBeInTheDocument();
    });

    it('shows total count in header', () => {
      const alerts = Array.from({ length: 8 }, (_, i) =>
        createMockAlert({ id: `${i}`, schoolName: `School ${i}` })
      );
      render(<DeadlineAlertWidget deadlines={alerts} />);
      expect(screen.getByText(/8|eight/i)).toBeInTheDocument();
    });

    it('applies custom className to container', () => {
      const alert = createMockAlert();
      const { container } = render(
        <DeadlineAlertWidget deadlines={[alert]} className="custom-class" />
      );
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('Edge Cases', () => {
    it('handles missing school names gracefully', () => {
      const alert = createMockAlert({ schoolName: '' });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/unnamed school|unknown/i)).toBeInTheDocument();
    });

    it('handles invalid deadline dates', () => {
      const alert = createMockAlert({ deadline: 'invalid-date' });
      expect(() => render(<DeadlineAlertWidget deadlines={[alert]} />)).not.toThrow();
    });

    it('handles very large daysUntil values', () => {
      const alert = createMockAlert({ daysUntil: 999 });
      expect(() => render(<DeadlineAlertWidget deadlines={[alert]} />)).not.toThrow();
    });

    it('handles very negative daysUntil values', () => {
      const alert = createMockAlert({ daysUntil: -365 });
      render(<DeadlineAlertWidget deadlines={[alert]} />);
      expect(screen.getByText(/365 days overdue/i)).toBeInTheDocument();
    });
  });
});
