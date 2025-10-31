/**
 * StatusBadge Component Tests
 *
 * Tests for StatusBadge component covering all variants, sizes, and features
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../StatusBadge';
import { BADGE_VARIANTS, BADGE_SIZES } from '../StatusBadge.types';
import type { BadgeVariant, BadgeSize } from '../StatusBadge.types';

describe('StatusBadge', () => {
  describe('Basic Rendering', () => {
    it('renders with required props', () => {
      render(<StatusBadge variant="success" label="Success" />);
      expect(screen.getByText('Success')).toBeInTheDocument();
    });

    it('renders with icon', () => {
      render(<StatusBadge variant="success" label="Success" icon="✓" />);
      expect(screen.getByText('✓')).toBeInTheDocument();
      expect(screen.getByText('Success')).toBeInTheDocument();
    });

    it('renders without icon', () => {
      render(<StatusBadge variant="error" label="Error" />);
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
  });

  describe('Variants', () => {
    const variants: BadgeVariant[] = [
      'success',
      'error',
      'warning',
      'info',
      'reach',
      'match',
      'safety',
      'preferred'
    ];

    variants.forEach((variant) => {
      it(`renders ${variant} variant correctly`, () => {
        render(<StatusBadge variant={variant} label={`${variant} label`} />);
        expect(screen.getByText(`${variant} label`)).toBeInTheDocument();
      });
    });

    it('applies correct gradient for success variant', () => {
      const { container } = render(<StatusBadge variant="success" label="Test" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('from-green-500');
      expect(badge.className).toContain('to-emerald-600');
    });

    it('applies correct gradient for error variant', () => {
      const { container } = render(<StatusBadge variant="error" label="Test" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('from-red-500');
      expect(badge.className).toContain('to-rose-600');
    });

    it('applies correct gradient for reach variant', () => {
      const { container } = render(<StatusBadge variant="reach" label="Test" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('from-purple-500');
      expect(badge.className).toContain('to-pink-600');
    });
  });

  describe('Sizes', () => {
    const sizes: BadgeSize[] = ['small', 'medium', 'large'];

    sizes.forEach((size) => {
      it(`renders ${size} size correctly`, () => {
        render(<StatusBadge variant="info" label="Test" size={size} />);
        expect(screen.getByText('Test')).toBeInTheDocument();
      });
    });

    it('applies small size styles', () => {
      const { container } = render(
        <StatusBadge variant="info" label="Test" size="small" />
      );
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('px-2');
      expect(badge.className).toContain('py-1');
      expect(badge.className).toContain('text-xs');
    });

    it('applies medium size styles (default)', () => {
      const { container } = render(<StatusBadge variant="info" label="Test" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('px-3');
      expect(badge.className).toContain('py-2');
      expect(badge.className).toContain('text-sm');
    });

    it('applies large size styles', () => {
      const { container } = render(
        <StatusBadge variant="info" label="Test" size="large" />
      );
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('px-4');
      expect(badge.className).toContain('py-2');
      expect(badge.className).toContain('text-base');
    });
  });

  describe('Custom Styling', () => {
    it('applies custom className', () => {
      const { container } = render(
        <StatusBadge variant="success" label="Test" className="custom-class" />
      );
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('custom-class');
    });

    it('combines custom className with default classes', () => {
      const { container } = render(
        <StatusBadge variant="success" label="Test" className="mt-4" />
      );
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toContain('mt-4');
      expect(badge.className).toContain('bg-gradient-to-br');
    });
  });

  describe('Accessibility', () => {
    it('has status role', () => {
      render(<StatusBadge variant="success" label="Success" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('has aria-label with variant and label', () => {
      render(<StatusBadge variant="success" label="Success Message" />);
      const badge = screen.getByRole('status');
      expect(badge).toHaveAttribute('aria-label', 'success badge: Success Message');
    });

    it('marks icon as aria-hidden', () => {
      const { container } = render(
        <StatusBadge variant="success" label="Success" icon="✓" />
      );
      const iconSpan = container.querySelector('span[aria-hidden="true"]');
      expect(iconSpan).toBeInTheDocument();
      expect(iconSpan?.textContent).toBe('✓');
    });
  });

  describe('Type Constants', () => {
    it('has all variant definitions', () => {
      expect(BADGE_VARIANTS.success).toBeDefined();
      expect(BADGE_VARIANTS.error).toBeDefined();
      expect(BADGE_VARIANTS.warning).toBeDefined();
      expect(BADGE_VARIANTS.info).toBeDefined();
      expect(BADGE_VARIANTS.reach).toBeDefined();
      expect(BADGE_VARIANTS.match).toBeDefined();
      expect(BADGE_VARIANTS.safety).toBeDefined();
      expect(BADGE_VARIANTS.preferred).toBeDefined();
    });

    it('has gradient, text, and border for each variant', () => {
      Object.values(BADGE_VARIANTS).forEach((variant) => {
        expect(variant.gradient).toBeDefined();
        expect(variant.text).toBeDefined();
        expect(variant.border).toBeDefined();
      });
    });

    it('has all size definitions', () => {
      expect(BADGE_SIZES.small).toBeDefined();
      expect(BADGE_SIZES.medium).toBeDefined();
      expect(BADGE_SIZES.large).toBeDefined();
    });

    it('has padding, text, and iconSize for each size', () => {
      Object.values(BADGE_SIZES).forEach((size) => {
        expect(size.padding).toBeDefined();
        expect(size.text).toBeDefined();
        expect(size.iconSize).toBeDefined();
      });
    });
  });

  describe('School Classifications', () => {
    it('renders reach classification', () => {
      render(<StatusBadge variant="reach" label="Reach" icon="🚀" />);
      expect(screen.getByText('Reach')).toBeInTheDocument();
      expect(screen.getByText('🚀')).toBeInTheDocument();
    });

    it('renders match classification', () => {
      render(<StatusBadge variant="match" label="Match" icon="🎯" />);
      expect(screen.getByText('Match')).toBeInTheDocument();
      expect(screen.getByText('🎯')).toBeInTheDocument();
    });

    it('renders safety classification', () => {
      render(<StatusBadge variant="safety" label="Safety" icon="🛡️" />);
      expect(screen.getByText('Safety')).toBeInTheDocument();
      expect(screen.getByText('🛡️')).toBeInTheDocument();
    });
  });
});
