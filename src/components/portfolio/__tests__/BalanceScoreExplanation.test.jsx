/**
 * BalanceScoreExplanation Component - Unit Tests
 *
 * Test-Driven Development: Tests written FIRST before implementation
 * Coverage Target: 100%
 *
 * Test Categories:
 * 1. Rendering & Display
 * 2. Expand/Collapse Interaction
 * 3. Scoring Breakdown Display
 * 4. Penalties Display
 * 5. Edge Cases & Error Handling
 * 6. Accessibility
 */

import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import BalanceScoreExplanation from '../BalanceScoreExplanation';

// ==========================================
// TEST DATA FACTORIES
// ==========================================

const createScoringBreakdown = (overrides = {}) => ({
  safetyPoints: 35,
  safetyMaxPoints: 35,
  matchPoints: 45,
  matchMaxPoints: 45,
  reachPoints: 20,
  reachMaxPoints: 20,
  penalties: [],
  ...overrides
});

const createPenalty = (category, reason, pointsLost) => ({
  category,
  reason,
  pointsLost
});

// ==========================================
// 1. RENDERING & DISPLAY TESTS
// ==========================================

describe('BalanceScoreExplanation - Rendering', () => {
  test('renders null when no scoringBreakdown provided', () => {
    const { container } = render(
      <BalanceScoreExplanation
        scoringBreakdown={null}
        safety={2}
        match={5}
        reach={3}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  test('renders null when scoringBreakdown is undefined', () => {
    const { container } = render(
      <BalanceScoreExplanation
        safety={2}
        match={5}
        reach={3}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  test('renders "Why This Score?" button when scoringBreakdown exists', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    expect(screen.getByRole('button', { name: /why this score/i })).toBeInTheDocument();
  });

  test('renders with correct initial state (collapsed)', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    // Button visible
    expect(screen.getByRole('button')).toBeInTheDocument();

    // Breakdown NOT visible initially
    expect(screen.queryByText(/safety schools/i)).not.toBeInTheDocument();
  });

  test('renders emoji indicator in button', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    expect(screen.getByText(/❓ why this score/i)).toBeInTheDocument();
  });

  test('renders expand/collapse arrow icon', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    // Initial: collapsed (right arrow)
    expect(screen.getByText('▶')).toBeInTheDocument();
  });
});

// ==========================================
// 2. EXPAND/COLLAPSE INTERACTION TESTS
// ==========================================

describe('BalanceScoreExplanation - Interaction', () => {
  test('expands breakdown when button clicked', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    // Breakdown now visible
    expect(screen.getByText(/safety schools/i)).toBeInTheDocument();
  });

  test('changes arrow icon when expanded', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    const button = screen.getByRole('button');

    // Before click: right arrow
    expect(screen.getByText('▶')).toBeInTheDocument();

    fireEvent.click(button);

    // After click: down arrow
    expect(screen.getByText('▼')).toBeInTheDocument();
    expect(screen.queryByText('▶')).not.toBeInTheDocument();
  });

  test('collapses breakdown when button clicked again', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    const button = screen.getByRole('button');

    // Expand
    fireEvent.click(button);
    expect(screen.getByText(/safety schools/i)).toBeInTheDocument();

    // Collapse
    fireEvent.click(button);
    expect(screen.queryByText(/safety schools/i)).not.toBeInTheDocument();
  });

  test('toggles multiple times correctly', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    const button = screen.getByRole('button');

    // Toggle 5 times
    for (let i = 0; i < 5; i++) {
      fireEvent.click(button);
      if (i % 2 === 0) {
        // Odd clicks = expanded
        expect(screen.getByText(/safety schools/i)).toBeInTheDocument();
      } else {
        // Even clicks = collapsed
        expect(screen.queryByText(/safety schools/i)).not.toBeInTheDocument();
      }
    }
  });
});

// ==========================================
// 3. SCORING BREAKDOWN DISPLAY TESTS
// ==========================================

