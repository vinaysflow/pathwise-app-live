# Option B: Deep Matching Integration - TDD Implementation Plan

**Philosophy:** Top 1% Developer + Top 1% QA
**Approach:** Test-Driven Development (Red-Green-Refactor)
**Timeline:** 8-16 hours (broken into 2-hour sprints)
**Goal:** Wire enhanced matching engine into production with full test coverage

---

## 🎯 EXECUTIVE SUMMARY

### What We're Building
Integrate the enhanced matching engine (205 tests passing) into the main matching algorithm, add score explanations to UI, and migrate database for new student fields.

### Success Criteria
- ✅ All existing tests still passing (no regressions)
- ✅ New integration tests covering full matching pipeline
- ✅ Score explanations showing on Results page
- ✅ Database migration executed successfully
- ✅ Performance: <100ms per match (all enhanced scorers)
- ✅ Zero console errors
- ✅ Mobile-responsive score breakdowns

### Risk Mitigation
- **Feature flags:** Enhanced matching behind toggle (rollback if issues)
- **Parallel deployment:** Old algorithm still available as fallback
- **Comprehensive testing:** 50+ new tests before production
- **Gradual rollout:** 10% → 50% → 100% of users

---

## 📋 IMPLEMENTATION PHASES

```
Phase 1: Wire Enhanced Scorers (3h)
├── Test: Enhanced matching service
├── Implement: Integration layer
└── Verify: Performance + correctness

Phase 2: Score Explanations (3h)
├── Test: Score breakdown components
├── Implement: UI tooltips + modals
└── Verify: Mobile + accessibility

Phase 3: Database Migration (2h)
├── Test: Migration scripts
├── Implement: Schema updates
└── Verify: Data integrity

Phase 4: Integration Testing (2h)
├── Test: Full E2E flow
├── Implement: Feature flag
└── Verify: Production readiness

Phase 5: UI Updates (2h)
├── Test: Results page enhancements
├── Implement: Score visualizations
└── Verify: Cross-browser compatibility
```

**Total: 12 hours** (conservative estimate with buffer)

---

## PHASE 1: WIRE ENHANCED SCORERS (3 hours)

### 1.1 Create Enhanced Matching Service (TDD)

**Test First (Red):**
```typescript
// src/services/matching/__tests__/enhancedMatchingService.test.ts

describe('EnhancedMatchingService', () => {
  it('should calculate all 4 enhanced scores for a student-school pair', () => {
    const student = {
      major: 'Computer Science',
      gpa: 3.8,
      satScore: 1400,
      familyIncome: '48k-75k',
      budget: 25000,
      demographics: 'Asian',
      firstGeneration: false,
    };

    const school = {
      id: 'mit-001',
      name: 'MIT',
      programs: { computer: 0.30 },
      retention_rate: 0.98,
      four_year_graduation_rate: 0.95,
      median_earnings_10_yrs: 150000,
      average_net_price_by_income: {
        '48001-75000': 20000
      },
      demographics: {
        race_ethnicity: { asian: 0.30 }
      }
    };

    const result = EnhancedMatchingService.calculateEnhancedScores(student, school);

    expect(result).toEqual({
      programFit: expect.any(Number),
      financialFit: expect.any(Number),
      outcomesFit: expect.any(Number),
      diversityFit: expect.any(Number),
      totalScore: expect.any(Number),
      letterGrade: expect.any(String),
    });

    // Scores should be in valid ranges
    expect(result.programFit).toBeGreaterThanOrEqual(0);
    expect(result.programFit).toBeLessThanOrEqual(20);
    expect(result.financialFit).toBeGreaterThanOrEqual(0);
    expect(result.financialFit).toBeLessThanOrEqual(20);
    expect(result.outcomesFit).toBeGreaterThanOrEqual(0);
    expect(result.outcomesFit).toBeLessThanOrEqual(10);
    expect(result.diversityFit).toBeGreaterThanOrEqual(0);
    expect(result.diversityFit).toBeLessThanOrEqual(10);
  });

  it('should handle missing student data gracefully', () => {
    const minimalStudent = {
      major: 'Computer Science',
      gpa: 3.5,
    };

    const result = EnhancedMatchingService.calculateEnhancedScores(minimalStudent, school);

    // Should not crash, should use defaults
    expect(result.financialFit).toBeGreaterThanOrEqual(0);
    expect(result.diversityFit).toBe(5); // Neutral default
  });

  it('should calculate composite total score', () => {
    const result = EnhancedMatchingService.calculateEnhancedScores(student, school);

    // Total = Program + Financial + Outcomes + Diversity
    const expectedTotal = result.programFit + result.financialFit +
                          result.outcomesFit + result.diversityFit;

    expect(result.totalScore).toBeCloseTo(expectedTotal, 1);
  });

  it('should assign correct letter grade based on total score', () => {
    // Mock different score scenarios
    const scenarios = [
      { totalScore: 55, expectedGrade: 'A+' }, // 55/60 = 91.7%
      { totalScore: 50, expectedGrade: 'A' },  // 50/60 = 83.3%
      { totalScore: 45, expectedGrade: 'B+' }, // 45/60 = 75%
      { totalScore: 40, expectedGrade: 'B' },  // 40/60 = 66.7%
    ];

    scenarios.forEach(({ totalScore, expectedGrade }) => {
      const grade = EnhancedMatchingService.getLetterGrade(totalScore);
      expect(grade).toBe(expectedGrade);
    });
  });

  it('should match performance requirements (<5ms per match)', () => {
    const startTime = performance.now();

    for (let i = 0; i < 100; i++) {
      EnhancedMatchingService.calculateEnhancedScores(student, school);
    }

    const endTime = performance.now();
    const avgTime = (endTime - startTime) / 100;

    expect(avgTime).toBeLessThan(5); // <5ms per match
  });
});
```

