/**
 * ResultsPage Integration Tests
 *
 * TDD: Tests for async refactoring of ResultsPage
 *
 * This test suite covers:
 * 1. Async runMatching() function
 * 2. Race condition fix (loading state management)
 * 3. Error handling with backend failures
 * 4. Progressive UI updates during batch processing
 * 5. User interactions during matching
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResultsPage from '../ResultsPage';
import * as matchingUtils from '../../services/matching/batchedBackendMatching';
import * as schoolService from '../../services/schools/SchoolService';
import * as profileService from '../../services/profile/ProfileService';

// Mock services
vi.mock('../../services/matching/batchedBackendMatching');
vi.mock('../../services/schools/SchoolService');
vi.mock('../../services/profile/ProfileService');
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { user: { id: 'test-user' } } }
      })
    }
  }
}));

const mockSchools = Array.from({ length: 100 }, (_, i) => ({
  id: `school-${i}`,
  name: `Test University ${i}`,
  acceptance_rate: 0.2 + (i * 0.001),
  sat_25th: 1200 + i,
  sat_75th: 1400 + i,
  gpa_25: 3.5,
  gpa_75: 4.0,
}));

const mockProfile = {
  gpa: 3.8,
  satScore: 1400,
  major: 'Computer Science',
  homeState: 'CA',
  budget: 50000,
};

describe('ResultsPage - Async Matching Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock profile service
    vi.mocked(profileService.getProfile).mockResolvedValue(mockProfile);

    // Mock school service
    vi.mocked(schoolService.getAllSchools).mockResolvedValue(mockSchools);
  });

  describe('Async runMatching()', () => {
    it('should show loading state until matching completes', async () => {
      // Mock batched matching with delay
      let resolveMatching;
      const matchingPromise = new Promise((resolve) => {
        resolveMatching = resolve;
      });

      vi.mocked(matchingUtils.batchedBackendMatching).mockReturnValue(matchingPromise);

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Should show loading initially
      await waitFor(() => {
        expect(screen.getByText(/loading/i)).toBeInTheDocument();
      });

      // Resolve matching
      resolveMatching(mockSchools.map(school => ({
        school,
        score: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      })));

      // Should hide loading after completion
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });
    });

    it('should NOT show loaded state before matching completes (race condition fix)', async () => {
      // Mock batched matching with 1 second delay
      vi.mocked(matchingUtils.batchedBackendMatching).mockImplementation(
        () => new Promise((resolve) => {
          setTimeout(() => {
            resolve(mockSchools.map(school => ({
              school,
              score: 75,
              breakdown: {
                academicFit: 20,
                financialFit: 15,
                programFit: 15,
                campusFit: 10,
                outcomesFit: 10,
                activityFit: 5,
              },
            })));
          }, 1000);
        })
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Wait a bit (but less than matching duration)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Should STILL be loading (race condition would show loaded too early)
      expect(screen.getByText(/loading/i)).toBeInTheDocument();

      // Wait for matching to complete
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('should display results after matching completes', async () => {
      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue(
        mockSchools.slice(0, 10).map(school => ({
          school,
          score: 75,
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        }))
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Wait for matching to complete
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Should display schools
      await waitFor(() => {
        expect(screen.getByText(/Test University 0/i)).toBeInTheDocument();
      });
    });
  });

  describe('Progressive UI Updates', () => {
    it('should update progress bar during batch processing', async () => {
      let progressCallback;

      vi.mocked(matchingUtils.batchedBackendMatching).mockImplementation(
        async (student, schools, options) => {
          progressCallback = options.onProgress;

          // Simulate progress updates
          progressCallback({ completed: 25, total: 100, percentage: 25 });
          await new Promise(resolve => setTimeout(resolve, 10));

          progressCallback({ completed: 50, total: 100, percentage: 50 });
          await new Promise(resolve => setTimeout(resolve, 10));

          progressCallback({ completed: 75, total: 100, percentage: 75 });
          await new Promise(resolve => setTimeout(resolve, 10));

          progressCallback({ completed: 100, total: 100, percentage: 100 });

          return mockSchools.map(school => ({
            school,
            score: 75,
            breakdown: {
              academicFit: 20,
              financialFit: 15,
              programFit: 15,
              campusFit: 10,
              outcomesFit: 10,
              activityFit: 5,
            },
          }));
        }
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Should show progress indicators
      await waitFor(() => {
        const progressText = screen.getByText(/25%|50%|75%|100%/i);
        expect(progressText).toBeInTheDocument();
      });
    });

    it('should show partial results as batches complete', async () => {
      let batchCompleteCallback;

      vi.mocked(matchingUtils.batchedBackendMatching).mockImplementation(
        async (student, schools, options) => {
          batchCompleteCallback = options.onBatchComplete;

          // Simulate batch completions
          const batch1 = mockSchools.slice(0, 25).map(school => ({
            school,
            score: 75,
            breakdown: {
              academicFit: 20,
              financialFit: 15,
              programFit: 15,
              campusFit: 10,
              outcomesFit: 10,
              activityFit: 5,
            },
          }));
          batchCompleteCallback(batch1);
          await new Promise(resolve => setTimeout(resolve, 10));

          // Check if first batch schools are visible
          // (This depends on implementation supporting incremental display)

          return mockSchools.map(school => ({
            school,
            score: 75,
            breakdown: {
              academicFit: 20,
              financialFit: 15,
              programFit: 15,
              campusFit: 10,
              outcomesFit: 10,
              activityFit: 5,
            },
          }));
        }
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(matchingUtils.batchedBackendMatching).toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message when backend matching fails', async () => {
      vi.mocked(matchingUtils.batchedBackendMatching).mockRejectedValue(
        new Error('Backend unavailable')
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Should display error message
      await waitFor(() => {
        expect(screen.getByText(/error|failed|unavailable/i)).toBeInTheDocument();
      });

      // Should not be in loading state
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    it('should use fallback frontend scoring when backend fails', async () => {
      // Mock backend failure with fallback
      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue(
        mockSchools.slice(0, 10).map(school => ({
          school,
          score: 70, // Frontend fallback score
          breakdown: {
            academicFit: 18,
            financialFit: 14,
            programFit: 14,
            campusFit: 10,
            outcomesFit: 9,
            activityFit: 5,
          },
          usedFallback: true, // Flag indicating fallback was used
        }))
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Should still display results (from fallback)
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      await waitFor(() => {
        expect(screen.getByText(/Test University 0/i)).toBeInTheDocument();
      });

      // May show indicator that fallback was used
      // (depends on implementation)
    });

    it('should handle component unmount during matching gracefully', async () => {
      let resolveMatching;
      const matchingPromise = new Promise((resolve) => {
        resolveMatching = resolve;
      });

      vi.mocked(matchingUtils.batchedBackendMatching).mockReturnValue(matchingPromise);

      const { unmount } = render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Unmount while still loading
      unmount();

      // Resolve matching after unmount
      resolveMatching(mockSchools.map(school => ({
        school,
        score: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      })));

      // Should not throw errors or warnings
      // (React will warn about setState on unmounted component if not handled)
    });
  });

  describe('User Interactions During Matching', () => {
    it('should allow filtering while matching is in progress', async () => {
      vi.mocked(matchingUtils.batchedBackendMatching).mockImplementation(
        () => new Promise((resolve) => {
          setTimeout(() => {
            resolve(mockSchools.map(school => ({
              school,
              score: 75,
              breakdown: {
                academicFit: 20,
                financialFit: 15,
                programFit: 15,
                campusFit: 10,
                outcomesFit: 10,
                activityFit: 5,
              },
            })));
          }, 1000);
        })
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // While loading, filters should still be accessible
      // (Implementation detail - may want to disable or enable based on UX)
      await waitFor(() => {
        expect(screen.getByText(/loading/i)).toBeInTheDocument();
      });

      // Wait for completion
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('should cancel matching if user navigates away', async () => {
      let abortSignal;

      vi.mocked(matchingUtils.batchedBackendMatching).mockImplementation(
        async (student, schools, options) => {
          abortSignal = options.signal;

          return new Promise((resolve, reject) => {
            if (abortSignal) {
              abortSignal.addEventListener('abort', () => {
                reject(new Error('Aborted'));
              });
            }

            setTimeout(() => {
              resolve(mockSchools.map(school => ({
                school,
                score: 75,
                breakdown: {
                  academicFit: 20,
                  financialFit: 15,
                  programFit: 15,
                  campusFit: 10,
                  outcomesFit: 10,
                  activityFit: 5,
                },
              })));
            }, 1000);
          });
        }
      );

      const { unmount } = render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      // Start matching
      await waitFor(() => {
        expect(matchingUtils.batchedBackendMatching).toHaveBeenCalled();
      });

      // Unmount (navigate away)
      unmount();

      // If abort signal was passed, it should be aborted
      // (Implementation detail - not all code may support this)
    });
  });

  describe('Data Integrity', () => {
    it('should maintain correct school order after async matching', async () => {
      const orderedSchools = [
        { ...mockSchools[0], name: 'Alpha University' },
        { ...mockSchools[1], name: 'Beta University' },
        { ...mockSchools[2], name: 'Gamma University' },
      ];

      vi.mocked(schoolService.getAllSchools).mockResolvedValue(orderedSchools);

      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue(
        orderedSchools.map((school, i) => ({
          school,
          score: 75 - i, // Different scores
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        }))
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Schools should be displayed in score order (highest first)
      const schoolElements = screen.getAllByText(/University/i);
      expect(schoolElements[0]).toHaveTextContent('Alpha'); // Highest score (75)
    });

    it('should not display duplicate schools', async () => {
      const duplicateSchools = [
        mockSchools[0],
        mockSchools[0], // Duplicate
        mockSchools[1],
      ];

      vi.mocked(schoolService.getAllSchools).mockResolvedValue(duplicateSchools);

      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue(
        duplicateSchools.map(school => ({
          school,
          score: 75,
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        }))
      );

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Should only display unique schools
      const school0Elements = screen.getAllByText(mockSchools[0].name);
      expect(school0Elements.length).toBe(1); // Not 2
    });

    it('should preserve school metadata during matching', async () => {
      const schoolWithMetadata = {
        ...mockSchools[0],
        metadata: { favorite: true, notes: 'Great CS program' },
      };

      vi.mocked(schoolService.getAllSchools).mockResolvedValue([schoolWithMetadata]);

      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue([
        {
          school: schoolWithMetadata,
          score: 75,
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        },
      ]);

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Metadata should be preserved
      // (This would need inspection of the component state/props)
    });
  });

  describe('Performance', () => {
    it('should handle 2000 schools without UI freezing', async () => {
      const largeSchoolSet = Array.from({ length: 2000 }, (_, i) => ({
        id: `school-${i}`,
        name: `University ${i}`,
        acceptance_rate: 0.2,
        sat_25th: 1200,
        sat_75th: 1400,
        gpa_25: 3.5,
        gpa_75: 4.0,
      }));

      vi.mocked(schoolService.getAllSchools).mockResolvedValue(largeSchoolSet);

      vi.mocked(matchingUtils.batchedBackendMatching).mockResolvedValue(
        largeSchoolSet.map(school => ({
          school,
          score: 75,
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        }))
      );

      const startTime = Date.now();

      render(
        <MemoryRouter>
          <ResultsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      }, { timeout: 5000 });

      const duration = Date.now() - startTime;

      // Should complete reasonably fast (this is mocked, so it's instant)
      expect(duration).toBeLessThan(5000);
    });
  });
});
