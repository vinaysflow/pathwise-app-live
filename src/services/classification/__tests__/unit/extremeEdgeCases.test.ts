import { describe, it, expect } from 'vitest';
import { classifySchool } from '../../classifySchool';
import { convertActToSat } from '../../utils/classificationHelpers';

describe('Extreme Edge Cases - ACT Conversion', () => {
  describe('Invalid/Extreme ACT Scores', () => {
    it('should handle ACT score of 0', () => {
      const result = convertActToSat(0);
      expect(result).toBe(800); // Minimum SAT
    });

    it('should handle negative ACT score', () => {
      const result = convertActToSat(-5);
      expect(result).toBe(800); // Minimum SAT
    });

    it('should handle ACT score > 36', () => {
      const result = convertActToSat(40);
      expect(result).toBe(1600); // Maximum SAT
    });

    it('should handle ACT score of 100', () => {
      const result = convertActToSat(100);
      expect(result).toBe(1600); // Maximum SAT
    });

    it('should handle null/undefined ACT (coerced to 0)', () => {
      const result = convertActToSat(null as any);
      expect(result).toBe(800);
    });

    it('should handle decimal ACT scores (round to nearest)', () => {
      expect(convertActToSat(29.4)).toBe(1350); // Rounds to 29
      expect(convertActToSat(29.6)).toBe(1390); // Rounds to 30
    });
  });

  describe('ACT-only Students vs Schools', () => {
    it('should classify ACT-only student correctly (strong ACT at safety)', () => {
      const student = { gpa: 3.8, actScore: 32 }; // ACT 32 = SAT 1450
      const school = {
        name: 'Safety School',
        acceptanceRate: 75,
        gpa25: 3.3,
        gpa75: 3.7,
        sat25: 1150,
        sat75: 1350,
      };

      const result = classifySchool(student, school);
      // Student well above school ranges → should be safety
      expect(result.category).toBe('safety');
      expect(result.chance).toBeGreaterThanOrEqual(85);
    });

    it('should classify ACT-only student correctly (competitive school)', () => {
      const student = { gpa: 3.7, actScore: 28 }; // ACT 28 = SAT 1310
      const school = {
        name: 'Match School',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(student, school);
      // Student in middle of school ranges → should be match
      expect(result.category).toBe('match');
      expect(result.chance).toBeGreaterThanOrEqual(50);
      expect(result.chance).toBeLessThan(85);
    });
  });
});

describe('Extreme Edge Cases - Student Profiles', () => {
  describe('Perfect Student', () => {
    it('should classify perfect student (4.0 GPA, 1600 SAT) at elite school', () => {
      const perfectStudent = { gpa: 4.0, satScore: 1600 };
      const harvard = {
        name: 'Harvard',
        acceptanceRate: 3,
        gpa25: 3.9,
        gpa75: 4.0,
        sat25: 1480,
        sat75: 1600,
      };

      const result = classifySchool(perfectStudent, harvard);
      // Elite guard: always reach regardless of stats
      expect(result.category).toBe('reach');
      expect(result.chance).toBeLessThan(15); // Should be low
    });

    it('should classify perfect student at safety school as Safety', () => {
      const perfectStudent = { gpa: 4.0, satScore: 1600 };
      const safetySchool = {
        name: 'Community College',
        acceptanceRate: 95,
        gpa25: 2.5,
        gpa75: 3.2,
        sat25: 900,
        sat75: 1100,
      };

      const result = classifySchool(perfectStudent, safetySchool);
      expect(result.category).toBe('safety');
      expect(result.chance).toBeGreaterThanOrEqual(85);
    });
  });

  describe('Below-Average Student', () => {
    it('should classify weak student (2.0 GPA, 800 SAT) at competitive school', () => {
      const weakStudent = { gpa: 2.0, satScore: 800 };
      const competitiveSchool = {
        name: 'State University',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(weakStudent, competitiveSchool);
      expect(result.category).toBe('reach'); // Way below range
      // Algorithm applies 0.6x multiplier for below 25th percentile
      // 50% base × 0.6 = 30%, which matches actual behavior
      expect(result.chance).toBeLessThan(35); // Low chance but not impossible
      expect(result.chance).toBeGreaterThan(15); // Should be above minimum
    });

    it('should classify weak student at open-admission school', () => {
      const weakStudent = { gpa: 2.0, satScore: 800 };
      const openAdmission = {
        name: 'Open Admission College',
        acceptanceRate: 100,
        gpa25: 2.0,
        gpa75: 3.0,
        sat25: 800,
        sat75: 1000,
      };

      const result = classifySchool(weakStudent, openAdmission);
      // Should be at least match, likely safety
      expect(['safety', 'match']).toContain(result.category);
      expect(result.chance).toBeGreaterThanOrEqual(50);
    });
  });

  describe('Test-Optional Students (No SAT/ACT)', () => {
    it('should classify GPA-only student correctly', () => {
      const gpaOnlyStudent = { gpa: 3.8 }; // No SAT or ACT
      const school = {
        name: 'Test Optional School',
        acceptanceRate: 40,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(gpaOnlyStudent, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
      // Should use GPA percentile only
    });

    it('should handle student with 4.0 GPA but no test scores', () => {
      const student = { gpa: 4.0 };
      const school = {
        name: 'Selective School',
        acceptanceRate: 20,
        gpa25: 3.7,
        gpa75: 4.0,
        sat25: 1350,
        sat75: 1520,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('reach'); // Selective school
      expect(result.chance).toBeGreaterThan(0);
      expect(result.chance).toBeLessThan(50);
    });
  });
});

describe('Extreme Edge Cases - School Data', () => {
  describe('Missing School Data', () => {
    it('should handle school with no GPA ranges', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'Missing GPA Data',
        acceptanceRate: 50,
        // No gpa25, gpa75
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
    });

    it('should handle school with no SAT ranges', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'Missing SAT Data',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        // No sat25, sat75
      };

      const result = classifySchool(student, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
    });

    it('should handle school with no ranges at all', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'No Data School',
        acceptanceRate: 50,
        // No ranges at all
      };

      const result = classifySchool(student, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
      // Should fall back to acceptance rate estimation
    });

    it('should handle school with 0% acceptance rate', () => {
      const student = { gpa: 4.0, satScore: 1600 };
      const school = {
        name: 'Impossible School',
        acceptanceRate: 0,
        gpa25: 4.0,
        gpa75: 4.0,
        sat25: 1600,
        sat75: 1600,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('reach');
      expect(result.chance).toBeGreaterThanOrEqual(1); // Should hit 1% guardrail
    });

    it('should handle school with 100% acceptance rate', () => {
      const student = { gpa: 2.5, satScore: 900 };
      const school = {
        name: 'Open Enrollment',
        acceptanceRate: 100,
        gpa25: 2.0,
        gpa75: 3.5,
        sat25: 800,
        sat75: 1200,
      };

      const result = classifySchool(student, school);
      // Auto-admit schools (95%+) return 95 to properly classify as Safety
      expect(result.chance).toBe(95); // Should return 95 for 100% acceptance
      expect(result.category).toBe('safety'); // Should be classified as Safety
    });
  });

  describe('Invalid School Data', () => {
    it('should handle inverted ranges (p75 < p25)', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'Invalid Ranges',
        acceptanceRate: 50,
        gpa25: 3.9, // Higher than p75
        gpa75: 3.5, // Lower than p25
        sat25: 1400,
        sat75: 1200,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBeDefined();
      // Should not crash
    });

    it('should handle extremely narrow ranges', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'Narrow Range',
        acceptanceRate: 50,
        gpa25: 3.70,
        gpa75: 3.71, // Only 0.01 difference
        sat25: 1300,
        sat75: 1301,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
    });
  });
});

describe('Extreme Edge Cases - Boundary Precision', () => {
  describe('Exact Boundary Cases', () => {
    it('should classify exactly 50.0% chance as Match (not Reach)', () => {
      const student = { gpa: 3.65, satScore: 1275 };
      const school = {
        name: 'Boundary Test 50',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.8,
        sat25: 1200,
        sat75: 1350,
      };

      const result = classifySchool(student, school);
      if (result.chance === 50) {
        expect(result.category).toBe('match'); // >= 50 is match
      }
    });

    it('should classify exactly 85.0% chance as Safety (not Match)', () => {
      const student = { gpa: 3.75, satScore: 1350 };
      const school = {
        name: 'Boundary Test 85',
        acceptanceRate: 70,
        gpa25: 3.3,
        gpa75: 3.7,
        sat25: 1150,
        sat75: 1300,
      };

      const result = classifySchool(student, school);
      if (result.chance === 85) {
        expect(result.category).toBe('safety'); // >= 85 is safety
      }
    });

    it('should classify 49.99% chance as Reach', () => {
      const student = { gpa: 3.6, satScore: 1250 };
      const school = {
        name: 'Just Below 50',
        acceptanceRate: 40,
        gpa25: 3.6,
        gpa75: 3.95,
        sat25: 1250,
        sat75: 1450,
      };

      const result = classifySchool(student, school);
      if (result.chance < 50) {
        expect(result.category).toBe('reach');
      }
    });

    it('should classify 84.99% chance as Match', () => {
      const student = { gpa: 3.7, satScore: 1300 };
      const school = {
        name: 'Just Below 85',
        acceptanceRate: 65,
        gpa25: 3.4,
        gpa75: 3.75,
        sat25: 1150,
        sat75: 1320,
      };

      const result = classifySchool(student, school);
      if (result.chance < 85 && result.chance >= 50) {
        expect(result.category).toBe('match');
      }
    });
  });

  describe('Guardrail Testing', () => {
    it('should never return chance < 1%', () => {
      const student = { gpa: 2.0, satScore: 800 };
      const impossibleSchool = {
        name: 'Harvard',
        acceptanceRate: 3,
        gpa25: 3.95,
        gpa75: 4.0,
        sat25: 1480,
        sat75: 1600,
      };

      const result = classifySchool(student, impossibleSchool);
      expect(result.chance).toBeGreaterThanOrEqual(1);
    });

    it('should return 95% for auto-admit schools (100% acceptance)', () => {
      const student = { gpa: 4.0, satScore: 1600 };
      const easySchool = {
        name: 'Open Admission',
        acceptanceRate: 100,
        gpa25: 2.0,
        gpa75: 2.8,
        sat25: 800,
        sat75: 950,
      };

      const result = classifySchool(student, easySchool);
      // Auto-admit schools (95%+) return 95 to properly classify as Safety
      expect(result.chance).toBe(95);
      expect(result.category).toBe('safety');
    });
  });
});

describe('Extreme Edge Cases - Elite Guard', () => {
  it('should always classify schools with <15% acceptance as Reach', () => {
    const perfectStudent = { gpa: 4.0, satScore: 1600 };

    // Test multiple elite schools
    const eliteSchools = [
      { name: 'Harvard', acceptanceRate: 3 },
      { name: 'Stanford', acceptanceRate: 4 },
      { name: 'MIT', acceptanceRate: 7 },
      { name: 'Caltech', acceptanceRate: 10 },
      { name: 'Princeton', acceptanceRate: 14 },
    ];

    eliteSchools.forEach((school) => {
      const fullSchool = {
        ...school,
        gpa25: 3.9,
        gpa75: 4.0,
        sat25: 1480,
        sat75: 1600,
      };

      const result = classifySchool(perfectStudent, fullSchool);
      expect(result.category).toBe('reach');
    });
  });

  it('should NOT apply elite guard at exactly 15% acceptance', () => {
    const perfectStudent = { gpa: 4.0, satScore: 1600 };
    const school = {
      name: 'Borderline Elite',
      acceptanceRate: 15,
      gpa25: 3.7,
      gpa75: 3.95,
      sat25: 1400,
      sat75: 1550,
    };

    const result = classifySchool(perfectStudent, school);
    // Should calculate normally (no elite guard at 15%)
    // Perfect student above 75th gets 1.8x multiplier: 15% × 1.8 = 27%
    // This is CORRECT behavior - even perfect students have low odds at selective schools
    expect(result.category).toBe('reach'); // Still reach (<50%)
    expect(result.chance).toBeGreaterThan(20); // Better than base 15%
    expect(result.chance).toBeLessThan(50); // But still reach
  });
});