**Implementation (Green):**
```typescript
// src/services/matching/enhancedMatchingService.ts

import { calculateEnhancedProgramFit } from './scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from './scorers/enhancedFinancialFit';
import { calculateEnhancedOutcomesFit } from './scorers/enhancedOutcomesFit';
import { calculateDiversityFit } from './scorers/diversityFit';
import type { StudentProfile, School } from './types/MatchingAlgorithm.types';

export interface EnhancedScoreResult {
  programFit: number;      // 0-20
  financialFit: number;    // 0-20
  outcomesFit: number;     // 0-10
  diversityFit: number;    // 0-10
  totalScore: number;      // 0-60
  percentageScore: number; // 0-100 (for compatibility)
  letterGrade: string;     // A+, A, B+, B, C, D, F
  emoji: string;           // 🏆, 💎, 🌟, ✨, ⚠️, ❌, 🚨
}

export class EnhancedMatchingService {
  /**
   * Calculate all enhanced scores for a student-school pair
   */
  static calculateEnhancedScores(
    student: StudentProfile,
    school: School
  ): EnhancedScoreResult {
    // Calculate individual scores using our tested scorers
    const programFit = calculateEnhancedProgramFit(student, school);
    const financialFit = calculateEnhancedFinancialFit(student, school);
    const outcomesFit = calculateEnhancedOutcomesFit(student, school);
    const diversityFit = calculateDiversityFit(student, school);

    // Total out of 60 possible points
    const totalScore = programFit + financialFit + outcomesFit + diversityFit;

    // Convert to percentage for compatibility
    const percentageScore = Math.round((totalScore / 60) * 100);

    // Calculate letter grade
    const letterGrade = this.getLetterGrade(totalScore);
    const emoji = this.getEmoji(letterGrade);

    return {
      programFit,
      financialFit,
      outcomesFit,
      diversityFit,
      totalScore,
      percentageScore,
      letterGrade,
      emoji,
    };
  }

  /**
   * Get letter grade from total score (0-60)
   */
  static getLetterGrade(totalScore: number): string {
    const percentage = (totalScore / 60) * 100;

    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    if (percentage >= 40) return 'D';
    return 'F';
  }

  /**
   * Get emoji for letter grade
   */
  static getEmoji(letterGrade: string): string {
    const emojiMap: Record<string, string> = {
      'A+': '🏆',
      'A': '💎',
      'B+': '🌟',
      'B': '✨',
      'C': '⚠️',
      'D': '❌',
      'F': '🚨',
    };

    return emojiMap[letterGrade] || '✨';
  }

  /**
   * Calculate enhanced scores for multiple schools (batch processing)
   */
  static calculateBatchScores(
    student: StudentProfile,
    schools: School[]
  ): Map<string, EnhancedScoreResult> {
    const results = new Map<string, EnhancedScoreResult>();

    schools.forEach(school => {
      const score = this.calculateEnhancedScores(student, school);
      results.set(school.id, score);
    });

    return results;
  }
}
```

