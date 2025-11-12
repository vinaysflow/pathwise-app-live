/**
 * ActivitiesInput Component Tests
 *
 * TDD: Tests for extracurricular activities input with gamification
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ActivitiesInput from '../ActivitiesInput';

describe('ActivitiesInput Component', () => {
  it('renders add activity button', () => {
    const mockOnChange = vi.fn();
    render(<ActivitiesInput activities={[]} onChange={mockOnChange} />);

    expect(screen.getByText(/add activity/i)).toBeInTheDocument();
  });

  it('shows activity form when add button clicked', () => {
    const mockOnChange = vi.fn();
    render(<ActivitiesInput activities={[]} onChange={mockOnChange} />);

    const addButton = screen.getByText(/add activity/i);
    fireEvent.click(addButton);

    expect(screen.getByPlaceholderText(/robotics club/i)).toBeInTheDocument();
  });

  it('displays existing activities as cards', () => {
    const activities = [
      {
        name: 'Robotics Club',
        role: 'Captain',
        hours_per_week: 10,
        weeks_per_year: 40,
        years: 3
      }
    ];
    const mockOnChange = vi.fn();

    render(<ActivitiesInput activities={activities} onChange={mockOnChange} />);

    expect(screen.getByText('Robotics Club')).toBeInTheDocument();
    expect(screen.getByText(/captain/i)).toBeInTheDocument();
  });

  it('shows profile strength indicator', () => {
    const mockOnChange = vi.fn();
    render(<ActivitiesInput activities={[]} onChange={mockOnChange} />);

    // Should show profile strength heading
    expect(screen.getByRole('heading', { name: /profile strength/i })).toBeInTheDocument();
    // Should show percentage
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('calculates profile strength based on activities', () => {
    const activities = [
      { name: 'Activity 1', hours_per_week: 10, weeks_per_year: 40, years: 3, role: 'Leader' },
      { name: 'Activity 2', hours_per_week: 5, weeks_per_year: 30, years: 2, role: 'Member' }
    ];
    const mockOnChange = vi.fn();

    const { rerender } = render(<ActivitiesInput activities={[]} onChange={mockOnChange} />);

    // Initially 0%
    expect(screen.getByText('0%')).toBeInTheDocument();

    // With activities, should increase
    rerender(<ActivitiesInput activities={activities} onChange={mockOnChange} />);

    // Should show higher percentage (not 0%)
    const percentageText = screen.queryByText('0%');
    expect(percentageText).not.toBeInTheDocument();
  });

  it('allows adding multiple activities', () => {
    const mockOnChange = vi.fn();
    render(<ActivitiesInput activities={[]} onChange={mockOnChange} />);

    // Add first activity
    const addButton = screen.getByText(/add activity/i);
    fireEvent.click(addButton);

    const nameInput = screen.getByPlaceholderText(/robotics club/i);
    fireEvent.change(nameInput, { target: { value: 'Chess Club' } });

    const saveButton = screen.getByText(/save/i);
    fireEvent.click(saveButton);

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('shows gamification badges for strong profiles', () => {
    const strongActivities = [
      { name: 'Student Government', role: 'President', hours_per_week: 15, years: 3 },
      { name: 'Varsity Sports', role: 'Captain', hours_per_week: 20, years: 4 },
      { name: 'Debate Team', role: 'Captain', hours_per_week: 10, years: 3 }
    ];
    const mockOnChange = vi.fn();

    render(<ActivitiesInput activities={strongActivities} onChange={mockOnChange} />);

    // Should show achievement badge/emoji
    expect(screen.getByText(/🏆|⭐|💪/)).toBeInTheDocument();
  });
});
