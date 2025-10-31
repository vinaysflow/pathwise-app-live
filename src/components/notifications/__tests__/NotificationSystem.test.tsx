/**
 * Notification System Tests
 *
 * Tests for NotificationProvider, useNotifications hook, and Toast component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NotificationProvider, useNotifications } from '../NotificationProvider';
import { NOTIFICATION_COLORS } from '../types/Notification.types';

// Test component that uses the hook
const TestNotificationConsumer = () => {
  const notifications = useNotifications();

  return (
    <div>
      <button onClick={() => notifications.success('Success message')}>
        Show Success
      </button>
      <button onClick={() => notifications.error('Error message')}>
        Show Error
      </button>
      <button onClick={() => notifications.info('Info message')}>
        Show Info
      </button>
      <button onClick={() => notifications.warning('Warning message')}>
        Show Warning
      </button>
      <button onClick={() => notifications.clearNotifications()}>
        Clear All
      </button>
      <div data-testid="notification-count">{notifications.notifications.length}</div>
    </div>
  );
};

describe('NotificationSystem', () => {
  describe('NotificationProvider', () => {
    it('renders children correctly', () => {
      render(
        <NotificationProvider>
          <div>Test Content</div>
        </NotificationProvider>
      );

      expect(screen.getByText('Test Content')).toBeInTheDocument();
    });

    it('provides notification context to children', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      expect(screen.getByText('Show Success')).toBeInTheDocument();
    });

    it('throws error when useNotifications is used outside provider', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        render(<TestNotificationConsumer />);
      }).toThrow('useNotifications must be used within a NotificationProvider');

      consoleSpy.mockRestore();
    });
  });

  describe('useNotifications hook - Basic Functionality', () => {
    it('shows success notification', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Success'));
      expect(screen.getByText('Success message')).toBeInTheDocument();
    });

    it('shows error notification', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Error'));
      expect(screen.getByText('Error message')).toBeInTheDocument();
    });

    it('shows info notification', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Info'));
      expect(screen.getByText('Info message')).toBeInTheDocument();
    });

    it('shows warning notification', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Warning'));
      expect(screen.getByText('Warning message')).toBeInTheDocument();
    });

    it('tracks notification count correctly', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      const countElement = screen.getByTestId('notification-count');
      expect(countElement).toHaveTextContent('0');

      fireEvent.click(screen.getByText('Show Success'));
      expect(countElement).toHaveTextContent('1');

      fireEvent.click(screen.getByText('Show Error'));
      expect(countElement).toHaveTextContent('2');
    });

    it('clears all notifications', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Success'));
      fireEvent.click(screen.getByText('Show Error'));

      const countElement = screen.getByTestId('notification-count');
      expect(countElement).toHaveTextContent('2');

      fireEvent.click(screen.getByText('Clear All'));
      expect(countElement).toHaveTextContent('0');
    });

    it('respects maxNotifications limit', () => {
      render(
        <NotificationProvider maxNotifications={3}>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      // Add 5 notifications
      fireEvent.click(screen.getByText('Show Success'));
      fireEvent.click(screen.getByText('Show Error'));
      fireEvent.click(screen.getByText('Show Info'));
      fireEvent.click(screen.getByText('Show Warning'));
      fireEvent.click(screen.getByText('Show Success'));

      const countElement = screen.getByTestId('notification-count');
      expect(countElement).toHaveTextContent('3');
    });
  });

  describe('Notification Display', () => {
    it('displays success notification with correct styling', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Success'));

      const icon = screen.getByText('✓');
      expect(icon).toBeInTheDocument();
    });

    it('displays error notification with correct icon', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Error'));

      const icon = screen.getByText('✕');
      expect(icon).toBeInTheDocument();
    });

    it('displays info notification with correct icon', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Info'));

      const icon = screen.getByText('ℹ');
      expect(icon).toBeInTheDocument();
    });

    it('displays warning notification with correct icon', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Warning'));

      const icon = screen.getByText('⚠');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Configuration', () => {
    it('uses default position when not specified', () => {
      render(
        <NotificationProvider>
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Success'));

      // Notification container should use bottom-right position class
      const container = document.querySelector('.bottom-4.right-4');
      expect(container).toBeInTheDocument();
    });

    it('applies custom default position', () => {
      render(
        <NotificationProvider defaultPosition="top-right">
          <TestNotificationConsumer />
        </NotificationProvider>
      );

      fireEvent.click(screen.getByText('Show Success'));

      // Notification container should use top-right position class
      const container = document.querySelector('.top-4.right-4');
      expect(container).toBeInTheDocument();
    });
  });

  describe('Type Constants', () => {
    it('has correct color definitions for all types', () => {
      expect(NOTIFICATION_COLORS.success.icon).toBe('✓');
      expect(NOTIFICATION_COLORS.error.icon).toBe('✕');
      expect(NOTIFICATION_COLORS.info.icon).toBe('ℹ');
      expect(NOTIFICATION_COLORS.warning.icon).toBe('⚠');
    });

    it('has background colors for all types', () => {
      expect(NOTIFICATION_COLORS.success.background).toContain('green');
      expect(NOTIFICATION_COLORS.error.background).toContain('red');
      expect(NOTIFICATION_COLORS.info.background).toContain('blue');
      expect(NOTIFICATION_COLORS.warning.background).toContain('orange');
    });
  });
});
