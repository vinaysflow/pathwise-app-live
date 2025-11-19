/**
 * ============================================================================
 * ACT to SAT Converter - Unit Tests (TDD)
 * ============================================================================
 *
 * Tests written FIRST, implementation comes after
 * Converts ACT composite scores to SAT total scores
 * Uses official College Board concordance tables (2018)
 */

const { describe, it, expect, beforeEach } = require('@jest/globals');

// Will implement after tests
const ACTSATConverter = require('../converters/actSatConverter.cjs');

describe('ACTSATConverter', () => {
  let converter;

  beforeEach(() => {
    converter = new ACTSATConverter();
  });

  describe('Constructor', () => {
    it('should create converter instance', () => {
      expect(converter).toBeDefined();
    });

    it('should have concordance table', () => {
      expect(converter.concordanceTable).toBeDefined();
      expect(Array.isArray(converter.concordanceTable)).toBe(true);
      expect(converter.concordanceTable.length).toBeGreaterThan(0);
    });
  });

  describe('actToSat', () => {
    it('should convert ACT 36 to SAT 1600', () => {
      expect(converter.actToSat(36)).toBe(1600);
    });

    it('should convert ACT 30 to SAT 1390', () => {
      expect(converter.actToSat(30)).toBe(1390);
    });

    it('should convert ACT 24 to SAT 1160', () => {
      expect(converter.actToSat(24)).toBe(1160);
    });

    it('should convert ACT 18 to SAT 960', () => {
      expect(converter.actToSat(18)).toBe(960);
    });

    it('should convert ACT 12 to SAT 730', () => {
      expect(converter.actToSat(12)).toBe(730);
    });

    it('should handle minimum ACT score (9)', () => {
      expect(converter.actToSat(9)).toBe(400);
    });

    it('should handle maximum ACT score (36)', () => {
      expect(converter.actToSat(36)).toBe(1600);
    });

    it('should return null for invalid ACT score (too low)', () => {
      expect(converter.actToSat(8)).toBeNull();
    });

    it('should return null for invalid ACT score (too high)', () => {
      expect(converter.actToSat(37)).toBeNull();
    });

    it('should return null for null input', () => {
      expect(converter.actToSat(null)).toBeNull();
    });

    it('should return null for undefined input', () => {
      expect(converter.actToSat(undefined)).toBeNull();
    });

    it('should handle decimal ACT scores by rounding', () => {
      expect(converter.actToSat(23.5)).toBe(1160); // Rounds to 24
      expect(converter.actToSat(23.4)).toBe(1130); // Rounds to 23
    });
  });

  describe('satToAct', () => {
    it('should convert SAT 1600 to ACT 36', () => {
      expect(converter.satToAct(1600)).toBe(36);
    });

    it('should convert SAT 1390 to ACT 30', () => {
      expect(converter.satToAct(1390)).toBe(30);
    });

    it('should convert SAT 1160 to ACT 24', () => {
      expect(converter.satToAct(1160)).toBe(24);
    });

    it('should convert SAT 400 to ACT 9', () => {
      expect(converter.satToAct(400)).toBe(9);
    });

    it('should handle SAT scores between concordance points', () => {
      expect(converter.satToAct(1395)).toBe(30); // Between 1390-1400
      expect(converter.satToAct(1165)).toBe(24); // Between 1160-1170
    });

    it('should return null for invalid SAT score (too low)', () => {
      expect(converter.satToAct(399)).toBeNull();
    });

    it('should return null for invalid SAT score (too high)', () => {
      expect(converter.satToAct(1601)).toBeNull();
    });

    it('should return null for null input', () => {
      expect(converter.satToAct(null)).toBeNull();
    });
  });

  describe('fillMissingSATScores', () => {
    it('should add SAT scores from ACT when SAT is missing', () => {
      const school = {
        id: '100654',
        name: 'Test University',
        sat_average: null,
        sat_25th: null,
        sat_75th: null,
        act_25th: 18,
        act_75th: 24
      };

      const enhanced = converter.fillMissingSATScores(school);

      expect(enhanced.sat_25th).toBe(960);  // ACT 18 → SAT 960
      expect(enhanced.sat_75th).toBe(1160); // ACT 24 → SAT 1160
      expect(enhanced.sat_average).toBe(1060); // Average of 960 and 1160
      expect(enhanced.test_score_source).toBe('converted_from_act');
    });

    it('should not override existing SAT scores', () => {
      const school = {
        id: '100654',
        name: 'Test University',
        sat_average: 1200,
        sat_25th: 1100,
        sat_75th: 1300,
        act_25th: 18,
        act_75th: 24
      };

      const enhanced = converter.fillMissingSATScores(school);

      expect(enhanced.sat_25th).toBe(1100); // Original preserved
      expect(enhanced.sat_75th).toBe(1300); // Original preserved
      expect(enhanced.sat_average).toBe(1200); // Original preserved
      expect(enhanced.test_score_source).toBeUndefined();
    });

    it('should handle schools with no ACT scores', () => {
      const school = {
        id: '100654',
        name: 'Test University',
        sat_average: null,
        act_25th: null,
        act_75th: null
      };

      const enhanced = converter.fillMissingSATScores(school);

      expect(enhanced.sat_25th).toBeNull();
      expect(enhanced.sat_75th).toBeNull();
      expect(enhanced.sat_average).toBeNull();
      expect(enhanced.test_score_source).toBeUndefined();
    });

    it('should handle partial ACT data', () => {
      const school = {
        id: '100654',
        name: 'Test University',
        sat_average: null,
        act_25th: 20,
        act_75th: null
      };

      const enhanced = converter.fillMissingSATScores(school);

      expect(enhanced.sat_25th).toBe(1030); // ACT 20 → SAT 1030
      expect(enhanced.sat_75th).toBeNull(); // No ACT 75th, so no SAT 75th
      expect(enhanced.sat_average).toBeNull(); // Can't calculate without both
    });
  });

  describe('enhanceDataset', () => {
    it('should enhance multiple schools', () => {
      const schools = [
        {
          id: '1',
          name: 'School A',
          sat_average: null,
          act_25th: 18,
          act_75th: 24
        },
        {
          id: '2',
          name: 'School B',
          sat_average: 1200,
          sat_25th: 1100,
          sat_75th: 1300
        },
        {
          id: '3',
          name: 'School C',
          sat_average: null,
          act_25th: null,
          act_75th: null
        }
      ];

      const enhanced = converter.enhanceDataset(schools);

      // School A: converted
      expect(enhanced[0].sat_25th).toBe(960);
      expect(enhanced[0].sat_75th).toBe(1160);
      expect(enhanced[0].test_score_source).toBe('converted_from_act');

      // School B: preserved
      expect(enhanced[1].sat_average).toBe(1200);
      expect(enhanced[1].test_score_source).toBeUndefined();

      // School C: unchanged
      expect(enhanced[2].sat_average).toBeNull();
      expect(enhanced[2].test_score_source).toBeUndefined();
    });

    it('should return statistics', () => {
      const schools = [
        { id: '1', sat_average: null, act_25th: 18, act_75th: 24 },
        { id: '2', sat_average: 1200, sat_25th: 1100, sat_75th: 1300 },
        { id: '3', sat_average: null, act_25th: null, act_75th: null }
      ];

      // Must enhance first to add test_score_source field
      const enhanced = converter.enhanceDataset(schools);
      const stats = converter.getConversionStats(enhanced);

      expect(stats.total_schools).toBe(3);
      expect(stats.had_sat_scores).toBe(1);
      expect(stats.converted_from_act).toBe(1);
      expect(stats.no_test_scores).toBe(1);
    });
  });
});