**Test Coverage Goals:**
- [ ] Basic score calculation
- [ ] Missing data handling
- [ ] Letter grade mapping
- [ ] Emoji mapping
- [ ] Performance requirements
- [ ] Batch processing
- [ ] Edge cases (0 score, max score)

**Acceptance Criteria:**
- ✅ All tests passing
- ✅ Performance <5ms per match
- ✅ Handles missing data gracefully
- ✅ Returns consistent results

**Effort:** 1.5 hours

---

### 1.2 Integrate with Existing Matching Algorithm (TDD)

**Test First (Red):**
```typescript
// src/services/matching/__tests__/matchingAlgorithmIntegration.test.ts

describe('Matching Algorithm Integration', () => {
  it('should use enhanced scores in match ranking', () => {
    const student = createTestStudent();
    const schools = createTestSchools();

    const matches = MatchingAlgorithm.findMatches(student, schools, {
      useEnhancedScoring: true
    });

    // Matches should be sorted by enhanced total score (descending)
    expect(matches[0].enhancedScore.totalScore).toBeGreaterThanOrEqual(
      matches[1].enhancedScore.totalScore
    );

    // Each match should have enhanced score breakdown
    expect(matches[0].enhancedScore).toHaveProperty('programFit');
    expect(matches[0].enhancedScore).toHaveProperty('financialFit');
    expect(matches[0].enhancedScore).toHaveProperty('outcomesFit');
    expect(matches[0].enhancedScore).toHaveProperty('diversityFit');
  });

  it('should fallback to legacy scoring when feature flag disabled', () => {
    const matches = MatchingAlgorithm.findMatches(student, schools, {
      useEnhancedScoring: false
    });

    // Should use old admissionProbability-based scoring
    expect(matches[0]).not.toHaveProperty('enhancedScore');
    expect(matches[0]).toHaveProperty('admissionProbability');
  });

  it('should handle mixed student profiles (some with new fields, some without)', () => {
    const oldStudent = { major: 'CS', gpa: 3.5 }; // No new fields
    const newStudent = { ...oldStudent, familyIncome: '48k-75k', demographics: 'Asian' };

    const oldMatches = MatchingAlgorithm.findMatches(oldStudent, schools);
    const newMatches = MatchingAlgorithm.findMatches(newStudent, schools);

    // Both should work without errors
    expect(oldMatches.length).toBeGreaterThan(0);
    expect(newMatches.length).toBeGreaterThan(0);

    // New student should get enhanced scores
    expect(newMatches[0].enhancedScore.diversityFit).toBeGreaterThan(5);
  });

  it('should maintain backward compatibility with existing code', () => {
    // Test that Results page still works with new matching
    const matches = MatchingAlgorithm.findMatches(student, schools);

    // Should have all expected fields
    expect(matches[0]).toHaveProperty('id');
    expect(matches[0]).toHaveProperty('name');
    expect(matches[0]).toHaveProperty('admissionProbability');
    expect(matches[0]).toHaveProperty('classification'); // reach/match/safety

    // NEW: Also has enhanced scores
    expect(matches[0]).toHaveProperty('enhancedScore');
  });
});
```

**Implementation (Green):**
```typescript
// src/services/matching/matchingAlgorithm.ts (MODIFIED)

import { EnhancedMatchingService } from './enhancedMatchingService';

export interface MatchResult {
  // Existing fields
  id: string;
  name: string;
  admissionProbability: number;
  classification: 'reach' | 'match' | 'safety';

  // NEW: Enhanced scores (optional for backward compatibility)
  enhancedScore?: EnhancedScoreResult;
}

export interface MatchingOptions {
  useEnhancedScoring?: boolean; // Feature flag
  minScore?: number;
  maxResults?: number;
}

export class MatchingAlgorithm {
  static findMatches(
    student: StudentProfile,
    schools: School[],
    options: MatchingOptions = {}
  ): MatchResult[] {
    const {
      useEnhancedScoring = true, // Default to enhanced
      minScore = 0,
      maxResults = 50
    } = options;

    // Calculate admission probability (existing logic)
    const matchesWithProbability = schools.map(school => ({
      ...school,
      admissionProbability: this.calculateAdmissionProbability(student, school),
      classification: this.classifySchool(student, school),
    }));

    // NEW: Add enhanced scores if enabled
    if (useEnhancedScoring) {
      const enhancedScores = EnhancedMatchingService.calculateBatchScores(
        student,
        schools
      );

      matchesWithProbability.forEach(match => {
        match.enhancedScore = enhancedScores.get(match.id);
      });

      // Sort by enhanced total score (descending)
      matchesWithProbability.sort((a, b) => {
        const scoreA = a.enhancedScore?.totalScore || 0;
        const scoreB = b.enhancedScore?.totalScore || 0;
        return scoreB - scoreA;
      });
    } else {
      // Legacy: Sort by admission probability
      matchesWithProbability.sort((a, b) =>
        b.admissionProbability - a.admissionProbability
      );
    }

    // Filter by minimum score and limit results
    return matchesWithProbability
      .filter(match => {
        if (useEnhancedScoring) {
          return (match.enhancedScore?.totalScore || 0) >= minScore;
        }
        return match.admissionProbability >= minScore;
      })
      .slice(0, maxResults);
  }

  // Existing methods remain unchanged...
}
```

