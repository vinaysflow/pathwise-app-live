import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LetterGradeDisplay from '../LetterGradeDisplay';

describe('LetterGradeDisplay', () => {
  describe('Grade Mapping', () => {
    it('should display A+ for scores 95-100', () => {
      render(<LetterGradeDisplay score={98} />);
      expect(screen.getByText('A+')).toBeInTheDocument();
    });

    it('should display A for scores 90-94', () => {
      render(<LetterGradeDisplay score={92} />);
      expect(screen.getByText(/^A$/)).toBeInTheDocument();
    });

    it('should display A- for scores 85-89', () => {
      render(<LetterGradeDisplay score={87} />);
      expect(screen.getByText('A-')).toBeInTheDocument();
    });

    it('should display B+ for scores 80-84', () => {
      render(<LetterGradeDisplay score={82} />);
      expect(screen.getByText('B+')).toBeInTheDocument();
    });

    it('should display B for scores 75-79', () => {
      render(<LetterGradeDisplay score={77} />);
      expect(screen.getByText(/^B$/)).toBeInTheDocument();
    });

    it('should display B- for scores 70-74', () => {
      render(<LetterGradeDisplay score={72} />);
      expect(screen.getByText('B-')).toBeInTheDocument();
    });

    it('should display C+ for scores 65-69', () => {
      render(<LetterGradeDisplay score={67} />);
      expect(screen.getByText('C+')).toBeInTheDocument();
    });

    it('should display C for scores 60-64', () => {
      render(<LetterGradeDisplay score={62} />);
      expect(screen.getByText(/^C$/)).toBeInTheDocument();
    });

    it('should display D for scores 50-59', () => {
      render(<LetterGradeDisplay score={55} />);
      expect(screen.getByText(/^D$/)).toBeInTheDocument();
    });

    it('should display F for scores below 50', () => {
      render(<LetterGradeDisplay score={35} />);
      expect(screen.getByText(/^F$/)).toBeInTheDocument();
    });
  });

  describe('Boundary Cases', () => {
    it('should handle score of 100 as A+', () => {
      render(<LetterGradeDisplay score={100} />);
      expect(screen.getByText('A+')).toBeInTheDocument();
    });

    it('should handle score of 95 as A+ (lower boundary)', () => {
      render(<LetterGradeDisplay score={95} />);
      expect(screen.getByText('A+')).toBeInTheDocument();
    });

    it('should handle score of 94 as A (upper boundary)', () => {
      render(<LetterGradeDisplay score={94} />);
      expect(screen.getByText(/^A$/)).toBeInTheDocument();
    });

    it('should handle score of 0 as F', () => {
      render(<LetterGradeDisplay score={0} />);
      expect(screen.getByText(/^F$/)).toBeInTheDocument();
    });

    it('should handle score of 50 as D (boundary)', () => {
      render(<LetterGradeDisplay score={50} />);
      expect(screen.getByText(/^D$/)).toBeInTheDocument();
    });
  });

  describe('Emoji Display', () => {
    it('should show trophy emoji for A+ grade', () => {
      render(<LetterGradeDisplay score={98} />);
      expect(screen.getByText('🏆')).toBeInTheDocument();
    });

    it('should show gem emoji for A grade', () => {
      render(<LetterGradeDisplay score={92} />);
      expect(screen.getByText('💎')).toBeInTheDocument();
    });

    it('should show star emoji for A- grade', () => {
      render(<LetterGradeDisplay score={87} />);
      expect(screen.getByText('🌟')).toBeInTheDocument();
    });

    it('should show thumbs up emoji for B+ grade', () => {
      render(<LetterGradeDisplay score={82} />);
      expect(screen.getByText('👍')).toBeInTheDocument();
    });

    it('should show checkmark emoji for B grade', () => {
      render(<LetterGradeDisplay score={77} />);
      expect(screen.getByText('✅')).toBeInTheDocument();
    });

    it('should show okay emoji for B- grade', () => {
      render(<LetterGradeDisplay score={72} />);
      expect(screen.getByText('👌')).toBeInTheDocument();
    });

    it('should show thinking emoji for C+ grade', () => {
      render(<LetterGradeDisplay score={67} />);
      expect(screen.getByText('🤔')).toBeInTheDocument();
    });

    it('should show neutral emoji for C grade', () => {
      render(<LetterGradeDisplay score={62} />);
      expect(screen.getByText('😐')).toBeInTheDocument();
    });

    it('should show warning emoji for D grade', () => {
      render(<LetterGradeDisplay score={55} />);
      expect(screen.getByText('⚠️')).toBeInTheDocument();
    });

    it('should show alert emoji for F grade', () => {
      render(<LetterGradeDisplay score={35} />);
      expect(screen.getByText('🚨')).toBeInTheDocument();
    });
  });

  describe('Color Styling', () => {
    it('should apply green color for A+ grade', () => {
      const { container } = render(<LetterGradeDisplay score={98} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-green-400');
    });

    it('should apply green color for A grade', () => {
      const { container } = render(<LetterGradeDisplay score={92} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-green-400');
    });

    it('should apply green color for A- grade', () => {
      const { container } = render(<LetterGradeDisplay score={87} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-green-400');
    });

    it('should apply yellow color for B grades', () => {
      const { container } = render(<LetterGradeDisplay score={77} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-yellow-400');
    });

    it('should apply orange color for C grades', () => {
      const { container } = render(<LetterGradeDisplay score={62} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-orange-400');
    });

    it('should apply red color for D grade', () => {
      const { container } = render(<LetterGradeDisplay score={55} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-red-400');
    });

    it('should apply red color for F grade', () => {
      const { container } = render(<LetterGradeDisplay score={35} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-red-400');
    });
  });

  describe('Visual Structure', () => {
    it('should render emoji and grade together', () => {
      render(<LetterGradeDisplay score={92} />);
      expect(screen.getByText('💎')).toBeInTheDocument();
      expect(screen.getByText(/^A$/)).toBeInTheDocument();
    });

    it('should have responsive text sizing', () => {
      const { container } = render(<LetterGradeDisplay score={92} />);
      const gradeElement = container.querySelector('[data-testid="letter-grade"]');
      expect(gradeElement).toHaveClass('text-3xl', 'md:text-4xl');
    });

    it('should display emoji with responsive sizing', () => {
      const { container } = render(<LetterGradeDisplay score={92} />);
      const emojiElement = container.querySelector('[data-testid="grade-emoji"]');
      expect(emojiElement).toHaveClass('text-2xl', 'md:text-3xl');
    });

    it('should center align content', () => {
      const { container } = render(<LetterGradeDisplay score={92} />);
      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('flex', 'items-center', 'justify-center', 'gap-2');
    });
  });

  describe('Props Validation', () => {
    it('should handle missing score prop gracefully', () => {
      render(<LetterGradeDisplay />);
      expect(screen.getByText(/^F$/)).toBeInTheDocument();
      expect(screen.getByText('🚨')).toBeInTheDocument();
    });

    it('should handle negative score as F', () => {
      render(<LetterGradeDisplay score={-10} />);
      expect(screen.getByText(/^F$/)).toBeInTheDocument();
    });

    it('should handle score over 100 as A+', () => {
      render(<LetterGradeDisplay score={150} />);
      expect(screen.getByText('A+')).toBeInTheDocument();
    });
  });
});
