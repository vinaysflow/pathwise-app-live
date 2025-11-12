/**
 * AwardsInput Component Tests (TDD - RED phase)
 *
 * Testing holistic admissions feature: Awards & Honors
 * Similar structure to ActivitiesInput but for academic/competition recognition
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AwardsInput from '../AwardsInput';

describe('AwardsInput - TDD Holistic Admissions Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.confirm
    global.confirm = vi.fn(() => true);
  });

  it('should render with alpha design (glass morphism, gradients)', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Should have "Add Award" button
    expect(screen.getByText(/add award/i)).toBeInTheDocument();
  });

  it('should show empty state when no awards', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Should have motivational empty state
    expect(screen.getByText(/add your awards/i)).toBeInTheDocument();
  });

  it('should allow adding a new award', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    const addButton = screen.getByText(/add award/i);
    fireEvent.click(addButton);

    // Should show input fields
    expect(screen.getByPlaceholderText(/national merit/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/scholarship corporation/i)).toBeInTheDocument();
  });

  it('should have award categories (Academic, Competition, Service, Leadership)', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    fireEvent.click(screen.getByText(/add award/i));

    // Should have category options
    expect(screen.getByText(/academic/i)).toBeInTheDocument();
    expect(screen.getByText(/competition/i)).toBeInTheDocument();
    expect(screen.getByText(/service/i)).toBeInTheDocument();
    expect(screen.getByText(/leadership/i)).toBeInTheDocument();
  });

  it('should have award levels (International, National, State, Regional, School)', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    fireEvent.click(screen.getByText(/add award/i));

    // Should have level options
    expect(screen.getByText(/international/i)).toBeInTheDocument();
    expect(screen.getByText(/national/i)).toBeInTheDocument();
    expect(screen.getByText(/state/i)).toBeInTheDocument();
  });

  it('should save award when all required fields filled', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    fireEvent.click(screen.getByText(/add award/i));

    // Fill in fields
    const nameInput = screen.getByPlaceholderText(/national merit/i);
    const orgInput = screen.getByPlaceholderText(/scholarship corporation/i);

    fireEvent.change(nameInput, {
      target: { value: 'National Merit Finalist' }
    });
    fireEvent.change(orgInput, {
      target: { value: 'National Merit Scholarship Corporation' }
    });

    // Select category - use getAllByText since there are multiple "Academic" texts
    const academicButtons = screen.getAllByText(/academic/i);
    fireEvent.click(academicButtons[0]);

    // Select level - use getAllByText since there are multiple "National" texts
    const nationalButtons = screen.getAllByText(/national/i);
    fireEvent.click(nationalButtons[0]);

    // Save
    fireEvent.click(screen.getByText(/save award/i));

    // Should call onChange with new award
    expect(mockOnChange).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'National Merit Finalist',
          organization: 'National Merit Scholarship Corporation',
          category: 'academic',
          level: 'national'
        })
      ])
    );
  });

  it('should allow editing existing awards', () => {
    const mockOnChange = vi.fn();
    const existingAwards = [
      {
        id: '1',
        name: 'Science Fair Winner',
        organization: 'State Science Fair',
        category: 'competition',
        level: 'state',
        year: '2024'
      }
    ];

    render(<AwardsInput awards={existingAwards} onChange={mockOnChange} />);

    // Should show existing award
    expect(screen.getByText(/science fair winner/i)).toBeInTheDocument();

    // Click edit
    const editButton = screen.getByLabelText(/edit award/i);
    fireEvent.click(editButton);

    // Should show edit form
    expect(screen.getByDisplayValue(/science fair winner/i)).toBeInTheDocument();
  });

  it('should allow deleting awards', () => {
    const mockOnChange = vi.fn();
    const existingAwards = [
      {
        id: '1',
        name: 'Test Award',
        organization: 'Test Org',
        category: 'academic',
        level: 'school',
        year: '2024'
      }
    ];

    render(<AwardsInput awards={existingAwards} onChange={mockOnChange} />);

    // Click delete
    const deleteButton = screen.getByLabelText(/delete award/i);
    fireEvent.click(deleteButton);

    // Should call onChange with empty array
    expect(mockOnChange).toHaveBeenCalledWith([]);
  });

  it('should calculate prestige score (higher for International/National)', () => {
    const mockOnChange = vi.fn();
    const awards = [
      {
        id: '1',
        name: 'International Math Olympiad Gold',
        organization: 'IMO',
        category: 'competition',
        level: 'international',
        year: '2024'
      },
      {
        id: '2',
        name: 'School Honor Roll',
        organization: 'High School',
        category: 'academic',
        level: 'school',
        year: '2024'
      }
    ];

    render(<AwardsInput awards={awards} onChange={mockOnChange} />);

    // Should show prestige indicator (International > School)
    expect(screen.getByText(/🏆/)).toBeInTheDocument(); // Gold badge for international
  });

  it('should have year/date field for each award', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    fireEvent.click(screen.getByText(/add award/i));

    // Should have year field
    expect(screen.getByPlaceholderText(/2024/i)).toBeInTheDocument();
  });

  it('should show awards count badge', () => {
    const mockOnChange = vi.fn();
    const awards = [
      { id: '1', name: 'Award 1', organization: 'Org', category: 'academic', level: 'state', year: '2024' },
      { id: '2', name: 'Award 2', organization: 'Org', category: 'competition', level: 'national', year: '2023' },
      { id: '3', name: 'Award 3', organization: 'Org', category: 'service', level: 'regional', year: '2024' }
    ];

    render(<AwardsInput awards={awards} onChange={mockOnChange} />);

    // Should show count (e.g., "3 Awards")
    expect(screen.getByText(/3.*award/i)).toBeInTheDocument();
  });

  it('should validate required fields', () => {
    const mockOnChange = vi.fn();
    render(<AwardsInput awards={[]} onChange={mockOnChange} />);

    // Click "Add Award"
    fireEvent.click(screen.getByText(/add award/i));

    // Try to save without filling fields
    fireEvent.click(screen.getByText(/save award/i));

    // Should show validation error
    expect(screen.getByText(/fill in all required/i)).toBeInTheDocument();

    // Should NOT call onChange
    expect(mockOnChange).not.toHaveBeenCalled();
  });
});
