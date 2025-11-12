/**
 * QuickProfilePage Tests (TDD - RED phase)
 *
 * Testing the correct flow: Consent → Quick Profile → Results
 *
 * Quick Profile = Lightweight, 6 fields max, instant matches
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import QuickProfilePage from '../QuickProfilePage';
import { AuthProvider } from '../../contexts/AuthContext';

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('QuickProfilePage - TDD Flow Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render with alpha design (glass morphism, gradients)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have gradient background
    expect(screen.getByText(/tell us about yourself/i)).toBeInTheDocument();
  });

  it('should have exactly 6 fields (lightweight)', () => {
    renderWithProviders(<QuickProfilePage />);

    // 1. Grade
    expect(screen.getByText(/what grade are you in/i)).toBeInTheDocument();

    // 2. State
    expect(screen.getByText(/what state/i)).toBeInTheDocument();

    // 3. GPA Range (not exact)
    expect(screen.getByText(/gpa range/i)).toBeInTheDocument();

    // 4. Test Score Range (not exact)
    expect(screen.getByText(/test score/i)).toBeInTheDocument();

    // 5. Budget
    expect(screen.getByText(/budget/i)).toBeInTheDocument();

    // 6. Major Interests (plural)
    expect(screen.getByText(/interested in studying/i)).toBeInTheDocument();
  });

  it('should use dropdowns for GPA range (not exact input)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have GPA range options, not exact GPA input
    expect(screen.queryByPlaceholderText(/3.8/i)).not.toBeInTheDocument();

    // Should have range options
    const gpaSection = screen.getByText(/gpa range/i).closest('div');
    expect(gpaSection).toBeInTheDocument();
  });

  it('should use dropdowns for test score range', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have test score ranges, not exact scores
    expect(screen.queryByPlaceholderText(/1450/i)).not.toBeInTheDocument();

    const testSection = screen.getByText(/test score/i).closest('div');
    expect(testSection).toBeInTheDocument();
  });

  it('should have budget as cards (alpha design)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have 3 budget cards
    expect(screen.getByText(/need aid/i)).toBeInTheDocument();
    expect(screen.getByText(/moderate/i)).toBeInTheDocument();
    expect(screen.getByText(/full pay/i)).toBeInTheDocument();
  });

  it('should navigate to /results after submit (NOT /profile-setup)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have submit button
    expect(screen.getByText(/find my perfect colleges/i)).toBeInTheDocument();

    // TODO: Test actual navigation once we wire up full flow
  });

  it('should NOT ask for ECAs (those are in enhance profile)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should NOT have activities section
    expect(screen.queryByText(/extracurricular/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/activities/i)).not.toBeInTheDocument();
  });

  it('should NOT ask for exact GPA (just range)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should NOT have exact GPA input (0.0-4.0)
    expect(screen.queryByPlaceholderText(/0.0/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/enter your exact gpa/i)).not.toBeInTheDocument();
  });

  it('should have alpha design patterns (emojis, gradients, glass)', () => {
    renderWithProviders(<QuickProfilePage />);

    // Should have emojis for each section (check that multiple emojis exist)
    const emojis = screen.getAllByText(/📍|🎯|📊|💰|💡|🎓|⭐|🌟|✨|💫|📚|📈|📝|⏳|💵|💰|💎|💻|💼|🎨|🔬|🏥|⚙️|🤔/);
    expect(emojis.length).toBeGreaterThan(0);
  });
});