**Test Coverage Goals:**
- [ ] Enhanced scoring integration
- [ ] Feature flag toggle
- [ ] Backward compatibility
- [ ] Sorting by enhanced scores
- [ ] Mixed student profiles
- [ ] Performance with 379 schools

**Acceptance Criteria:**
- ✅ All existing tests still passing
- ✅ New tests passing
- ✅ Feature flag works correctly
- ✅ No breaking changes to Results page

**Effort:** 1.5 hours

---

## PHASE 2: SCORE EXPLANATIONS (3 hours)

### 2.1 Score Breakdown Component (TDD)

**Test First (Red):**
```typescript
// src/components/matching/__tests__/ScoreBreakdown.test.tsx

describe('ScoreBreakdown', () => {
  const enhancedScore = {
    programFit: 18,
    financialFit: 16,
    outcomesFit: 9,
    diversityFit: 8,
    totalScore: 51,
    percentageScore: 85,
    letterGrade: 'A',
    emoji: '💎',
  };

  it('should render all 4 score dimensions', () => {
    render(<ScoreBreakdown score={enhancedScore} />);

    expect(screen.getByText(/program fit/i)).toBeInTheDocument();
    expect(screen.getByText(/financial fit/i)).toBeInTheDocument();
    expect(screen.getByText(/outcomes/i)).toBeInTheDocument();
    expect(screen.getByText(/diversity/i)).toBeInTheDocument();
  });

  it('should show score values with max points', () => {
    render(<ScoreBreakdown score={enhancedScore} />);

    expect(screen.getByText('18/20')).toBeInTheDocument(); // Program
    expect(screen.getByText('16/20')).toBeInTheDocument(); // Financial
    expect(screen.getByText('9/10')).toBeInTheDocument(); // Outcomes
    expect(screen.getByText('8/10')).toBeInTheDocument(); // Diversity
  });

  it('should display progress bars for each dimension', () => {
    const { container } = render(<ScoreBreakdown score={enhancedScore} />);

    const progressBars = container.querySelectorAll('[role="progressbar"]');
    expect(progressBars.length).toBe(4);

    // Program fit progress: 18/20 = 90%
    expect(progressBars[0]).toHaveStyle({ width: '90%' });
  });

  it('should show tooltips with explanations on hover', async () => {
    const user = userEvent.setup();
    render(<ScoreBreakdown score={enhancedScore} />);

    const programFitLabel = screen.getByText(/program fit/i);
    await user.hover(programFitLabel);

    // Tooltip should appear
    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        /This school has a strong program/i
      ));
    });
  });

  it('should be keyboard accessible', async () => {
    const user = userEvent.setup();
    render(<ScoreBreakdown score={enhancedScore} />);

    // Tab through dimensions
    await user.tab();
    await user.tab();

    // Focus should show explanation
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('should color-code scores (green=high, yellow=medium, red=low)', () => {
    const lowScore = { ...enhancedScore, programFit: 5 };
    const { container } = render(<ScoreBreakdown score={lowScore} />);

    const programBar = container.querySelector('[data-dimension="program"]');
    expect(programBar).toHaveClass('bg-red-500'); // Low score = red
  });

  it('should be mobile responsive', () => {
    global.innerWidth = 375; // Mobile width
    render(<ScoreBreakdown score={enhancedScore} />);

    // Should stack vertically on mobile
    const container = screen.getByTestId('score-breakdown');
    expect(container).toHaveClass('flex-col');
  });
});
```

