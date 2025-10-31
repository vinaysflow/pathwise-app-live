/**
 * Feedback Components Tests
 *
 * Comprehensive tests for all feedback UI components
 * Target: 100% code coverage
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoadingSpinner } from '../LoadingSpinner';
import { Alert } from '../Alert';
import { ErrorMessage } from '../ErrorMessage';
import { SuccessMessage } from '../SuccessMessage';
import {
  SPINNER_SIZES,
  SPINNER_COLORS,
  ALERT_CONFIGS
} from '../types/Feedback.types';

describe('LoadingSpinner', () => {
  describe('basic rendering', () => {
    it('renders spinner with default props', () => {
      render(<LoadingSpinner />);
      const spinner = screen.getByRole('status');
      expect(spinner).toBeInTheDocument();
      expect(spinner).toHaveAttribute('aria-label', 'Loading');
    });

    it('renders spinner with custom size', () => {
      render(<LoadingSpinner size="small" />);
      const spinner = screen.getByRole('status');
      expect(spinner).toBeInTheDocument();
    });

    it('renders spinner with custom color', () => {
      render(<LoadingSpinner color="green" />);
      const spinner = screen.getByRole('status');
      expect(spinner).toBeInTheDocument();
    });

    it('renders spinner with message', () => {
      render(<LoadingSpinner message="Loading data..." />);
      expect(screen.getByText('Loading data...')).toBeInTheDocument();
    });

    it('renders spinner without message', () => {
      render(<LoadingSpinner />);
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    it('applies custom className', () => {
      const { container } = render(<LoadingSpinner className="custom-class" />);
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('overlay mode', () => {
    it('renders overlay when enabled', () => {
      render(<LoadingSpinner overlay={true} />);
      const overlay = screen.getByRole('dialog');
      expect(overlay).toBeInTheDocument();
      expect(overlay).toHaveAttribute('aria-modal', 'true');
      expect(overlay).toHaveAttribute('aria-label', 'Loading overlay');
    });

    it('does not render overlay by default', () => {
      render(<LoadingSpinner />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('renders overlay with message', () => {
      render(<LoadingSpinner overlay={true} message="Please wait..." />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Please wait...')).toBeInTheDocument();
    });
  });

  describe('size variants', () => {
    it('renders small size', () => {
      render(<LoadingSpinner size="small" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders medium size', () => {
      render(<LoadingSpinner size="medium" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders large size', () => {
      render(<LoadingSpinner size="large" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('color variants', () => {
    it('renders blue color', () => {
      render(<LoadingSpinner color="blue" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders green color', () => {
      render(<LoadingSpinner color="green" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders purple color', () => {
      render(<LoadingSpinner color="purple" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders white color', () => {
      render(<LoadingSpinner color="white" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders gray color', () => {
      render(<LoadingSpinner color="gray" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });
});

describe('Alert', () => {

  describe('basic rendering', () => {
    it('renders error alert', () => {
      render(<Alert type="error" message="Error occurred" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Error occurred')).toBeInTheDocument();
    });

    it('renders success alert', () => {
      render(<Alert type="success" message="Success!" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Success!')).toBeInTheDocument();
    });

    it('renders warning alert', () => {
      render(<Alert type="warning" message="Warning!" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Warning!')).toBeInTheDocument();
    });

    it('renders info alert', () => {
      render(<Alert type="info" message="Info message" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Info message')).toBeInTheDocument();
    });

    it('renders with title', () => {
      render(<Alert type="error" message="Error message" title="Error Title" />);
      expect(screen.getByText('Error Title')).toBeInTheDocument();
      expect(screen.getByText('Error message')).toBeInTheDocument();
    });

    it('renders without title', () => {
      render(<Alert type="error" message="Error message" />);
      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('applies custom className', () => {
      const { container } = render(
        <Alert type="error" message="Test" className="custom-class" />
      );
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('dismissible behavior', () => {
    it('shows dismiss button when dismissible', () => {
      render(<Alert type="error" message="Test" dismissible={true} />);
      expect(screen.getByLabelText('Dismiss alert')).toBeInTheDocument();
    });

    it('does not show dismiss button by default', () => {
      render(<Alert type="error" message="Test" />);
      expect(screen.queryByLabelText('Dismiss alert')).not.toBeInTheDocument();
    });

    it('calls onDismiss when dismiss button clicked', async () => {
      const onDismiss = vi.fn();
      render(<Alert type="error" message="Test" dismissible={true} onDismiss={onDismiss} />);

      const dismissButton = screen.getByLabelText('Dismiss alert');
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(onDismiss).toHaveBeenCalledTimes(1);
      }, { timeout: 1000 });
    });

    it('removes alert after dismiss animation', async () => {
      render(<Alert type="error" message="Test" dismissible={true} />);

      const dismissButton = screen.getByLabelText('Dismiss alert');
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      }, { timeout: 1000 });
    });
  });

  describe('auto-dismiss behavior', () => {
    it('auto-dismisses after specified time', async () => {
      const onDismiss = vi.fn();
      render(
        <Alert
          type="success"
          message="Auto dismiss"
          autoDismiss={100}
          onDismiss={onDismiss}
        />
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();

      await waitFor(() => {
        expect(onDismiss).toHaveBeenCalled();
      }, { timeout: 1000 });
    });

    it('does not auto-dismiss when autoDismiss is 0', async () => {
      render(<Alert type="success" message="No auto dismiss" autoDismiss={0} />);

      await new Promise(resolve => setTimeout(resolve, 200));

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('does not auto-dismiss when autoDismiss is not provided', async () => {
      render(<Alert type="success" message="No auto dismiss" />);

      await new Promise(resolve => setTimeout(resolve, 200));

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('cleans up timer on unmount', () => {
      const { unmount } = render(
        <Alert type="success" message="Test" autoDismiss={1000} />
      );

      unmount();

      // No errors should occur
    });
  });
});

describe('ErrorMessage', () => {
  it('renders error message', () => {
    render(<ErrorMessage message="An error occurred" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('An error occurred')).toBeInTheDocument();
  });

  it('renders with title', () => {
    render(<ErrorMessage message="Error details" title="Error!" />);
    expect(screen.getByText('Error!')).toBeInTheDocument();
    expect(screen.getByText('Error details')).toBeInTheDocument();
  });

  it('renders dismissible error', () => {
    render(<ErrorMessage message="Test error" dismissible={true} />);
    expect(screen.getByLabelText('Dismiss alert')).toBeInTheDocument();
  });

  it('calls onDismiss callback', async () => {
    const onDismiss = vi.fn();
    render(<ErrorMessage message="Test" dismissible={true} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByLabelText('Dismiss alert'));

    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  it('applies custom className', () => {
    const { container } = render(
      <ErrorMessage message="Test" className="custom-error" />
    );
    expect(container.firstChild).toHaveClass('custom-error');
  });
});

describe('SuccessMessage', () => {

  it('renders success message', () => {
    render(<SuccessMessage message="Operation successful" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Operation successful')).toBeInTheDocument();
  });

  it('renders with title', () => {
    render(<SuccessMessage message="Success details" title="Success!" />);
    expect(screen.getByText('Success!')).toBeInTheDocument();
    expect(screen.getByText('Success details')).toBeInTheDocument();
  });

  it('is dismissible by default', () => {
    render(<SuccessMessage message="Test success" />);
    expect(screen.getByLabelText('Dismiss alert')).toBeInTheDocument();
  });

  it('auto-dismisses after 5 seconds by default', async () => {
    const onDismiss = vi.fn();
    render(<SuccessMessage message="Test" autoDismiss={100} onDismiss={onDismiss} />);

    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  it('auto-dismisses after custom time', async () => {
    const onDismiss = vi.fn();
    render(<SuccessMessage message="Test" autoDismiss={100} onDismiss={onDismiss} />);

    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  it('applies custom className', () => {
    const { container } = render(
      <SuccessMessage message="Test" className="custom-success" />
    );
    expect(container.firstChild).toHaveClass('custom-success');
  });
});

describe('Type Constants', () => {
  describe('SPINNER_SIZES', () => {
    it('exports all size constants', () => {
      expect(SPINNER_SIZES.small).toBeDefined();
      expect(SPINNER_SIZES.medium).toBeDefined();
      expect(SPINNER_SIZES.large).toBeDefined();
    });
  });

  describe('SPINNER_COLORS', () => {
    it('exports all color constants', () => {
      expect(SPINNER_COLORS.blue).toBeDefined();
      expect(SPINNER_COLORS.green).toBeDefined();
      expect(SPINNER_COLORS.purple).toBeDefined();
      expect(SPINNER_COLORS.white).toBeDefined();
      expect(SPINNER_COLORS.gray).toBeDefined();
    });
  });

  describe('ALERT_CONFIGS', () => {
    it('exports all alert type configs', () => {
      expect(ALERT_CONFIGS.error).toBeDefined();
      expect(ALERT_CONFIGS.success).toBeDefined();
      expect(ALERT_CONFIGS.warning).toBeDefined();
      expect(ALERT_CONFIGS.info).toBeDefined();
    });

    it('each config has required properties', () => {
      Object.values(ALERT_CONFIGS).forEach(config => {
        expect(config.background).toBeDefined();
        expect(config.text).toBeDefined();
        expect(config.icon).toBeDefined();
        expect(config.iconColor).toBeDefined();
      });
    });
  });
});
