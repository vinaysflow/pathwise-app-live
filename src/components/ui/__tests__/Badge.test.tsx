/**
 * Badge Component Tests
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../Badge';

describe('Badge', () => {
  describe('basic rendering', () => {
    it('renders with label', () => {
      render(<Badge label="Test Badge" />);
      expect(screen.getByRole('status')).toHaveTextContent('Test Badge');
    });

    it('renders with default props', () => {
      render(<Badge label="Default" />);
      const badge = screen.getByRole('status');
      expect(badge).toBeInTheDocument();
    });
  });

  describe('sizes', () => {
    it('renders small size', () => {
      render(<Badge label="Small" size="sm" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders medium size (default)', () => {
      render(<Badge label="Medium" size="md" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders large size', () => {
      render(<Badge label="Large" size="lg" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('colors', () => {
    it('renders blue color (default)', () => {
      render(<Badge label="Blue" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders green color', () => {
      render(<Badge label="Green" color="green" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders red color', () => {
      render(<Badge label="Red" color="red" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders yellow color', () => {
      render(<Badge label="Yellow" color="yellow" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders purple color', () => {
      render(<Badge label="Purple" color="purple" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('renders gray color', () => {
      render(<Badge label="Gray" color="gray" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('custom styling', () => {
    it('applies custom className', () => {
      render(<Badge label="Custom" className="custom-class" />);
      const badge = screen.getByRole('status');
      expect(badge).toHaveClass('custom-class');
    });
  });

  describe('combinations', () => {
    it('renders with all props', () => {
      render(<Badge label="Full" size="lg" color="green" className="extra" />);
      const badge = screen.getByRole('status');
      expect(badge).toHaveTextContent('Full');
      expect(badge).toHaveClass('extra');
    });
  });
});