**Implementation (Green):**
```typescript
// src/components/matching/ScoreBreakdown.tsx

import React, { useState } from 'react';
import type { EnhancedScoreResult } from '../../services/matching/enhancedMatchingService';

interface ScoreBreakdownProps {
  score: EnhancedScoreResult;
  compact?: boolean;
}

interface ScoreDimension {
  label: string;
  value: number;
  max: number;
  explanation: string;
  icon: string;
}

export function ScoreBreakdown({ score, compact = false }: ScoreBreakdownProps) {
  const [hoveredDimension, setHoveredDimension] = useState<string | null>(null);

  const dimensions: ScoreDimension[] = [
    {
      label: 'Program Fit',
      value: score.programFit,
      max: 20,
      explanation: `This school has ${score.programFit >= 15 ? 'a strong' : score.programFit >= 10 ? 'a moderate' : 'limited'} program in your major with good quality indicators.`,
      icon: '🎓',
    },
    {
      label: 'Financial Fit',
      value: score.financialFit,
      max: 20,
      explanation: `Based on your income and budget, this school is ${score.financialFit >= 15 ? 'very affordable' : score.financialFit >= 10 ? 'moderately affordable' : 'expensive'} with good graduation outcomes.`,
      icon: '💰',
    },
    {
      label: 'Career Outcomes',
      value: score.outcomesFit,
      max: 10,
      explanation: `Graduates earn strong salaries and have ${score.outcomesFit >= 8 ? 'excellent' : score.outcomesFit >= 6 ? 'good' : 'moderate'} return on investment.`,
      icon: '📈',
    },
    {
      label: 'Diversity & Support',
      value: score.diversityFit,
      max: 10,
      explanation: score.diversityFit > 5
        ? `This school has strong representation and support for students like you.`
        : `Diversity not a factor in your profile (neutral scoring).`,
      icon: '🤝',
    },
  ];

  const getColorClass = (value: number, max: number) => {
    const percentage = (value / max) * 100;
    if (percentage >= 70) return 'bg-green-500';
    if (percentage >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div
      data-testid="score-breakdown"
      className={`space-y-3 ${compact ? 'text-sm' : 'text-base'}`}
    >
      {dimensions.map((dim, idx) => {
        const percentage = (dim.value / dim.max) * 100;
        const colorClass = getColorClass(dim.value, dim.max);

        return (
          <div
            key={dim.label}
            data-dimension={dim.label.toLowerCase().split(' ')[0]}
            className="relative"
            onMouseEnter={() => setHoveredDimension(dim.label)}
            onMouseLeave={() => setHoveredDimension(null)}
            onFocus={() => setHoveredDimension(dim.label)}
            onBlur={() => setHoveredDimension(null)}
            tabIndex={0}
          >
            {/* Label and Score */}
            <div className="flex items-center justify-between mb-1">
              <span className="text-white/90 flex items-center gap-2">
                <span>{dim.icon}</span>
                <span>{dim.label}</span>
              </span>
              <span className="text-white font-semibold">
                {dim.value}/{dim.max}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                role="progressbar"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className={`h-full ${colorClass} transition-all duration-300`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            {/* Tooltip */}
            {hoveredDimension === dim.label && (
              <div
                role="tooltip"
                className="absolute z-10 left-0 mt-2 p-3 bg-black/90 text-white text-xs rounded-lg max-w-xs
                           border border-white/20 shadow-lg animate-fade-in"
              >
                {dim.explanation}
                <div className="absolute -top-2 left-4 w-4 h-4 bg-black/90 border-l border-t border-white/20 transform rotate-45" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

**Test Coverage Goals:**
- [ ] Renders all dimensions
- [ ] Shows correct scores
- [ ] Progress bars display correctly
- [ ] Tooltips appear on hover
- [ ] Keyboard accessible
- [ ] Color coding works
- [ ] Mobile responsive

**Acceptance Criteria:**
- ✅ All tests passing
- ✅ Accessible (keyboard + screen reader)
- ✅ Mobile responsive
- ✅ Smooth animations

**Effort:** 2 hours

---

### 2.2 "Why This School?" Modal (TDD)

**Test First (Red):**
```typescript
// src/components/matching/__tests__/WhyThisSchoolModal.test.tsx

