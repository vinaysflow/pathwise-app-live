/**
 * Divider Component Tests
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Divider } from '../Divider';

describe('Divider', () => {
  describe('basic rendering', () => {
    it('renders simple divider', () => {
      render(<Divider />);
      expect(screen.getByRole('separator')).toBeInTheDocument();
    });

    it('renders as hr element without label', () => {
      const { container } = render(<Divider />);
      expect(container.querySelector('hr')).toBeInTheDocument();
    });
  });

  describe('with label', () => {
    it('renders divider with label', () => {
      render(<Divider label="OR" />);
      expect(screen.getByText('OR')).toBeInTheDocument();
      expect(screen.getByRole('separator')).toBeInTheDocument();
    });

    it('renders divider with AND label', () => {
      render(<Divider label="AND" />);
      expect(screen.getByText('AND')).toBeInTheDocument();
    });

    it('renders as div element with label', () => {
      const { container } = render(<Divider label="Test" />);
      expect(container.querySelector('div[role="separator"]')).toBeInTheDocument();
    });
  });

  describe('spacing', () => {
    it('renders with small spacing', () => {
      render(<Divider spacing="sm" />);
      expect(screen.getByRole('separator')).toBeInTheDocument();
    });

    it('renders with medium spacing (default)', () => {
      render(<Divider spacing="md" />);
      expect(screen.getByRole('separator')).toBeInTheDocument();
    });

    it('renders with large spacing', () => {
      render(<Divider spacing="lg" />);
      expect(screen.getByRole('separator')).toBeInTheDocument();
    });

    it('renders with label and custom spacing', () => {
      render(<Divider label="Test" spacing="lg" />);
      expect(screen.getByText('Test')).toBeInTheDocument();
    });
  });

  describe('custom styling', () => {
    it('applies custom className', () => {
      render(<Divider className="custom-divider" />);
      const divider = screen.getByRole('separator');
      expect(divider).toHaveClass('custom-divider');
    });

    it('applies custom className with label', () => {
      render(<Divider label="Test" className="custom-divider" />);
      const divider = screen.getByRole('separator');
      expect(divider).toHaveClass('custom-divider');
    });
  });

  describe('combinations', () => {
    it('renders with all props', () => {
      render(<Divider label="Complete" spacing="lg" className="extra" />);
      expect(screen.getByText('Complete')).toBeInTheDocument();
      expect(screen.getByRole('separator')).toHaveClass('extra');
    });
  });
});
