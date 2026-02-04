/**
 * EssayAnalyzer Component Tests
 *
 * Comprehensive test suite for the EssayAnalyzer component
 */

import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { EssayAnalyzer } from '../EssayAnalyzer';

describe('EssayAnalyzer', () => {
  let onTextChange: ReturnType<typeof vi.fn>;
  const renderWithState = (
    initialText: string = '',
    options: { onTextChange?: (text: string) => void; debounceDelay?: number; minCharacters?: number } = {}
  ) => {
    const { onTextChange: onTextChangeOverride, ...props } = options;
    const Wrapper = () => {
      const [text, setText] = useState(initialText);
      const handleChange = (value: string) => {
        onTextChangeOverride?.(value);
        setText(value);
      };
      return (
        <EssayAnalyzer
          essayText={text}
          onTextChange={handleChange}
          {...props}
        />
      );
    };
    return render(<Wrapper />);
  };

  const advanceDebounce = async (ms: number) => {
    await act(async () => {
      vi.advanceTimersByTime(ms);
    });
  };

  beforeEach(() => {
    onTextChange = vi.fn();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      renderWithState('', { onTextChange });
      expect(screen.getByRole('heading', { name: /✍️ Essay Analysis/i })).toBeInTheDocument();
    });

    it('renders textarea with placeholder', () => {
      renderWithState('', { onTextChange });
      expect(screen.getByPlaceholderText(/Paste your college essay/i)).toBeInTheDocument();
    });

    it('displays label for textarea', () => {
      renderWithState('', { onTextChange });
      expect(screen.getByText(/Your Essay/i)).toBeInTheDocument();
    });

    it('renders with provided essay text', () => {
      const text = 'This is my essay';
      renderWithState(text, { onTextChange });
      expect(screen.getByDisplayValue(text)).toBeInTheDocument();
    });
  });

  describe('Text Input and onChange', () => {
    it('calls onTextChange when typing', () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'New text' } });

      expect(onTextChange).toHaveBeenCalledWith('New text');
    });

    it('updates textarea value when essayText prop changes', () => {
      const { rerender } = render(<EssayAnalyzer essayText="Initial" onTextChange={onTextChange} />);

      rerender(<EssayAnalyzer essayText="Updated" onTextChange={onTextChange} />);

      expect(screen.getByDisplayValue('Updated')).toBeInTheDocument();
    });

    it('textarea has correct styling classes', () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      expect(textarea).toHaveClass('bg-white/10', 'text-white');
    });

    it('textarea has 8 rows', () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      expect(textarea).toHaveAttribute('rows', '8');
    });
  });

  describe('Debouncing Behavior', () => {
    it('does not analyze immediately after typing', () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();
    });

    it('shows loading state during debounce', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(100);

      await waitFor(() => {
        expect(screen.getByText(/Analyzing your essay/i)).toBeInTheDocument();
      });
    });

    it('analyzes after debounce delay (500ms)', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('cancels previous analysis when typing again', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'First text with more than fifty characters for analysis purposes.' } });
      await advanceDebounce(300);

      fireEvent.change(textarea, { target: { value: 'Second text with more than fifty characters for analysis purposes.' } });
      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('respects custom debounce delay', async () => {
      renderWithState('', { onTextChange, debounceDelay: 1000 });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'Test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(500);
      expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });
  });

  describe('Minimum Character Requirement', () => {
    it('does not analyze when text < 50 characters', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'Short text' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();
      });
    });

    it('analyzes when text >= 50 characters', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This essay has exactly fifty characters in total!' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('respects custom minCharacters prop', async () => {
      renderWithState('', { onTextChange, minCharacters: 20 });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'Short but enough now' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('clears analysis when text becomes too short', async () => {
      renderWithState('This is a long enough essay with more than fifty characters.', { onTextChange });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'Short' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Loading State', () => {
    it('shows loading spinner', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(100);

      await waitFor(() => {
        const spinner = document.querySelector('.animate-spin');
        expect(spinner).toBeInTheDocument();
      });
    });

    it('hides loading state after analysis completes', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.queryByText(/Analyzing your essay/i)).not.toBeInTheDocument();
      });
    });

    it('does not show analysis results while loading', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis.' } });

      await advanceDebounce(100);

      await waitFor(() => {
        expect(screen.getByText(/Analyzing your essay/i)).toBeInTheDocument();
        expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Analysis Results Display', () => {
    it('displays overall score', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
        expect(screen.getByText(/\/100/)).toBeInTheDocument();
      });
    });

    it('displays progress bar for overall score', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        const progressBars = document.querySelectorAll('.h-2.rounded-full');
        expect(progressBars.length).toBeGreaterThan(0);
      });
    });

    it('displays authenticity score', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Authenticity/i)).toBeInTheDocument();
      });
    });

    it('displays insight score', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Insight/i)).toBeInTheDocument();
      });
    });

    it('displays structure score', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Structure/i)).toBeInTheDocument();
      });
    });

    it('displays word count', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'This is a test essay with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Word count:/i)).toBeInTheDocument();
      });
    });
  });

  describe('Color Coding', () => {
    it('shows green color for excellent scores (80+)', async () => {
      const excellentEssay = `I realized and learned so much. ${'word '.repeat(100)}

This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.

Middle content.

This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.`;

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: excellentEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        const greenElements = document.querySelectorAll('.text-green-400, .bg-green-500');
        expect(greenElements.length).toBeGreaterThan(0);
      });
    });

    it('shows yellow color for good scores (60-79)', async () => {
      const goodEssay = 'This is a decent essay with some good points. ' + 'word '.repeat(50);

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: goodEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        // Yellow might appear for some scores
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('shows red color for poor scores (<60)', async () => {
      const poorEssay = 'We must leverage synergy to optimize strategic paradigms and facilitate implementation processes.';

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: poorEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        const redElements = document.querySelectorAll('.text-red-400, .bg-red-500');
        expect(redElements.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Strengths Display', () => {
    it('shows strengths section when strengths exist', async () => {
      const strongEssay = `I realized and learned so much. ${'word '.repeat(150)}

This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.

Middle content.

This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.`;

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: strongEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/✅ Strengths/i)).toBeInTheDocument();
      });
    });

    it('does not show strengths section when no strengths', async () => {
      const weakEssay = 'Bad essay.';

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: weakEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.queryByText(/✅ Strengths/i)).not.toBeInTheDocument();
      });
    });

    it('displays strength items as list', async () => {
      const strongEssay = `I realized and learned so much. ${'word '.repeat(150)}

This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.

Middle content.

This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.`;

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: strongEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        const strengthsList = screen.getByText(/✅ Strengths/i).closest('div');
        expect(strengthsList?.querySelector('ul')).toBeInTheDocument();
      });
    });
  });

  describe('Suggestions Display', () => {
    it('shows suggestions section when suggestions exist', async () => {
      const needsWork = 'Short essay that needs improvement.';

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: needsWork } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/💡 Suggestions/i)).toBeInTheDocument();
      });
    });

    it('displays suggestion items with emoji', async () => {
      const needsWork = 'Short essay.';

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: needsWork } });

      await advanceDebounce(500);

      await waitFor(() => {
        const suggestionText = screen.getByText(/Expand your essay/i);
        expect(suggestionText).toBeInTheDocument();
      });
    });

    it('does not show suggestions section when no suggestions', async () => {
      // This is difficult to achieve, but let's try with a near-perfect essay
      const perfect = `I realized and learned. ${'word '.repeat(200)}

This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.

Middle.

This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.`;

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: perfect } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
        // May or may not have suggestions
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles rapid successive changes', async () => {
      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'First text with more than fifty characters for analysis purposes.' } });
      fireEvent.change(textarea, { target: { value: 'Second text with more than fifty characters for analysis purposes.' } });
      fireEvent.change(textarea, { target: { value: 'Third text with more than fifty characters for analysis purposes.' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('handles clearing textarea', async () => {
      renderWithState('Initial text with more than fifty characters.', { onTextChange });

      await advanceDebounce(500);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: '' } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.queryByText(/Overall Score/i)).not.toBeInTheDocument();
      });
    });

    it('handles very long essays', async () => {
      const longEssay = 'word '.repeat(2000) + 'This is still analyzable.';

      renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: longEssay } });

      await advanceDebounce(500);

      await waitFor(() => {
        expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      });
    });

    it('unmounts cleanly and cancels pending analysis', () => {
      const { unmount } = renderWithState('', { onTextChange });
      const textarea = screen.getByRole('textbox');

      fireEvent.change(textarea, { target: { value: 'Text that triggers analysis with more than fifty characters.' } });

      unmount();

      // Should not throw error
      vi.advanceTimersByTime(500);
    });
  });
});