describe('WhyThisSchoolModal', () => {
  const school = createTestSchool();
  const enhancedScore = createTestScore();

  it('should open when "Why?" button clicked', async () => {
    const user = userEvent.setup();
    render(<SchoolCard school={school} enhancedScore={enhancedScore} />);

    const whyButton = screen.getByText(/why this school/i);
    await user.click(whyButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(school.name)).toBeInTheDocument();
  });

  it('should show detailed score explanations', () => {
    render(<WhyThisSchoolModal school={school} score={enhancedScore} isOpen />);

    expect(screen.getByText(/program fit/i)).toBeInTheDocument();
    expect(screen.getByText(/30% of students major in Computer Science/i)).toBeInTheDocument();
  });

  it('should highlight strongest dimensions', () => {
    render(<WhyThisSchoolModal school={school} score={enhancedScore} isOpen />);

    // Should show "Top strength" badge on highest score
    expect(screen.getByText(/top strength/i)).toBeInTheDocument();
  });

  it('should close on ESC key', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    render(<WhyThisSchoolModal school={school} score={enhancedScore} isOpen onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('should trap focus inside modal', async () => {
    const user = userEvent.setup();
    render(<WhyThisSchoolModal school={school} score={enhancedScore} isOpen />);

    // Tab through all focusable elements
    await user.tab();
    await user.tab();

    // Should loop back to first element
    expect(document.activeElement).toHaveAttribute('data-first-focusable');
  });
});
```

**Implementation:** Create full modal component with accessibility

**Effort:** 1 hour

---

## PHASE 3: DATABASE MIGRATION (2 hours)

### 3.1 Migration Script (TDD)

**Test First (Red):**
```sql
-- migrations/__tests__/test_add_enhanced_fields.sql

-- Test migration adds columns
DO $$
BEGIN
  ASSERT EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'family_income'
  ), 'family_income column not added';

  ASSERT EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'demographics'
  ), 'demographics column not added';

  ASSERT EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'first_generation'
  ), 'first_generation column not added';
END $$;

-- Test default values
INSERT INTO user_profiles (id, full_name, email)
VALUES (gen_random_uuid(), 'Test User', 'test@example.com');

SELECT * FROM user_profiles WHERE email = 'test@example.com';
-- Should have:
-- - family_income = NULL (optional)
-- - demographics = NULL (optional)
-- - first_generation = FALSE (default)
```

**Implementation (Green):**
```sql
-- migrations/20251112_add_enhanced_matching_fields.sql

BEGIN;

-- Add new fields for enhanced matching
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS family_income TEXT,
  ADD COLUMN IF NOT EXISTS demographics TEXT,
  ADD COLUMN IF NOT EXISTS first_generation BOOLEAN DEFAULT FALSE;

-- Add comments for documentation
COMMENT ON COLUMN user_profiles.family_income IS
  'Family income bracket for net price calculation (e.g., "48001-75000")';

COMMENT ON COLUMN user_profiles.demographics IS
  'Race/ethnicity for diversity matching (optional)';

COMMENT ON COLUMN user_profiles.first_generation IS
  'Whether student is first-generation college student';

-- Create index for common queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_family_income
  ON user_profiles(family_income) WHERE family_income IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_profiles_first_generation
  ON user_profiles(first_generation) WHERE first_generation = TRUE;

COMMIT;
```

**Rollback Script:**
```sql
-- migrations/20251112_rollback_enhanced_matching_fields.sql

BEGIN;

DROP INDEX IF EXISTS idx_user_profiles_family_income;
DROP INDEX IF EXISTS idx_user_profiles_first_generation;

ALTER TABLE user_profiles
  DROP COLUMN IF EXISTS family_income,
  DROP COLUMN IF EXISTS demographics,
  DROP COLUMN IF EXISTS first_generation;

COMMIT;
```

**Test Coverage Goals:**
- [ ] Migration adds columns
- [ ] Default values correct
- [ ] Indexes created
- [ ] Rollback works
- [ ] No data loss
- [ ] Performance (migration <1s on 10K rows)

**Acceptance Criteria:**
- ✅ Migration tested on staging
- ✅ Rollback tested
- ✅ Zero downtime deployment
- ✅ Backup created before migration

**Effort:** 1 hour

---

### 3.2 Update Profile Service (TDD)

**Test First (Red):**
```typescript
// src/services/__tests__/profileService.test.ts

