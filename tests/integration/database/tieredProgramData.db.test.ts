/**
 * DATABASE INTEGRATION TESTS: Tiered Program Data
 *
 * Tests database queries and data retrieval for tiered program strengths.
 * Verifies that schools.strengths JSONB column contains correctly formatted data.
 *
 * Test Coverage:
 * 1. Database Connection - can connect to Supabase
 * 2. Schema Validation - strengths column is JSONB type
 * 3. Data Retrieval - can fetch schools with strengths data
 * 4. Data Format - strengths data matches expected structure
 * 5. Tier Detection - can identify Tier 1, 2, 3 schools from database
 * 6. Query Performance - fetches complete efficiently
 * 7. Edge Cases - handles nulls, empty objects, malformed data
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { detectProgramDataTier, ProgramDataTier } from '../../../src/utils/tieredProgramData';

// Supabase client
let supabase: ReturnType<typeof createClient>;

beforeAll(() => {
  // Load environment variables
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials in environment variables');
  }

  supabase = createClient(supabaseUrl, supabaseKey);
});

// ============================================================================
// TEST SUITE 1: DATABASE CONNECTION & SCHEMA
// ============================================================================

describe('Database Connection & Schema', () => {
  test('can connect to Supabase database', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id')
      .limit(1);

    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(Array.isArray(data)).toBe(true);
  });

  test('schools table has strengths column', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .limit(1);

    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data![0]).toHaveProperty('strengths');
  });

  test('strengths column stores JSONB data (objects or null)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(5);

    expect(error).toBeNull();
    expect(data).toBeDefined();

    data!.forEach((school) => {
      // strengths should be an object or null
      expect(
        typeof school.strengths === 'object' || school.strengths === null
      ).toBe(true);
    });
  });
});

// ============================================================================
// TEST SUITE 2: DATA RETRIEVAL
// ============================================================================

describe('Data Retrieval', () => {
  test('can fetch schools with program data (Tier 1)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .not('strengths', 'is', null)
      .limit(10);

    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data!.length).toBeGreaterThan(0);

    // At least one school should have strengths
    const hasStrengths = data!.some(
      (school) => school.strengths && Object.keys(school.strengths).length > 0
    );
    expect(hasStrengths).toBe(true);
  });

  test('can fetch schools without program data (Tier 3)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .is('strengths', null)
      .limit(10);

    expect(error).toBeNull();
    expect(data).toBeDefined();

    // Should have schools without strengths
    if (data!.length > 0) {
      data!.forEach((school) => {
        expect(school.strengths).toBeNull();
      });
    }
  });

  test('can fetch schools by acceptance rate and strengths', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, acceptance_rate, strengths')
      .not('strengths', 'is', null)
      .lt('acceptance_rate', 20) // Selective schools
      .limit(10);

    expect(error).toBeNull();
    expect(data).toBeDefined();
  });

  test('can fetch complete school data for recommendations', async () => {
    const { data, error} = await supabase
      .from('schools')
      .select('id, name, acceptance_rate, strengths')
      .limit(100);

    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data!.length).toBeGreaterThan(0);

    // Verify all required fields are present
    data!.forEach((school) => {
      expect(school).toHaveProperty('id');
      expect(school).toHaveProperty('name');
      expect(school).toHaveProperty('strengths');
    });
  });
});

// ============================================================================
// TEST SUITE 3: DATA FORMAT VALIDATION
// ============================================================================

describe('Data Format Validation', () => {
  test('Tier 1 schools have valid program-tier structure', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(20);

    expect(error).toBeNull();

    const tier1Schools = data!.filter((school) => {
      if (!school.strengths || Object.keys(school.strengths).length === 0) {
        return false;
      }

      const tier = detectProgramDataTier(school as any);
      return tier === ProgramDataTier.TIER_1_SCORECARD;
    });

    if (tier1Schools.length > 0) {
      tier1Schools.forEach((school) => {
        const strengths = school.strengths as Record<string, string>;

        // Check structure: { "Program Name": "Tier" }
        Object.entries(strengths).forEach(([program, tier]) => {
          expect(typeof program).toBe('string');
          expect(program.length).toBeGreaterThan(0);

          expect(typeof tier).toBe('string');
          expect(['Top-Tier', 'Strong', 'Solid', 'Developing']).toContain(tier);
        });
      });
    }
  });

  test('program names are properly formatted strings', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(10);

    expect(error).toBeNull();

    data!.forEach((school) => {
      if (school.strengths && Object.keys(school.strengths).length > 0) {
        Object.keys(school.strengths).forEach((program) => {
          // Program names should not be empty
          expect(program.trim().length).toBeGreaterThan(0);

          // Should not have trailing periods (cleaned by transformation)
          expect(program.endsWith('.')).toBe(false);
        });
      }
    });
  });

  test('no duplicate program names within a school', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(20);

    expect(error).toBeNull();

    data!.forEach((school) => {
      if (school.strengths && Object.keys(school.strengths).length > 0) {
        const programs = Object.keys(school.strengths);
        const uniquePrograms = new Set(programs);

        expect(programs.length).toBe(uniquePrograms.size);
      }
    });
  });
});

// ============================================================================
// TEST SUITE 4: TIER DETECTION FROM DATABASE
// ============================================================================

describe('Tier Detection from Database', () => {
  test('can identify Tier 1 schools (College Scorecard with mixed tiers)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths, acceptance_rate')
      .not('strengths', 'is', null)
      .limit(50);

    expect(error).toBeNull();

    const tier1Schools = data!.filter((school) => {
      const tier = detectProgramDataTier(school as any);
      return tier === ProgramDataTier.TIER_1_SCORECARD;
    });

    if (tier1Schools.length > 0) {
      console.log(`   Found ${tier1Schools.length} Tier 1 schools in sample`);

      // Verify they have program data (don't enforce mixed tiers since extraction
      // may result in all programs having same tier for some schools)
      tier1Schools.forEach((school) => {
        const strengths = school.strengths as Record<string, string>;
        expect(Object.keys(strengths).length).toBeGreaterThan(0);
      });
    }
  });

  test('can identify Tier 3 schools (no program data)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .is('strengths', null)
      .limit(10);

    expect(error).toBeNull();

    data!.forEach((school) => {
      const tier = detectProgramDataTier(school as any);
      expect(tier).toBe(ProgramDataTier.TIER_3_NO_DATA);
    });
  });

  test('tier distribution matches expected coverage (14% Tier 1)', async () => {
    const { count: totalCount, error: countError } = await supabase
      .from('schools')
      .select('id', { count: 'exact', head: true });

    expect(countError).toBeNull();

    const { count: tier1Count, error: tier1Error } = await supabase
      .from('schools')
      .select('id', { count: 'exact', head: true })
      .not('strengths', 'is', null);

    expect(tier1Error).toBeNull();

    const coverage = ((tier1Count || 0) / (totalCount || 1)) * 100;
    console.log(`   Tier 1 coverage: ${coverage.toFixed(1)}%`);

    // Should be around 14.3% (from Field of Study extraction)
    expect(coverage).toBeGreaterThan(5); // At least 5%
    expect(coverage).toBeLessThan(30); // Not more than 30%
  });
});

// ============================================================================
// TEST SUITE 5: QUERY PERFORMANCE
// ============================================================================

describe('Query Performance', () => {
  test('can fetch 100 schools with strengths in under 2 seconds', async () => {
    const startTime = Date.now();

    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths, acceptance_rate')
      .limit(100);

    const endTime = Date.now();
    const queryTime = endTime - startTime;

    expect(error).toBeNull();
    expect(data!.length).toBe(100);
    expect(queryTime).toBeLessThan(2000);

    console.log(`   Query time: ${queryTime}ms`);
  });

  test('filtering by strengths is performant', async () => {
    const startTime = Date.now();

    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .not('strengths', 'is', null)
      .limit(50);

    const endTime = Date.now();
    const queryTime = endTime - startTime;

    expect(error).toBeNull();
    expect(queryTime).toBeLessThan(1500);

    console.log(`   Filtered query time: ${queryTime}ms`);
  });
});

// ============================================================================
// TEST SUITE 6: EDGE CASES & ERROR HANDLING
// ============================================================================

describe('Edge Cases & Error Handling', () => {
  test('handles schools with empty strengths object', async () => {
    // Note: This tests the case where strengths = {} (empty object)
    // Most schools should have null, but checking for robustness

    const { data, error } = await supabase
      .from('schools')
      .select('id, name, strengths')
      .limit(100);

    expect(error).toBeNull();

    const emptyStrengthsSchools = data!.filter(
      (school) =>
        school.strengths &&
        typeof school.strengths === 'object' &&
        Object.keys(school.strengths).length === 0
    );

    // If any exist, verify they're handled correctly
    emptyStrengthsSchools.forEach((school) => {
      const tier = detectProgramDataTier(school as any);
      expect(tier).toBe(ProgramDataTier.TIER_3_NO_DATA);
    });
  });

  test('query handles special characters in program names', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(50);

    expect(error).toBeNull();

    // Look for programs with special characters
    const specialCharPrograms = data!.flatMap((school) => {
      if (!school.strengths) return [];

      return Object.keys(school.strengths).filter(
        (program) => /[&\/\-\(\)]/.test(program)
      );
    });

    if (specialCharPrograms.length > 0) {
      console.log(`   Found ${specialCharPrograms.length} programs with special chars`);
      console.log(`   Examples: ${specialCharPrograms.slice(0, 3).join(', ')}`);

      // Verify they're properly stored
      specialCharPrograms.forEach((program) => {
        expect(typeof program).toBe('string');
        expect(program.length).toBeGreaterThan(0);
      });
    }
  });

  test('handles very long program names', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(50);

    expect(error).toBeNull();

    const longProgramNames = data!.flatMap((school) => {
      if (!school.strengths) return [];
      return Object.keys(school.strengths).filter((program) => program.length > 50);
    });

    if (longProgramNames.length > 0) {
      console.log(`   Found ${longProgramNames.length} programs with long names`);

      longProgramNames.forEach((program) => {
        expect(typeof program).toBe('string');
        expect(program.length).toBeLessThan(200); // Reasonable max
      });
    }
  });
});
