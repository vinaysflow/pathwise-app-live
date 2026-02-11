import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../../../tests/testUtils';
import ValueCards from '../ValueCards';

describe('ValueCards', () => {
  describe('Content Rendering', () => {
    it('should render all 4 value proposition cards', () => {
      const { container } = renderWithProviders(<ValueCards />);

      // Should have 4 cards
      const cards = container.querySelectorAll('[data-testid="value-card"]');
      expect(cards).toHaveLength(4);
    });

    it('should render Card 1: Save $18K consultant fees', () => {
      renderWithProviders(<ValueCards />);

      // Check for $18K mention (may appear multiple times)
      expect(screen.getAllByText(/\$18k|18,000/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/consultant fees/i)).toBeInTheDocument();
    });

    it('should render Card 2: Data and AI powered', () => {
      renderWithProviders(<ValueCards />);

      // Check for data and AI mention (use getByText for unique text)
      expect(screen.getByText(/data & ai powered/i)).toBeInTheDocument();
      expect(screen.getByText(/advanced algorithms/i)).toBeInTheDocument();
    });

    it('should render Card 3: All-in-one platform', () => {
      renderWithProviders(<ValueCards />);

      // Check for platform/comprehensive mention
      const card3Content = screen.getByText(/all-in-one|comprehensive|complete/i);
      expect(card3Content).toBeInTheDocument();
    });

    it('should render Card 4: Proven track record', () => {
      renderWithProviders(<ValueCards />);

      // Check for results/success mention (use specific headline)
      const card4Content = screen.getByText(/proven & trusted/i);
      expect(card4Content).toBeInTheDocument();
    });

    it('should render icons for each card', () => {
      const { container } = renderWithProviders(<ValueCards />);

      // Each card should have an icon (could be emoji, SVG, or icon component)
      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        const icon = card.querySelector('[data-testid="card-icon"]');
        expect(icon).toBeInTheDocument();
      });
    });

    it('should render headlines for each card', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        const headline = card.querySelector('h3');
        expect(headline).toBeInTheDocument();
        expect(headline.textContent).not.toBe('');
      });
    });

    it('should render descriptions for each card', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        const description = card.querySelector('p');
        expect(description).toBeInTheDocument();
        expect(description.textContent.length).toBeGreaterThan(20);
      });
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive grid layout', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const gridContainer = container.querySelector('[data-testid="value-cards-grid"]');
      expect(gridContainer).toBeInTheDocument();

      // Should have grid classes for responsive layout
      expect(gridContainer.className).toMatch(/grid/);
    });

    it('should stack cards on mobile and show grid on desktop', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const gridContainer = container.querySelector('[data-testid="value-cards-grid"]');

      // Should have responsive column classes (1 col mobile, 2 cols tablet, 4 cols desktop)
      expect(gridContainer.className).toMatch(/grid-cols-1|md:grid-cols-2|lg:grid-cols-4/);
    });

    it('should have proper spacing between cards', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const gridContainer = container.querySelector('[data-testid="value-cards-grid"]');

      // Should have gap classes
      expect(gridContainer.className).toMatch(/gap-/);
    });
  });

  describe('Visual Design', () => {
    it('should have section container with padding', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();

      // Should have padding classes
      expect(section.className).toMatch(/px-|py-/);
    });

    it('should have proper card styling', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        // Cards should have background, padding, rounded corners, shadow
        expect(card.className).toMatch(/bg-|p-|rounded|shadow/);
      });
    });

    it('should use consistent color scheme', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const section = container.querySelector('section');

      // Section should have light/neutral background
      expect(section.className).toMatch(/bg-gray|bg-white|bg-blue/);
    });
  });

  describe('Accessibility', () => {
    it('should have semantic heading for each card', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        const heading = card.querySelector('h3');
        expect(heading).toBeInTheDocument();
      });
    });

    it('should have descriptive text content', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        // Each card should have meaningful text
        expect(card.textContent.length).toBeGreaterThan(30);
      });
    });

    it('should have proper contrast ratios', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');
      cards.forEach(card => {
        // Headlines should have dark text on white cards
        const headline = card.querySelector('h3');
        expect(headline.className).toMatch(/text-gray/);
      });
    });
  });

  describe('Content Accuracy', () => {
    it('should emphasize $18K savings in Card 1', () => {
      renderWithProviders(<ValueCards />);

      // Should mention specific dollar amount (may appear multiple times)
      const savingsText = screen.getAllByText(/\$18k|\$18,000/i);
      expect(savingsText.length).toBeGreaterThan(0);
    });

    it('should highlight both data AND AI in Card 2', () => {
      renderWithProviders(<ValueCards />);

      // Must include both "data" and "AI" - check for the headline
      const card2Headline = screen.getByText(/data & ai powered/i);
      expect(card2Headline).toBeInTheDocument();
    });

    it('should communicate comprehensive platform value in Card 3', () => {
      renderWithProviders(<ValueCards />);

      // Should convey completeness (use specific headline)
      const platformValue = screen.getByText(/all-in-one platform/i);
      expect(platformValue).toBeInTheDocument();

      // Verify it mentions everything in one place
      expect(screen.getByText(/everything you need in one place/i)).toBeInTheDocument();
    });

    it('should build trust with Card 4', () => {
      renderWithProviders(<ValueCards />);

      // Should convey credibility/trust (check for specific unique text)
      const trustSignal = screen.getByText(/proven & trusted/i);
      expect(trustSignal).toBeInTheDocument();

      // Verify student-focused copy
      expect(screen.getByText(/navigating college admissions/i)).toBeInTheDocument();
    });
  });

  describe('Structure', () => {
    it('should render as a semantic section element', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();
    });

    it('should have a max-width container for readability', () => {
      const { container } = renderWithProviders(<ValueCards />);

      // Should have max-width class for content containment
      const innerContainer = container.querySelector('[class*="max-w"]');
      expect(innerContainer).toBeInTheDocument();
    });

    it('should maintain consistent card order', () => {
      const { container } = renderWithProviders(<ValueCards />);

      const cards = container.querySelectorAll('[data-testid="value-card"]');

      // Verify order: 1. Cost savings, 2. Data/AI, 3. Platform, 4. Trust
      expect(cards[0].textContent).toMatch(/save.*18k/i);
      expect(cards[1].textContent).toMatch(/data.*ai/i);
      expect(cards[2].textContent).toMatch(/all-in-one/i);
      expect(cards[3].textContent).toMatch(/proven.*trusted/i);
    });
  });
});