describe('ProfileService - Enhanced Fields', () => {
  it('should save new enhanced fields to database', async () => {
    const profileData = {
      full_name: 'Test User',
      family_income: '48001-75000',
      demographics: 'Asian',
      first_generation: true,
    };

    const { data, error } = await updateUserProfile(userId, profileData);

    expect(error).toBeNull();
    expect(data.family_income).toBe('48001-75000');
    expect(data.demographics).toBe('Asian');
    expect(data.first_generation).toBe(true);
  });

  it('should handle NULL values for optional fields', async () => {
    const profileData = {
      full_name: 'Test User',
      // No enhanced fields provided
    };

    const { data, error } = await updateUserProfile(userId, profileData);

    expect(error).toBeNull();
    expect(data.family_income).toBeNull();
    expect(data.demographics).toBeNull();
    expect(data.first_generation).toBe(false); // Default
  });

  it('should maintain backward compatibility with old profiles', async () => {
    // Old profile without new fields
    const oldProfile = await getProfile(oldUserId);

    // Should still work in matching
    const matches = MatchingAlgorithm.findMatches(oldProfile, schools);
    expect(matches.length).toBeGreaterThan(0);
  });
});
```

**Implementation (Green):**
```typescript
// src/services/profileService.ts (MODIFIED)

export async function updateUserProfile(userId: string, profileData: any) {
  const { data, error } = await supabase
    .from('user_profiles')
    .update({
      full_name: profileData.full_name,
      // ... existing fields ...

      // NEW: Enhanced matching fields
      family_income: profileData.family_income || null,
      demographics: profileData.demographics || null,
      first_generation: profileData.first_generation || false,
    })
    .eq('id', userId)
    .select()
    .single();

  return { data, error };
}
```

**Effort:** 1 hour

---

## PHASE 4: INTEGRATION TESTING (2 hours)

### 4.1 Full E2E Flow (TDD)

**Test First (Red):**
```typescript
// src/__tests__/e2e/enhancedMatchingFlow.test.tsx

describe('Enhanced Matching E2E Flow', () => {
  it('should complete full matching flow with enhanced scores', async () => {
    const user = userEvent.setup();

    // 1. User fills enhanced profile
    render(<ProfileSetupPageEnhanced />);

    await user.type(screen.getByLabelText(/family income/i), '48001-75000');
    await user.selectOptions(screen.getByLabelText(/demographics/i), 'Asian');
    await user.click(screen.getByLabelText(/first generation/i));
    await user.click(screen.getByText(/save profile/i));

    // 2. Navigate to Results page
    await waitFor(() => {
      expect(window.location.pathname).toBe('/results');
    });

    // 3. See schools with enhanced scores
    await waitFor(() => {
      expect(screen.getByText(/💎/)).toBeInTheDocument(); // Letter grade emoji
    });

    // 4. Click "Why This School?"
    await user.click(screen.getByText(/why this school/i));

    // 5. See score breakdown modal
    await waitFor(() => {
      expect(screen.getByText(/program fit/i)).toBeInTheDocument();
      expect(screen.getByText(/18\/20/i)).toBeInTheDocument();
    });

    // 6. Add school to list
    await user.click(screen.getByText(/add to my list/i));

    // 7. Navigate to Dashboard
    fireEvent.click(screen.getByText(/dashboard/i));

    // 8. See updated portfolio balance with enhanced matching
    await waitFor(() => {
      expect(screen.getByText(/portfolio balance/i)).toBeInTheDocument();
    });
  });

  it('should work for users without enhanced fields (backward compat)', async () => {
    // User with old profile (no family_income, etc.)
    const oldUser = createOldUserProfile();

    render(<ResultsPage />, { user: oldUser });

    // Should still show schools (using defaults)
    await waitFor(() => {
      expect(screen.getAllByTestId('school-card').length).toBeGreaterThan(0);
    });
  });
});
```

**Acceptance Criteria:**
- ✅ Full flow works end-to-end
- ✅ Backward compatibility maintained
- ✅ No console errors
- ✅ Performance acceptable (<3s page load)

**Effort:** 2 hours

---

## PHASE 5: UI UPDATES (2 hours)

### 5.1 Results Page Enhancements (TDD)

**Implementation:**
```jsx
// src/pages/ResultsPage.jsx (MODIFIED)