describe('BalanceScoreExplanation - Scoring Breakdown', () => {
  test('displays all three categories (safety, match, reach)', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/safety schools/i)).toBeInTheDocument();
    expect(screen.getByText(/match schools/i)).toBeInTheDocument();
    expect(screen.getByText(/reach schools/i)).toBeInTheDocument();
  });

  test('displays safety school count correctly', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/safety schools \(2\)/i)).toBeInTheDocument();
  });

  test('displays match school count correctly', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/match schools \(5\)/i)).toBeInTheDocument();
  });

  test('displays reach school count correctly', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/reach schools \(3\)/i)).toBeInTheDocument();
  });

  test('displays safety points fraction correctly', () => {
    const breakdown = createScoringBreakdown({
      safetyPoints: 15,
      safetyMaxPoints: 35
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={1}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('15/35 pts')).toBeInTheDocument();
  });

  test('displays match points fraction correctly', () => {
    const breakdown = createScoringBreakdown({
      matchPoints: 30,
      matchMaxPoints: 45
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={3}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('30/45 pts')).toBeInTheDocument();
  });

  test('displays reach points fraction correctly', () => {
    const breakdown = createScoringBreakdown({
      reachPoints: 15,
      reachMaxPoints: 20
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={1}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('15/20 pts')).toBeInTheDocument();
  });

  test('displays perfect score (all max points)', () => {
    const breakdown = createScoringBreakdown({
      safetyPoints: 35,
      matchPoints: 45,
      reachPoints: 20
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('35/35 pts')).toBeInTheDocument();
    expect(screen.getByText('45/45 pts')).toBeInTheDocument();
    expect(screen.getByText('20/20 pts')).toBeInTheDocument();
  });

  test('displays low score (minimal points)', () => {
    const breakdown = createScoringBreakdown({
      safetyPoints: 0,
      matchPoints: 0,
      reachPoints: 5
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={0}
        match={0}
        reach={8}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('0/35 pts')).toBeInTheDocument();
    expect(screen.getByText('0/45 pts')).toBeInTheDocument();
    expect(screen.getByText('5/20 pts')).toBeInTheDocument();
  });
});

// ==========================================
// 4. PENALTIES DISPLAY TESTS
// ==========================================

describe('BalanceScoreExplanation - Penalties', () => {
  test('displays single penalty', () => {
    const breakdown = createScoringBreakdown({
      safetyPoints: 15,
      penalties: [
        createPenalty('safety', 'Only 1 safety school (need 2-3)', -20)
      ]
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={1}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/only 1 safety school/i)).toBeInTheDocument();
    // Multiple "-20 pts" elements exist (penalty + total), check first one
    const penaltyElements = screen.getAllByText(/-20 pts/i);
    expect(penaltyElements.length).toBeGreaterThan(0);
  });

  test('displays multiple penalties', () => {
    const breakdown = createScoringBreakdown({
      penalties: [
        createPenalty('safety', 'Only 1 safety school (need 2-3)', -20),
        createPenalty('match', 'Only 2 match schools (need 4-6)', -15),
        createPenalty('reach', '5 reach schools (too many, aim for 2-3)', -15)
      ]
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={1}
        match={2}
        reach={5}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/only 1 safety school/i)).toBeInTheDocument();
    expect(screen.getByText(/only 2 match schools/i)).toBeInTheDocument();
    expect(screen.getByText(/5 reach schools/i)).toBeInTheDocument();
  });

  test('does not display penalty section when no penalties', () => {
    const breakdown = createScoringBreakdown({
      penalties: []
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    // No penalty-specific text should appear
    expect(screen.queryByText(/-\d+ pts/i)).not.toBeInTheDocument();
  });

  test('displays penalty with correct color coding (red)', () => {
    const breakdown = createScoringBreakdown({
      penalties: [
        createPenalty('safety', 'No safety schools', -35)
      ]
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={0}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    // Multiple "-35 pts" elements exist (penalty + total), check first one
    const penaltyElements = screen.getAllByText(/-35 pts/i);
    expect(penaltyElements[0]).toHaveClass('text-red-400');
  });
});

// ==========================================
// 5. EDGE CASES & ERROR HANDLING TESTS
// ==========================================

describe('BalanceScoreExplanation - Edge Cases', () => {
  test('handles zero schools in all categories', () => {
    const breakdown = createScoringBreakdown({
      safetyPoints: 0,
      matchPoints: 0,
      reachPoints: 10
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={0}
        match={0}
        reach={0}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/safety schools \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/match schools \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/reach schools \(0\)/i)).toBeInTheDocument();
  });

  test('handles very large school counts', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={10}
        match={15}
        reach={8}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/safety schools \(10\)/i)).toBeInTheDocument();
    expect(screen.getByText(/match schools \(15\)/i)).toBeInTheDocument();
    expect(screen.getByText(/reach schools \(8\)/i)).toBeInTheDocument();
  });

  test('handles undefined school counts (defaults to 0)', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText(/safety schools \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/match schools \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/reach schools \(0\)/i)).toBeInTheDocument();
  });

  test('handles empty penalties array', () => {
    const breakdown = createScoringBreakdown({
      penalties: []
    });

    expect(() => {
      render(
        <BalanceScoreExplanation
          scoringBreakdown={breakdown}
          safety={2}
          match={5}
          reach={3}
        />
      );
    }).not.toThrow();
  });

  test('handles malformed scoringBreakdown gracefully', () => {
    const breakdown = {
      // Missing required fields
      safetyPoints: 15
      // Missing everything else
    };

    // Should not crash
    expect(() => {
      render(
        <BalanceScoreExplanation
          scoringBreakdown={breakdown}
          safety={2}
          match={5}
          reach={3}
        />
      );
    }).not.toThrow();
  });
});

// ==========================================
// 6. ACCESSIBILITY TESTS
// ==========================================

describe('BalanceScoreExplanation - Accessibility', () => {
  test('button has proper role', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  test('button is keyboard accessible', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    const button = screen.getByRole('button');
    expect(button).not.toHaveAttribute('tabindex', '-1');
  });

  test('expanded content is accessible when visible', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    // Content should be in the document and accessible
    const content = screen.getByText(/safety schools/i);
    expect(content).toBeVisible();
  });

  test('has sufficient color contrast for penalties', () => {
    const breakdown = createScoringBreakdown({
      penalties: [
        createPenalty('safety', 'Test penalty', -20)
      ]
    });
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={1}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    // Red text should use appropriate shade (text-red-400)
    // Multiple "-20 pts" elements exist, check first one (the penalty)
    const penaltyElements = screen.getAllByText(/-20 pts/i);
    expect(penaltyElements[0]).toHaveClass('text-red-400');
  });
});

// ==========================================
// 7. VISUAL STYLING TESTS
// ==========================================

describe('BalanceScoreExplanation - Visual Styling', () => {
  test('applies glass morphism border styling', () => {
    const breakdown = createScoringBreakdown();
    const { container } = render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('border-t');
    expect(wrapper).toHaveClass('border-white/10');
  });

  test('applies correct text colors for categories', () => {
    const breakdown = createScoringBreakdown();
    render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    // Safety = green
    const safetyEmoji = screen.getByText('🟢');
    expect(safetyEmoji).toBeInTheDocument();

    // Match = blue
    const matchEmoji = screen.getByText('🔵');
    expect(matchEmoji).toBeInTheDocument();

    // Reach = red/orange
    const reachEmoji = screen.getByText('🔴');
    expect(reachEmoji).toBeInTheDocument();
  });

  test('applies proper spacing between elements', () => {
    const breakdown = createScoringBreakdown();
    const { container } = render(
      <BalanceScoreExplanation
        scoringBreakdown={breakdown}
        safety={2}
        match={5}
        reach={3}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    const contentDiv = container.querySelector('.space-y-2');
    expect(contentDiv).toBeInTheDocument();
  });
});
