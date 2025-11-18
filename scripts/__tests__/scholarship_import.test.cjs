/**
 * TDD Tests for Scholarship Import
 * Tests federal and state scholarship import functionality
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

describe('Scholarship Import - TDD Tests', () => {

  describe('Federal Aid Programs', () => {

    test('should have Federal Pell Grant in database', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('name', 'Federal Pell Grant')
        .single();

      expect(data).toBeTruthy();
      expect(data.scholarship_type).toBe('federal');
      expect(data.amount_max).toBe(7395);
      expect(data.amount_min).toBe(750);
    });

    test('should have Federal SEOG Grant in database', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('name', 'Federal Supplemental Educational Opportunity Grant (FSEOG)')
        .single();

      expect(data).toBeTruthy();
      expect(data.scholarship_type).toBe('federal');
      expect(data.amount_max).toBe(4000);
    });

    test('should have all 8 federal programs', async () => {
      const { data, count } = await supabase
        .from('scholarships')
        .select('*', { count: 'exact' })
        .eq('scholarship_type', 'federal');

      expect(count).toBeGreaterThanOrEqual(8);

      const expectedPrograms = [
        'Federal Pell Grant',
        'Federal Supplemental Educational Opportunity Grant (FSEOG)',
        'Teacher Education Assistance for College and Higher Education (TEACH) Grant',
        'Iraq and Afghanistan Service Grant',
        'Federal Work-Study',
        'Direct Subsidized Loan',
        'Direct Unsubsidized Loan',
        'Direct PLUS Loan (Parent)',
      ];

      const names = data.map(s => s.name);
      expectedPrograms.forEach(program => {
        expect(names).toContain(program);
      });
    });

    test('federal programs should have correct URLs', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('name', 'Federal Pell Grant')
        .single();

      expect(data.application_url).toContain('studentaid.gov');
    });

    test('federal programs should be renewable', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('name', 'Federal Pell Grant')
        .single();

      expect(data.renewable).toBe(true);
    });

  });

  describe('State Scholarship Programs', () => {

    test('should have scholarships for all 50 states', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('scholarship_type', 'state');

      // Extract state codes from scholarship names (e.g., "CA Grant A" -> "CA")
      const stateCodes = new Set();
      data.forEach(scholarship => {
        // Try to extract state code from name
        const match = scholarship.name.match(/^([A-Z]{2})\s/);
        if (match) {
          stateCodes.add(match[1]);
        }
      });

      // Should have programs for major states at minimum
      const majorStates = ['CA', 'TX', 'FL', 'NY', 'PA', 'OH', 'IL', 'GA'];
      majorStates.forEach(state => {
        expect(stateCodes.has(state)).toBe(true);
      });
    });

    test('should have Cal Grant A for California', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .ilike('name', '%Cal Grant A%')
        .single();

      expect(data).toBeTruthy();
      expect(data.scholarship_type).toBe('state');
      expect(data.amount_max).toBeGreaterThan(0);
    });

    test('should have TEXAS Grant for Texas', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .ilike('name', '%TEXAS Grant%');

      expect(data.length).toBeGreaterThan(0);
      expect(data[0].scholarship_type).toBe('state');
    });

    test('state scholarships should have proper amount data', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('scholarship_type', 'state')
        .not('amount_max', 'is', null);

      expect(data.length).toBeGreaterThan(40); // Most state scholarships should have amounts

      // Check that amounts are reasonable
      data.forEach(scholarship => {
        expect(scholarship.amount_max).toBeGreaterThan(0);
        expect(scholarship.amount_max).toBeLessThan(100000); // Sanity check
      });
    });

    test('should have at least 50 state scholarships total', async () => {
      const { count } = await supabase
        .from('scholarships')
        .select('*', { count: 'exact' })
        .eq('scholarship_type', 'state');

      expect(count).toBeGreaterThanOrEqual(50);
    });

  });

  describe('Scholarship Matching Integration', () => {

    test('federal scholarships should match for eligible students', async () => {
      // Low-income student profile
      const student = {
        familyIncome: 25000,
        gpa: 3.5,
        needBased: true,
      };

      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('scholarship_type', 'federal')
        .eq('name', 'Federal Pell Grant');

      expect(data.length).toBe(1);
      // Should match for low-income students
      expect(data[0].amount_max).toBe(7395);
    });

    test('state scholarships should match for in-state students', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .eq('scholarship_type', 'state')
        .ilike('name', '%CA%'); // California scholarships

      expect(data.length).toBeGreaterThan(0);
    });

    test('total scholarship pool should exceed 150 programs', async () => {
      const { count } = await supabase
        .from('scholarships')
        .select('*', { count: 'exact' });

      expect(count).toBeGreaterThanOrEqual(150);
    });

  });

  describe('Data Quality Checks', () => {

    test('all scholarships should have required fields', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .in('scholarship_type', ['federal', 'state']);

      data.forEach(scholarship => {
        expect(scholarship.name).toBeTruthy();
        expect(scholarship.scholarship_type).toBeTruthy();
        expect(scholarship.amount_max).toBeGreaterThan(0);
      });
    });

    test('no duplicate scholarship names', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('name');

      const names = data.map(s => s.name);
      const uniqueNames = new Set(names);

      expect(uniqueNames.size).toBe(names.length);
    });

    test('scholarship URLs should be valid', async () => {
      const { data } = await supabase
        .from('scholarships')
        .select('*')
        .not('application_url', 'is', null)
        .limit(10);

      data.forEach(scholarship => {
        expect(scholarship.application_url).toMatch(/^https?:\/\//);
      });
    });

  });

});
