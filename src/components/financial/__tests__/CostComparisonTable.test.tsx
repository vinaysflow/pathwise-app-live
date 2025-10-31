/**
 * CostComparisonTable Component Tests
 *
 * Tests for the cost comparison table display component
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CostComparisonTable } from '../CostComparisonTable';
import type { SchoolCost, FamilyProfile, StudentProfile } from '../types/Financial.types';

describe('CostComparisonTable', () => {
  const mockSchools: SchoolCost[] = [
    {
      name: 'State University',
      tuition: 15000
    },
    {
      name: 'Private College',
      tuition: 50000
    },
    {
      name: 'Community College',
      tuition: 8000
    },
    {
      name: 'Elite University',
      tuition: 60000
    }
  ];

  const mockFamilyProfile: FamilyProfile = {
    income: 80000,
    size: 4,
    assets: 50000,
    numInCollege: 1
  };

  const mockStudentProfile: StudentProfile = {
    gpa: 3.7,
    sat: 1350
  };

  describe('Rendering', () => {
    it('renders table header with correct columns', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(screen.getByText('School')).toBeInTheDocument();
      expect(screen.getByText('Sticker Price')).toBeInTheDocument();
      expect(screen.getByText('Your EFC')).toBeInTheDocument();
      expect(screen.getByText('Net Price')).toBeInTheDocument();
      expect(screen.getByText('4-Year Total')).toBeInTheDocument();
    });

    it('renders section title', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(screen.getByText('💰 Cost Comparison')).toBeInTheDocument();
    });

    it('renders all schools in table', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(screen.getByText('State University')).toBeInTheDocument();
      expect(screen.getByText('Private College')).toBeInTheDocument();
      expect(screen.getByText('Community College')).toBeInTheDocument();
      expect(screen.getByText('Elite University')).toBeInTheDocument();
    });

    it('renders explanatory note', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(
        screen.getByText(/EFC = Expected Family Contribution/)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Net Price = What you actually pay/)
      ).toBeInTheDocument();
    });
  });

  describe('Sorting', () => {
    it('sorts schools by net price (lowest first)', () => {
      const { container } = render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      const rows = container.querySelectorAll('tbody tr');
      const firstSchoolName = rows[0].querySelector('td')?.textContent;

      // Community College should be first (lowest tuition = lowest net price)
      expect(firstSchoolName).toContain('Community College');
    });

    it('places highest net price schools last', () => {
      const { container } = render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      const rows = container.querySelectorAll('tbody tr');
      const lastSchoolName = rows[rows.length - 1].querySelector('td')?.textContent;

      // Elite University should be last (highest tuition)
      expect(lastSchoolName).toContain('Elite University');
    });
  });

  describe('Best Value Highlighting', () => {
    it('highlights top 3 schools as "Best Value" by default', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      const bestValueBadges = screen.getAllByText('💰 Best Value');

      expect(bestValueBadges).toHaveLength(3);
    });

    it('respects highlightTopCount prop', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
          highlightTopCount={2}
        />
      );

      const bestValueBadges = screen.getAllByText('💰 Best Value');

      expect(bestValueBadges).toHaveLength(2);
    });

    it('highlights fewer schools if highlightTopCount exceeds school count', () => {
      render(
        <CostComparisonTable
          schools={[mockSchools[0], mockSchools[1]]}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
          highlightTopCount={5}
        />
      );

      const bestValueBadges = screen.getAllByText('💰 Best Value');

      // Should only highlight 2 schools (all available)
      expect(bestValueBadges).toHaveLength(2);
    });

    it('does not highlight any schools when highlightTopCount is 0', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
          highlightTopCount={0}
        />
      );

      const bestValueBadges = screen.queryAllByText('💰 Best Value');

      expect(bestValueBadges).toHaveLength(0);
    });
  });

  describe('Financial Data Display', () => {
    it('displays sticker price for all schools', () => {
      const { container } = render(
        <CostComparisonTable
          schools={[mockSchools[0]]} // State University, $15k tuition
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      // Sticker price = tuition + $15k expenses = $30k
      expect(container.textContent).toContain('$30,000');
    });

    it('displays EFC for all schools', () => {
      render(
        <CostComparisonTable
          schools={[mockSchools[0]]}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      // EFC should be calculated and displayed
      // For income $80k, family size 4, assets $50k
      // Should be around $8,360
      expect(screen.getByText(/\$8,360/)).toBeInTheDocument();
    });

    it('displays net price for all schools', () => {
      const { container } = render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      const rows = container.querySelectorAll('tbody tr');

      // All rows should have net price displayed
      expect(rows.length).toBe(4);
      rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        const netPriceCell = cells[3]; // 4th column
        expect(netPriceCell.textContent).toMatch(/\$/);
      });
    });

    it('displays 4-year total for all schools', () => {
      const { container } = render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      const rows = container.querySelectorAll('tbody tr');

      // All rows should have 4-year total displayed
      rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        const fourYearCell = cells[4]; // 5th column
        expect(fourYearCell.textContent).toMatch(/\$/);
      });
    });

    it('formats currency with commas', () => {
      render(
        <CostComparisonTable
          schools={mockSchools}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      // Should format large numbers with commas (e.g., $50,000)
      const formattedNumbers = screen.getAllByText(/\$[0-9]{1,3}(,[0-9]{3})*/);
      expect(formattedNumbers.length).toBeGreaterThan(0);
    });
  });

  describe('4-Year Cost Calculation', () => {
    it('applies default 3% annual increase rate', () => {
      const singleSchool: SchoolCost[] = [
        {
          name: 'Test University',
          tuition: 20000
        }
      ];

      const lowIncomeFamily: FamilyProfile = {
        income: 30000,
        size: 4,
        assets: 0,
        numInCollege: 1
      };

      const { container } = render(
        <CostComparisonTable
          schools={singleSchool}
          studentProfile={mockStudentProfile}
          familyProfile={lowIncomeFamily}
        />
      );

      // With 3% annual increase:
      // Year 1: netPrice
      // Year 2: netPrice * 1.03
      // Year 3: netPrice * 1.03^2
      // Year 4: netPrice * 1.03^3
      // Total = netPrice * (1 + 1.03 + 1.03^2 + 1.03^3) ≈ netPrice * 4.184

      const rows = container.querySelectorAll('tbody tr');
      const cells = rows[0].querySelectorAll('td');
      const netPriceText = cells[3].textContent || '';
      const fourYearText = cells[4].textContent || '';

      const netPrice = parseInt(netPriceText.replace(/[^0-9]/g, ''));
      const fourYear = parseInt(fourYearText.replace(/[^0-9]/g, ''));

      // 4-year should be approximately 4.184 times net price
      const expectedFourYear = netPrice * 4.184;
      expect(fourYear).toBeGreaterThan(expectedFourYear * 0.95); // Within 5%
      expect(fourYear).toBeLessThan(expectedFourYear * 1.05);
    });

    it('respects custom annualIncreaseRate', () => {
      const singleSchool: SchoolCost[] = [
        {
          name: 'Test University',
          tuition: 20000
        }
      ];

      const lowIncomeFamily: FamilyProfile = {
        income: 30000,
        size: 4,
        assets: 0,
        numInCollege: 1
      };

      const { container } = render(
        <CostComparisonTable
          schools={singleSchool}
          studentProfile={mockStudentProfile}
          familyProfile={lowIncomeFamily}
          annualIncreaseRate={0.05} // 5% increase
        />
      );

      // With 5% annual increase:
      // Total = netPrice * (1 + 1.05 + 1.05^2 + 1.05^3) ≈ netPrice * 4.310

      const rows = container.querySelectorAll('tbody tr');
      const cells = rows[0].querySelectorAll('td');
      const netPriceText = cells[3].textContent || '';
      const fourYearText = cells[4].textContent || '';

      const netPrice = parseInt(netPriceText.replace(/[^0-9]/g, ''));
      const fourYear = parseInt(fourYearText.replace(/[^0-9]/g, ''));

      // 4-year should be approximately 4.310 times net price
      const expectedFourYear = netPrice * 4.310;
      expect(fourYear).toBeGreaterThan(expectedFourYear * 0.95);
      expect(fourYear).toBeLessThan(expectedFourYear * 1.05);
    });

    it('handles zero annual increase rate', () => {
      const singleSchool: SchoolCost[] = [
        {
          name: 'Test University',
          tuition: 20000
        }
      ];

      const { container } = render(
        <CostComparisonTable
          schools={singleSchool}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
          annualIncreaseRate={0}
        />
      );

      const rows = container.querySelectorAll('tbody tr');
      const cells = rows[0].querySelectorAll('td');
      const netPriceText = cells[3].textContent || '';
      const fourYearText = cells[4].textContent || '';

      const netPrice = parseInt(netPriceText.replace(/[^0-9]/g, ''));
      const fourYear = parseInt(fourYearText.replace(/[^0-9]/g, ''));

      // 4-year should be exactly 4 times net price
      expect(fourYear).toBe(netPrice * 4);
    });
  });

  describe('Merit Aid Impact', () => {
    it('shows lower net price for high-achieving students', () => {
      const highAchiever: StudentProfile = {
        gpa: 3.9,
        sat: 1500
      };

      const averageStudent: StudentProfile = {
        gpa: 3.2,
        sat: 1100
      };

      const school: SchoolCost[] = [mockSchools[1]]; // Private College

      const { container: highContainer } = render(
        <CostComparisonTable
          schools={school}
          studentProfile={highAchiever}
          familyProfile={mockFamilyProfile}
        />
      );

      const { container: avgContainer } = render(
        <CostComparisonTable
          schools={school}
          studentProfile={averageStudent}
          familyProfile={mockFamilyProfile}
        />
      );

      const highRows = highContainer.querySelectorAll('tbody tr');
      const avgRows = avgContainer.querySelectorAll('tbody tr');

      const highNetPrice = highRows[0].querySelectorAll('td')[3].textContent || '';
      const avgNetPrice = avgRows[0].querySelectorAll('td')[3].textContent || '';

      const highPrice = parseInt(highNetPrice.replace(/[^0-9]/g, ''));
      const avgPrice = parseInt(avgNetPrice.replace(/[^0-9]/g, ''));

      // High achiever should have lower net price due to merit aid
      expect(highPrice).toBeLessThan(avgPrice);
    });
  });

  describe('Edge Cases', () => {
    it('handles single school', () => {
      render(
        <CostComparisonTable
          schools={[mockSchools[0]]}
          studentProfile={mockStudentProfile}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(screen.getByText('State University')).toBeInTheDocument();
      expect(screen.getByText('💰 Best Value')).toBeInTheDocument();
    });

    it('handles empty student profile', () => {
      const minimalStudent: StudentProfile = {
        gpa: 0
      };

      const { container } = render(
        <CostComparisonTable
          schools={[mockSchools[0]]}
          studentProfile={minimalStudent}
          familyProfile={mockFamilyProfile}
        />
      );

      expect(container.textContent).toContain('State University');
    });

    it('handles minimal family profile', () => {
      const minimalFamily: FamilyProfile = {
        income: 50000,
        size: 3
      };

      const { container } = render(
        <CostComparisonTable
          schools={[mockSchools[0]]}
          studentProfile={mockStudentProfile}
          familyProfile={minimalFamily}
        />
      );

      expect(container.textContent).toContain('State University');
    });
  });
});
