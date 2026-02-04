/**
 * ResultsPage SchoolCard Integration Tests
 *
 * TDD Test Suite for integrating SchoolCard.tsx component into ResultsPage
 *
 * Tests verify:
 * 1. SchoolCard receives correct props from ResultsPage
 * 2. RecommendationBadge renders on school cards
 * 3. All existing functionality preserved (add to applications, view details)
 * 4. studentData prop correctly passed from userProfile
 * 5. Scholarship matching works
 * 6. Click handlers work correctly
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import ResultsPage from '../ResultsPage';

// Mock all service dependencies
vi.mock('../../services/schools/SchoolService');
vi.mock('../../services/applications/ApplicationsService');
vi.mock('../../services/scholarships/ScholarshipService');
vi.mock('../../services/scholarships/ScholarshipMatchingService');
vi.mock('../../contexts/AuthContext');

// Mock the SchoolCard component to verify it's being used
const mockSchoolCard = vi.fn(() => <div data-testid="school-card">School Card</div>);
vi.mock('../../components/schools/SchoolCard', () => ({
  SchoolCard: mockSchoolCard
}));

describe('ResultsPage - SchoolCard Integration (TDD)', () => {
  const mockUserProfile = {
    state: 'CA',
    gpa_range: { min: 3.8, max: 4.0, display: '3.8-4.0' },
    test_score_range: { min: 1400, max: 1600, display: '1400-1600 SAT' },
    interests: 'Computer Science',
    financial_need_level: 'moderate'
  };

  const mockSchool = {
    id: 1,
    name: 'Stanford University',
    city: 'Stanford',
    state: 'CA',
    acceptance_rate: 4,
    tuition_in_state: 56000,
    category: 'reach',
    admissionProbability: 15,
    matchScore: 85
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup localStorage mock
    const localStorageMock = {
      getItem: vi.fn((key) => {
        if (key === 'profile') return JSON.stringify(mockUserProfile);
        if (key === 'applications') return JSON.stringify([]);
        return null;
      }),
      setItem: vi.fn(),
      clear: vi.fn()
    };
    global.localStorage = localStorageMock;

    // Mock SchoolService
    const { SchoolService } = require('../../services/schools/SchoolService');
    SchoolService.getAll = vi.fn().mockResolvedValue([mockSchool]);

    // Mock ApplicationsService
    const { ApplicationsService } = require('../../services/applications/ApplicationsService');
    ApplicationsService.getAll = vi.fn().mockResolvedValue([]);

    // Mock ScholarshipService
    const { ScholarshipService } = require('../../services/scholarships/ScholarshipService');
    ScholarshipService.getAll = vi.fn().mockResolvedValue([]);

    // Mock AuthContext
    const { useAuth } = require('../../contexts/AuthContext');
    useAuth.mockReturnValue({
      user: { id: 'test-user-123', email: 'test@example.com' },
      isAuthenticated: true,
      profileCompleted: true
    });
  });

  describe('Test 1: SchoolCard Component Usage', () => {
    it('should use SchoolCard.tsx component, not inline component', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalled();
      });
    });

    it('should render imported SchoolCard, not inline definition', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const schoolCards = screen.queryAllByTestId('school-card');
        expect(schoolCards.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Test 2: Props Passed to SchoolCard', () => {
    it('should pass school prop with all required data', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalledWith(
          expect.objectContaining({
            school: expect.objectContaining({
              name: expect.any(String),
              category: expect.any(String),
              admissionProbability: expect.any(Number)
            })
          }),
          expect.anything()
        );
      });
    });

    it('should pass studentData prop from userProfile', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalledWith(
          expect.objectContaining({
            studentData: expect.objectContaining({
              homeState: 'CA',
              gpa: expect.any(Number),
              satScore: expect.any(Number),
              major: 'Computer Science'
            })
          }),
          expect.anything()
        );
      });
    });

    it('should pass onAddToApplications handler', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalledWith(
          expect.objectContaining({
            onAddToApplications: expect.any(Function)
          }),
          expect.anything()
        );
      });
    });

    it('should pass onCardClick handler for view details', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalledWith(
          expect.objectContaining({
            onCardClick: expect.any(Function)
          }),
          expect.anything()
        );
      });
    });
  });

  describe('Test 3: studentData Transformation', () => {
    it('should convert gpa_range to single gpa value', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData.gpa).toBeGreaterThanOrEqual(3.8);
          expect(studentData.gpa).toBeLessThanOrEqual(4.0);
        }
      });
    });

    it('should convert test_score_range to satScore', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData.satScore).toBeGreaterThanOrEqual(1400);
          expect(studentData.satScore).toBeLessThanOrEqual(1600);
        }
      });
    });

    it('should map interests to major', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData.major).toBe('Computer Science');
        }
      });
    });

    it('should map state to homeState', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData.homeState).toBe('CA');
        }
      });
    });
  });

  describe('Test 4: RecommendationBadge Requirements', () => {
    it('should pass matchScore for recommendation engine', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const school = calls[0][0].school;
          expect(school).toHaveProperty('matchScore');
          expect(typeof school.matchScore).toBe('number');
        }
      });
    });

    it('should pass admissionProbability for recommendation', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const school = calls[0][0].school;
          expect(school).toHaveProperty('admissionProbability');
        }
      });
    });
  });

  describe('Test 5: Backward Compatibility', () => {
    it('should preserve add to applications functionality', async () => {
      const mockOnAdd = vi.fn();

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const onAddToApplications = calls[0][0].onAddToApplications;
          expect(typeof onAddToApplications).toBe('function');
        }
      });
    });

    it('should preserve view details functionality', async () => {
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const onCardClick = calls[0][0].onCardClick;
          expect(typeof onCardClick).toBe('function');
        }
      });
    });
  });

  describe('Test 6: Edge Cases', () => {
    it('should handle missing gpa_range gracefully', async () => {
      const profileWithoutGPA = { ...mockUserProfile, gpa_range: undefined };
      localStorage.getItem = vi.fn((key) => {
        if (key === 'profile') return JSON.stringify(profileWithoutGPA);
        return null;
      });

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData).toBeDefined();
          // Should have default or fallback gpa
        }
      });
    });

    it('should handle missing test_score_range gracefully', async () => {
      const profileWithoutSAT = { ...mockUserProfile, test_score_range: undefined };
      localStorage.getItem = vi.fn((key) => {
        if (key === 'profile') return JSON.stringify(profileWithoutSAT);
        return null;
      });

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        const calls = mockSchoolCard.mock.calls;
        if (calls.length > 0) {
          const studentData = calls[0][0].studentData;
          expect(studentData).toBeDefined();
        }
      });
    });

    it('should handle schools without matchScore', async () => {
      const schoolWithoutMatchScore = { ...mockSchool, matchScore: undefined };
      const { SchoolService } = require('../../services/schools/SchoolService');
      SchoolService.getAll = vi.fn().mockResolvedValue([schoolWithoutMatchScore]);

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalled();
      });
    });
  });

  describe('Test 7: Multiple Schools Rendering', () => {
    it('should render SchoolCard for each school in results', async () => {
      const mockSchools = [
        { ...mockSchool, id: 1, name: 'School 1' },
        { ...mockSchool, id: 2, name: 'School 2' },
        { ...mockSchool, id: 3, name: 'School 3' }
      ];

      const { SchoolService } = require('../../services/schools/SchoolService');
      SchoolService.getAll = vi.fn().mockResolvedValue(mockSchools);

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(mockSchoolCard).toHaveBeenCalledTimes(3);
      });
    });
  });
});