function ResultsPage() {
  // ... existing code ...

  return (
    <div>
      {/* Existing Results UI */}

      {/* NEW: Enhanced Score Display */}
      {schools.map(school => (
        <SchoolCard
          key={school.id}
          school={school}
          enhancedScore={school.enhancedScore}
          onWhyClick={() => setSelectedSchool(school)}
        >
          {/* Letter Grade Badge */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-3xl">{school.enhancedScore.emoji}</span>
            <span className="text-2xl font-bold">{school.enhancedScore.letterGrade}</span>
          </div>

          {/* Score Breakdown Preview */}
          <ScoreBreakdown score={school.enhancedScore} compact />

          {/* "Why?" Button */}
          <button
            onClick={() => setSelectedSchool(school)}
            className="mt-3 text-sm text-purple-400 hover:underline"
          >
            Why this school? →
          </button>
        </SchoolCard>
      ))}

      {/* "Why This School?" Modal */}
      {selectedSchool && (
        <WhyThisSchoolModal
          school={selectedSchool}
          score={selectedSchool.enhancedScore}
          isOpen={!!selectedSchool}
          onClose={() => setSelectedSchool(null)}
        />
      )}
    </div>
  );
}
```

**Test Coverage:**
- [ ] Score badges display correctly
- [ ] Breakdown shows on cards
- [ ] Modal opens/closes
- [ ] Mobile responsive
- [ ] Performance with 50 cards

**Effort:** 2 hours

---

## 🚀 DEPLOYMENT PLAN

### Feature Flag Configuration

```typescript
// src/config/featureFlags.ts

export const FEATURE_FLAGS = {
  ENHANCED_MATCHING: {
    enabled: process.env.REACT_APP_ENHANCED_MATCHING === 'true',
    rolloutPercentage: parseInt(process.env.REACT_APP_ENHANCED_ROLLOUT || '0'),
  },
};

// Usage
if (FEATURE_FLAGS.ENHANCED_MATCHING.enabled) {
  // Use enhanced matching
}
```

### Rollout Strategy

```
Week 1: Internal testing (10% of users)
Week 2: Beta users (50% of users)
Week 3: Full rollout (100% of users)
```

### Monitoring

```typescript
// Analytics events
trackEvent('enhanced_matching_used', {
  totalScore: result.totalScore,
  letterGrade: result.letterGrade,
});

trackEvent('score_breakdown_viewed', {
  school: school.name,
  dimension: 'programFit',
});
```

---

## 📊 TESTING SUMMARY

### Test Coverage Goals

```
Unit Tests:          60+ tests
Integration Tests:   20+ tests
E2E Tests:           5+ tests
Total:               85+ tests

Coverage Target:     >90% for new code
Performance:         <100ms per match
Accessibility:       WCAG 2.1 AA compliant
```

### Test Pyramid

```
      E2E (5)
       /\
      /  \
     /____\
    /      \
   / Integ  \
  /   (20)   \
 /____________\
/              \
/  Unit (60+)   \
/________________\
```

---

## ✅ ACCEPTANCE CRITERIA

### Must Have (P0)
- [ ] All 85+ tests passing
- [ ] Zero regressions in existing features
- [ ] Feature flag working
- [ ] Database migration successful
- [ ] Performance <100ms per match
- [ ] Mobile responsive
- [ ] Accessibility audit passing

### Should Have (P1)
- [ ] Analytics tracking enabled
- [ ] Error monitoring (Sentry)
- [ ] A/B test setup
- [ ] User documentation

### Nice to Have (P2)
- [ ] Score export to PDF
- [ ] Share score breakdown
- [ ] Compare schools side-by-side

---

## 🎯 SUCCESS METRICS

### Technical Metrics
- Test coverage: >90%
- Performance: <100ms per match
- Error rate: <0.1%
- Uptime: >99.9%

### User Metrics
- Enhanced match usage: >70%
- "Why?" button clicks: >30%
- Score explanations viewed: >50%
- User satisfaction: +20%

---

## 📋 EXECUTION CHECKLIST

### Pre-Implementation
- [ ] Review this plan with team
- [ ] Set up feature flag
- [ ] Create backup of production DB
- [ ] Set up analytics events

### During Implementation
- [ ] Follow TDD (Red-Green-Refactor)
- [ ] Run tests after each change
- [ ] Commit frequently
- [ ] Update documentation

### Post-Implementation
- [ ] All tests passing
- [ ] Code review completed
- [ ] QA sign-off
- [ ] Deploy to staging
- [ ] Monitor for 24h
- [ ] Deploy to 10% production
- [ ] Monitor for 48h
- [ ] Full rollout

---

**Ready to start? Which phase should we tackle first?**

**Recommended:** Start with Phase 1.1 (Enhanced Matching Service) - it's the foundation for everything else.
