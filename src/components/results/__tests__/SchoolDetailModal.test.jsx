/**
 * SchoolDetailModal Vid Wiring Tests
 *
 * 1. vidEnabled=false → "Ask Vid" button NOT in DOM
 * 2. vidEnabled=true → "Ask Vid" button IS in DOM
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

// ── Module mocks ──

vi.mock('../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../ui/Modal', () => ({
  default: ({ children, isOpen }) => isOpen ? <div data-testid="modal">{children}</div> : null,
}));

vi.mock('../../../services/scholarships/ScholarshipMatchingService', () => ({
  ScholarshipMatchingService: {
    matchScholarshipsToStudent: () => ({ directMatches: [], relatedMatches: [], longShots: [] }),
  },
}));

vi.mock('../../error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));

import SchoolDetailModal from '../SchoolDetailModal';

// ============================================
// FIXTURES
// ============================================

const mockSchool = {
  name: 'MIT',
  city: 'Cambridge',
  state: 'MA',
  sat_25th: 1510,
  sat_75th: 1570,
  gpa_25th: 3.9,
  gpa_75th: 4.0,
  admissionProbability: 65,
};

const mockUserProfile = {
  sat_score: 1520,
  gpa: 3.95,
};

// ============================================
// TESTS
// ============================================

describe('SchoolDetailModal — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → "Ask Vid" button NOT in DOM', () => {
    featureFlagMock.vidEnabled = false;
    render(
      <SchoolDetailModal
        school={mockSchool}
        userProfile={mockUserProfile}
        scholarships={[]}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByTestId('ask-vid-school')).toBeNull();
    // Modal still renders
    expect(screen.getByTestId('modal')).toBeTruthy();
  });

  it('vidEnabled=true → "Ask Vid" button IS in DOM with school name', () => {
    featureFlagMock.vidEnabled = true;
    render(
      <SchoolDetailModal
        school={mockSchool}
        userProfile={mockUserProfile}
        scholarships={[]}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    const askVidBtn = screen.getByTestId('ask-vid-school');
    expect(askVidBtn).toBeTruthy();
    expect(askVidBtn.textContent).toContain('MIT');
  });
});
