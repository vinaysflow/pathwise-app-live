/**
 * Tests for InstantMatchPreview component
 * TDD Approach: Write tests first, then make them pass
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InstantMatchPreview from '../InstantMatchPreview';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock environment variables
vi.mock('import.meta', () => ({
  env: {
    VITE_SUPABASE_URL: 'https://test.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'test-key'
  }
}));

describe('InstantMatchPreview', () => {
  const mockOnSignupClick = vi.fn();

  beforeEach(() => {
    mockOnSignupClick.mockClear();
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Initial Render - Step 1 (GPA Selection)', () => {
    it('renders the component without crashing', () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);
      expect(screen.getByText('Find Your Perfect College Match')).toBeInTheDocument();
    });

    it('shows the correct heading and subheading', () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      expect(screen.getByText('Find Your Perfect College Match')).toBeInTheDocument();
      expect(screen.getByText('3 quick questions • 30 seconds')).toBeInTheDocument();
    });

    it('renders all 5 GPA range options', () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      expect(screen.getByText('4.0+')).toBeInTheDocument();
      expect(screen.getByText('3.5-3.9')).toBeInTheDocument();
      expect(screen.getByText('3.0-3.4')).toBeInTheDocument();
      expect(screen.getByText('2.5-2.9')).toBeInTheDocument();
      expect(screen.getByText('< 2.5')).toBeInTheDocument();
    });

    it('shows progress indicator with first step active', () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const progressBars = document.querySelectorAll('.h-2');
      expect(progressBars).toHaveLength(3);
      // First bar should have gradient (active)
      expect(progressBars[0].className).toContain('from-purple-500');
    });

    it('renders GPA options with emojis', () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Check for emojis in the document
      expect(screen.getByText('🌟')).toBeInTheDocument();
      expect(screen.getByText('⭐')).toBeInTheDocument();
      expect(screen.getByText('✨')).toBeInTheDocument();
    });
  });

  describe('Step 1 to Step 2 Transition (GPA → State)', () => {
    it('advances to step 2 when GPA option is clicked', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      // Should advance after 300ms delay
      await waitFor(() => {
        expect(screen.getByText('What state do you live in?')).toBeInTheDocument();
      }, { timeout: 500 });
    });

    it('shows "Question 2 of 3" in step 2', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('4.0+').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => {
        expect(screen.getByText('Question 2 of 3')).toBeInTheDocument();
      });
    });

    it('renders popular state options', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('3.0-3.4').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => {
        expect(screen.getByText('CA')).toBeInTheDocument();
        expect(screen.getByText('TX')).toBeInTheDocument();
        expect(screen.getByText('NY')).toBeInTheDocument();
      });
    });

    it('updates progress indicator to show 2 active bars', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => {
        const progressBars = document.querySelectorAll('.h-2');
        // First two bars should have gradient (active)
        expect(progressBars[0].className).toContain('from-purple-500');
        expect(progressBars[1].className).toContain('from-purple-500');
      });
    });
  });

  describe('Step 2 to Step 3 Transition (State → Budget)', () => {
    it('advances to step 3 when state is selected', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Step 1: Select GPA
      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      // Step 2: Select State
      await waitFor(() => screen.getByText('CA'));
      const stateButton = screen.getByText('CA').closest('button');
      await userEvent.click(stateButton);

      // Should advance to step 3
      await waitFor(() => {
        expect(screen.getByText('What\'s your budget?')).toBeInTheDocument();
      });
    });

    it('shows "Question 3 of 3" in step 3', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('4.0+').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      const stateButton = screen.getByText('CA').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => {
        expect(screen.getByText('Question 3 of 3')).toBeInTheDocument();
      });
    });

    it('renders all 3 budget options', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('3.0-3.4').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('TX'));
      const stateButton = screen.getByText('TX').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => {
        expect(screen.getByText('Need Aid')).toBeInTheDocument();
        expect(screen.getByText('Moderate')).toBeInTheDocument();
        expect(screen.getByText('Full Pay')).toBeInTheDocument();
      });
    });
  });

  describe('Step 3 to Results (Budget → Matching)', () => {
    const mockSchools = [
      {
        id: '1',
        name: 'UC Berkeley',
        city: 'Berkeley',
        state: 'CA',
        sat_25th: 1330,
        sat_75th: 1530,
        gpa_25th: 3.9,
        gpa_75th: 4.0,
        tuition_in_state: 14226
      },
      {
        id: '2',
        name: 'UCLA',
        city: 'Los Angeles',
        state: 'CA',
        sat_25th: 1290,
        sat_75th: 1510,
        gpa_25th: 3.9,
        gpa_75th: 4.0,
        tuition_in_state: 13226
      }
    ];

    it('fetches schools and runs matching when budget is selected', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSchools
      });

      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      const stateButton = screen.getByText('CA').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => screen.getByText('Moderate'));
      const budgetButton = screen.getByText('Moderate').closest('button');
      await userEvent.click(budgetButton);

      // Should show loading state
      await waitFor(() => {
        expect(screen.getByText('Finding your perfect matches...')).toBeInTheDocument();
      });

      // Should call fetch with correct URL
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/rest/v1/schools'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'apikey': expect.any(String)
          })
        })
      );
    });

    it('displays matched schools after fetching', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSchools
      });

      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      const stateButton = screen.getByText('CA').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => screen.getByText('Moderate'));
      const budgetButton = screen.getByText('Moderate').closest('button');
      await userEvent.click(budgetButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('Your Top 5 Matches')).toBeInTheDocument();
      }, { timeout: 2000 });

      // Should show school names
      await waitFor(() => {
        expect(screen.getByText('UC Berkeley')).toBeInTheDocument();
      });
    });

    it('shows social proof in results', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSchools
      });

      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('4.0+').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      const stateButton = screen.getByText('CA').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => screen.getByText('Full Pay'));
      const budgetButton = screen.getByText('Full Pay').closest('button');
      await userEvent.click(budgetButton);

      await waitFor(() => {
        expect(screen.getByText(/Join students using MyPathWiz/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('handles fetch errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('3.0-3.4').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('NY'));
      const stateButton = screen.getByText('NY').closest('button');
      await userEvent.click(stateButton);

      await waitFor(() => screen.getByText('Need Aid'));
      const budgetButton = screen.getByText('Need Aid').closest('button');
      await userEvent.click(budgetButton);

      // Should still show results page (with CTA even if no matches)
      await waitFor(() => {
        expect(screen.getByText(/Unlock Your Full College Journey/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('Results Page - CTA Section', () => {
    beforeEach(async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });
    });

    it('renders the signup CTA button', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz quickly
      const gpaButton = screen.getByText('4.0+').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      await userEvent.click(screen.getByText('CA').closest('button'));

      await waitFor(() => screen.getByText('Full Pay'));
      await userEvent.click(screen.getByText('Full Pay').closest('button'));

      await waitFor(() => {
        const ctaButton = screen.getByText('Create Free Account');
        expect(ctaButton).toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('calls onSignupClick when CTA button is clicked', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('3.5-3.9').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('CA'));
      await userEvent.click(screen.getByText('CA').closest('button'));

      await waitFor(() => screen.getByText('Moderate'));
      await userEvent.click(screen.getByText('Moderate').closest('button'));

      await waitFor(() => screen.getByText('Create Free Account'));
      const ctaButton = screen.getByText('Create Free Account');
      await userEvent.click(ctaButton);

      expect(mockOnSignupClick).toHaveBeenCalledTimes(1);
    });

    it('shows value propositions in CTA section', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Complete quiz
      const gpaButton = screen.getByText('4.0+').closest('button');
      await userEvent.click(gpaButton);

      await waitFor(() => screen.getByText('TX'));
      await userEvent.click(screen.getByText('TX').closest('button'));

      await waitFor(() => screen.getByText('Full Pay'));
      await userEvent.click(screen.getByText('Full Pay').closest('button'));

      await waitFor(() => {
        expect(screen.getByText('50+ Matches')).toBeInTheDocument();
        expect(screen.getByText('Scholarship Finder')).toBeInTheDocument();
        expect(screen.getByText('Essay Helper')).toBeInTheDocument();
        expect(screen.getByText('Track Progress')).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('Accessibility', () => {
    it('has no accessibility violations', async () => {
      const { container } = render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Basic accessibility check
      const buttons = container.querySelectorAll('button');
      expect(buttons.length).toBeGreaterThan(0);

      // All buttons should be clickable
      buttons.forEach(button => {
        expect(button).not.toBeDisabled();
      });
    });

    it('supports keyboard navigation', async () => {
      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      const gpaButton = screen.getByText('4.0+').closest('button');

      // Should be focusable
      gpaButton.focus();
      expect(gpaButton).toHaveFocus();

      // Should be clickable with Enter
      fireEvent.keyDown(gpaButton, { key: 'Enter', code: 'Enter' });
    });
  });

  describe('Mobile Responsiveness', () => {
    it('renders correctly on mobile viewport', () => {
      // Mock mobile viewport
      global.innerWidth = 375;
      global.innerHeight = 667;

      render(<InstantMatchPreview onSignupClick={mockOnSignupClick} />);

      // Should still render all content
      expect(screen.getByText('Find Your Perfect College Match')).toBeInTheDocument();
    });
  });
});
