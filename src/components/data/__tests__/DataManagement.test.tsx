/**
 * DataManagement Component Tests
 *
 * Tests for the DataManagement React component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock the utility functions BEFORE importing the component
vi.mock('../exportUserData', () => ({
  exportUserData: vi.fn()
}));

vi.mock('../importUserData', () => ({
  importUserData: vi.fn()
}));

import { DataManagement } from '../DataManagement';
import { exportUserData } from '../exportUserData';
import { importUserData } from '../importUserData';

// Mock localStorage
const localStorageMock: Record<string, string> = {};
global.localStorage = {
  getItem: vi.fn((key: string) => localStorageMock[key] || null),
  setItem: vi.fn((key: string, value: string) => {
    localStorageMock[key] = value;
  }),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn()
} as any;

describe('DataManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);

    // Set default mock implementations
    vi.mocked(exportUserData).mockReturnValue(true);
    vi.mocked(importUserData).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('renders without crashing', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Data Management/i)).toBeInTheDocument();
    });

    it('renders export section', () => {
      render(<DataManagement />);
      expect(screen.getByRole('heading', { name: /Export Your Data/i })).toBeInTheDocument();
    });

    it('renders import section', () => {
      render(<DataManagement />);
      expect(screen.getByRole('heading', { name: /Import Your Data/i })).toBeInTheDocument();
    });

    it('renders data summary section', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Your Data Summary/i)).toBeInTheDocument();
    });

    it('has proper container styling', () => {
      const { container } = render(<DataManagement />);
      const mainDiv = container.firstChild;
      expect(mainDiv).toHaveClass('bg-white/5', 'rounded-lg', 'p-4');
    });
  });

  describe('Export Button', () => {
    it('renders export button', () => {
      render(<DataManagement />);
      expect(screen.getByRole('button', { name: /Export Data/i })).toBeInTheDocument();
    });

    it('export button is clickable', () => {
      render(<DataManagement />);
      const button = screen.getByRole('button', { name: /Export Data/i });
      expect(button).toBeEnabled();
    });

    it('calls exportUserData when clicked', async () => {
      const user = userEvent.setup({ delay: null });

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      expect(exportUserData).toHaveBeenCalled();
    });

    it('shows loading state during export', async () => {
      const user = userEvent.setup({ delay: null });

      vi.mocked(exportUserData).mockImplementation(
        () => {
          return new Promise(resolve => setTimeout(() => resolve(true), 100)) as any;
        }
      );

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      expect(await screen.findByText(/Exporting\.\.\./i)).toBeInTheDocument();
    });

    it('disables button during export', async () => {
      const user = userEvent.setup({ delay: null });

      vi.mocked(exportUserData).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        const loadingButton = screen.getByRole('button', { name: /Exporting/i });
        expect(loadingButton).toBeDisabled();
      });
    });

    it('shows spinner during export', async () => {
      const user = userEvent.setup({ delay: null });

      vi.mocked(exportUserData).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        const spinner = document.querySelector('.animate-spin');
        expect(spinner).toBeInTheDocument();
      });
    });

    it('shows success message after export', async () => {
      const user = userEvent.setup({ delay: null });

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText(/Data exported successfully/i)).toBeInTheDocument();
      });
    });

    it('hides success message after 3 seconds', async () => {
      const user = userEvent.setup({ delay: null });

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText(/Data exported successfully/i)).toBeInTheDocument();
      });

      vi.advanceTimersByTime(3000);

      await waitFor(() => {
        expect(screen.queryByText(/Data exported successfully/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Import Button', () => {
    it('renders file input', () => {
      const { container } = render(<DataManagement />);
      const fileInput = container.querySelector('input[type="file"]');
      expect(fileInput).toBeInTheDocument();
    });

    it('accepts only JSON files', () => {
      const { container } = render(<DataManagement />);
      const fileInput = container.querySelector('input[type="file"]');
      expect(fileInput).toHaveAttribute('accept', '.json');
    });

    it('renders choose file label', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Choose File/i)).toBeInTheDocument();
    });

    it('calls importUserData when file is selected', async () => {
      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['{}'], 'test.json', { type: 'application/json' });

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(importUserData).toHaveBeenCalledWith(mockFile);
      });
    });

    it('shows loading state during import', async () => {
      vi.mocked(importUserData).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['{}'], 'test.json', { type: 'application/json' });

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText(/Importing\.\.\./i)).toBeInTheDocument();
      });
    });

    it('disables input during import', async () => {
      vi.mocked(importUserData).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['{}'], 'test.json', { type: 'application/json' });

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(fileInput).toBeDisabled();
      });
    });

    it('shows success message after import', async () => {
      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['{}'], 'test.json');

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText(/Data imported successfully/i)).toBeInTheDocument();
      });
    });

    it('shows error message on import failure', async () => {
      vi.mocked(importUserData).mockRejectedValue(new Error('Invalid format'));

      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['invalid'], 'test.json');

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText(/Import failed: Invalid format/i)).toBeInTheDocument();
      });
    });

    it('hides error message after 5 seconds', async () => {
      vi.mocked(importUserData).mockRejectedValue(new Error('Invalid format'));

      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['invalid'], 'test.json');

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText(/Import failed/i)).toBeInTheDocument();
      });

      vi.advanceTimersByTime(5000);

      await waitFor(() => {
        expect(screen.queryByText(/Import failed/i)).not.toBeInTheDocument();
      });
    });

    it('does nothing when no file is selected', async () => {
      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [] } });

      await waitFor(() => {
        expect(importUserData).not.toHaveBeenCalled();
      });
    });
  });

  describe('Data Summary', () => {
    it('shows profile data status when present', () => {
      localStorageMock['pathwise_formData'] = JSON.stringify({ name: 'Test' });

      render(<DataManagement />);

      expect(screen.getByText(/✓ Complete/i)).toBeInTheDocument();
    });

    it('shows empty status when profile data missing', () => {
      render(<DataManagement />);

      expect(screen.getByText(/✗ Empty/i)).toBeInTheDocument();
    });

    it('shows outcomes count', () => {
      localStorageMock['pathwise_outcomes'] = JSON.stringify([{ gpa: 4.0 }, { gpa: 3.9 }]);

      render(<DataManagement />);

      expect(screen.getByText(/2 records/i)).toBeInTheDocument();
    });

    it('shows historical data count', () => {
      localStorageMock['pathwise_historical_data'] = JSON.stringify({ 'MIT': {}, 'Harvard': {}, 'Yale': {} });

      render(<DataManagement />);

      expect(screen.getByText(/3 schools/i)).toBeInTheDocument();
    });

    it('handles missing outcomes gracefully', () => {
      render(<DataManagement />);

      expect(screen.getByText(/0 records/i)).toBeInTheDocument();
    });

    it('handles missing historical data gracefully', () => {
      render(<DataManagement />);

      expect(screen.getByText(/0 schools/i)).toBeInTheDocument();
    });
  });

  describe('Callbacks', () => {
    it('calls onDataExported callback after successful export', async () => {
      const user = userEvent.setup({ delay: null });
      const onDataExported = vi.fn();

      render(<DataManagement onDataExported={onDataExported} />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        expect(onDataExported).toHaveBeenCalled();
      });
    });

    it('calls onDataImported callback after successful import', async () => {
      const onDataImported = vi.fn();
      const { container } = render(<DataManagement onDataImported={onDataImported} />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['{}'], 'test.json');

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(onDataImported).toHaveBeenCalled();
      });
    });
  });

  describe('Help Text', () => {
    it('displays export description', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Download a complete backup/i)).toBeInTheDocument();
    });

    it('displays import description', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Restore your data from a previous backup/i)).toBeInTheDocument();
    });

    it('displays backup reminder', () => {
      render(<DataManagement />);
      expect(screen.getByText(/Regular backups ensure you never lose your progress/i)).toBeInTheDocument();
    });
  });

  describe('Success Message Styling', () => {
    it('applies green styling to success messages', async () => {
      const user = userEvent.setup({ delay: null });

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });
      await user.click(button);

      await waitFor(() => {
        const message = screen.getByText(/Data exported successfully/i);
        expect(message).toHaveClass('bg-green-500/20', 'text-green-300');
      });
    });

    it('applies red styling to error messages', async () => {
      vi.mocked(importUserData).mockRejectedValue(new Error('Test error'));

      const { container } = render(<DataManagement />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFile = new File(['invalid'], 'test.json');

      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        const message = screen.getByText(/Import failed/i);
        expect(message).toHaveClass('bg-red-500/20', 'text-red-300');
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles rapid export clicks', async () => {
      const user = userEvent.setup({ delay: null });

      render(<DataManagement />);

      const button = screen.getByRole('button', { name: /Export Data/i });

      await user.click(button);
      await user.click(button);
      await user.click(button);

      // Should only call once due to disabled state
      await waitFor(() => {
        expect(exportUserData).toHaveBeenCalledTimes(1);
      });
    });

    it('handles invalid localStorage data', () => {
      localStorageMock['pathwise_outcomes'] = 'invalid json{';

      render(<DataManagement />);

      // Should not crash, should show 0 records
      expect(screen.getByText(/0 records/i)).toBeInTheDocument();
    });
  });
});
