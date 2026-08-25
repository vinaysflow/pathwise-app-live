/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import UnderclassmenExplorePage from '../UnderclassmenExplorePage';

const storageMocks = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn(),
}));

const matchingMocks = vi.hoisted(() => ({
  findSchoolsByCriteria: vi.fn(),
}));

const goalServiceMocks = vi.hoisted(() => ({
  getGoals: vi.fn(),
}));

vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: storageMocks.load,
    save: storageMocks.save,
  },
}));

vi.mock('../../services/matching/EnhancedMatchingService', () => ({
  EnhancedMatchingService: {
    findSchoolsByCriteria: matchingMocks.findSchoolsByCriteria,
  },
}));

vi.mock('../../services/goals/GoalService', () => ({
  GoalService: {
    getGoals: goalServiceMocks.getGoals,
  },
}));

vi.mock('../../components/schools/SchoolCard', () => ({
  SchoolCard: ({ school }: { school: { name: string } }) => (
    <div>SchoolCard {school.name}</div>
  ),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user-123' } }),
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          then: vi.fn((cb: any) => { cb({ error: null }); return { catch: vi.fn() }; }),
        })),
      })),
      upsert: vi.fn(() => ({
        then: vi.fn((cb: any) => { cb({ error: null }); return { catch: vi.fn() }; }),
      })),
    })),
  },
}));

const renderPage = () =>
  render(
    <BrowserRouter>
      <UnderclassmenExplorePage />
    </BrowserRouter>
  );

describe('UnderclassmenExplorePage Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    matchingMocks.findSchoolsByCriteria.mockResolvedValue([]);
    goalServiceMocks.getGoals.mockResolvedValue([]);
  });

  it('should render welcome view when no exploration or goals', async () => {
    storageMocks.load.mockImplementation((key: string) => {
      if (key === 'profile') {
        return { grade: '9th', residency_country: 'US' };
      }
      if (key === 'exploration_profile') return null;
      if (key === 'goals') return [];
      return null;
    });

    renderPage();
    expect(await screen.findByText(/Let's Find Your Path/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Start Exploring/i })
    ).toBeInTheDocument();
  });

  it('should render exploration view when exploration profile exists', async () => {
    storageMocks.load.mockImplementation((key: string) => {
      if (key === 'profile') {
        return {
          grade: '9th',
          residency_country: 'US',
          explorationProfile: {
            academicInterests: ['science'],
            campusEnvironment: 'urban',
            campusSize: 'large',
          },
        };
      }
      if (key === 'exploration_profile') return null;
      if (key === 'goals') return [];
      return null;
    });

    matchingMocks.findSchoolsByCriteria.mockResolvedValue([
      { id: 'school-1', name: 'Science College' },
    ]);

    renderPage();
    expect(await screen.findByText(/Schools That Match Your Interests/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Exploration Profile/i)).toBeInTheDocument();
    expect(await screen.findByText(/SchoolCard Science College/i)).toBeInTheDocument();
  });

  it('should render goal-based view when goals exist', async () => {
    storageMocks.load.mockImplementation((key: string) => {
      if (key === 'profile') {
        return { grade: '10th', residency_country: 'US' };
      }
      if (key === 'exploration_profile') return null;
      return null;
    });

    goalServiceMocks.getGoals.mockResolvedValue([
      {
        id: 'goal-1',
        targetSchoolName: 'Goal University',
        targetMajor: 'Biology',
        priority: 'dream',
        progress: { completionPercentage: 45 },
        actionPlan: { items: [{ task: 'Draft essay', completed: false }] },
      },
    ]);

    renderPage();
    expect(await screen.findByText(/Your Goal Dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Goal University/i)).toBeInTheDocument();
    expect(screen.getByText(/Next Step/i)).toBeInTheDocument();
  });
});
