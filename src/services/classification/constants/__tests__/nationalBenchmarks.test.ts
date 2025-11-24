/**
 * Unit Tests for National Benchmarks
 *
 * Tests category detection, benchmark data, and helper functions
 * for schools without admission data.
 */

import { describe, it, expect } from 'vitest';
import {
  NATIONAL_BENCHMARKS,
  getSchoolCategory,
  isLikelyTestOptional,
  shouldHideFromRecommendations,
} from '../nationalBenchmarks';

describe('National Benchmarks', () => {
  describe('NATIONAL_BENCHMARKS data', () => {
    it('should have all required benchmark categories', () => {
      expect(NATIONAL_BENCHMARKS).toHaveProperty('seminary');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('art_design');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('music');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('culinary');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('technical');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('graduate');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('health_allied');
      expect(NATIONAL_BENCHMARKS).toHaveProperty('default');
    });

    it('should have valid GPA ranges for all categories', () => {
      Object.values(NATIONAL_BENCHMARKS).forEach((benchmark) => {
        expect(benchmark.gpa25).toBeGreaterThan(0);
        expect(benchmark.gpa25).toBeLessThanOrEqual(4.0);
        expect(benchmark.gpa75).toBeGreaterThan(benchmark.gpa25);
        expect(benchmark.gpa75).toBeLessThanOrEqual(4.0);
      });
    });

    it('should have valid SAT ranges for all categories', () => {
      Object.values(NATIONAL_BENCHMARKS).forEach((benchmark) => {
        expect(benchmark.sat25).toBeGreaterThanOrEqual(400);
        expect(benchmark.sat25).toBeLessThanOrEqual(1600);
        expect(benchmark.sat75).toBeGreaterThan(benchmark.sat25);
        expect(benchmark.sat75).toBeLessThanOrEqual(1600);
      });
    });

    it('should have confidence levels between 0.3 and 0.4', () => {
      Object.values(NATIONAL_BENCHMARKS).forEach((benchmark) => {
        expect(benchmark.confidence).toBeGreaterThanOrEqual(0.30);
        expect(benchmark.confidence).toBeLessThanOrEqual(0.40);
      });
    });

    it('should have descriptive notes for all categories', () => {
      Object.values(NATIONAL_BENCHMARKS).forEach((benchmark) => {
        expect(benchmark.note).toBeTruthy();
        expect(benchmark.note.length).toBeGreaterThan(20);
      });
    });
  });

  describe('getSchoolCategory', () => {
    describe('Seminary/Religious schools', () => {
      it('should detect seminary schools', () => {
        expect(getSchoolCategory({ name: 'Holy Apostles College & Seminary' })).toBe('seminary');
        expect(getSchoolCategory({ name: 'Boston University School of Theology' })).toBe('seminary');
        expect(getSchoolCategory({ name: 'Westminster Theological Seminary' })).toBe('seminary');
      });

      it('should detect theological schools', () => {
        expect(getSchoolCategory({ name: 'Fuller Theological Seminary' })).toBe('seminary');
      });

      it('should detect divinity schools', () => {
        expect(getSchoolCategory({ name: 'Harvard Divinity School' })).toBe('seminary');
      });

      it('should detect bible colleges', () => {
        expect(getSchoolCategory({ name: 'Moody Bible College' })).toBe('seminary');
      });

      it('should detect rabbinical colleges', () => {
        expect(getSchoolCategory({ name: 'Rabbinical College of America' })).toBe('seminary');
        expect(getSchoolCategory({ name: 'Yeshiva University' })).toBe('seminary');
      });

      it('should detect talmudic schools', () => {
        expect(getSchoolCategory({ name: 'Talmudic University' })).toBe('seminary');
      });
    });

    describe('Art/Design schools', () => {
      it('should detect art institutes', () => {
        expect(getSchoolCategory({ name: 'Art Institute of Chicago' })).toBe('art_design');
        expect(getSchoolCategory({ name: 'California Institute of the Arts' })).toBe('art_design');
      });

      it('should detect design schools', () => {
        expect(getSchoolCategory({ name: 'Fashion Institute of Technology' })).toBe('art_design');
        expect(getSchoolCategory({ name: 'Parsons School of Design' })).toBe('art_design');
      });

      it('should detect famous art schools', () => {
        expect(getSchoolCategory({ name: 'Pratt Institute' })).toBe('art_design');
        expect(getSchoolCategory({ name: 'Rhode Island School of Design' })).toBe('art_design');
      });

      it('should detect fashion schools', () => {
        expect(getSchoolCategory({ name: 'Fashion Institute of Design' })).toBe('art_design');
      });
    });

    describe('Music schools', () => {
      it('should detect conservatories', () => {
        expect(getSchoolCategory({ name: 'New England Conservatory of Music' })).toBe('music');
      });

      it('should detect music colleges', () => {
        expect(getSchoolCategory({ name: 'Berklee College of Music' })).toBe('music');
      });

      it('should detect famous music schools', () => {
        expect(getSchoolCategory({ name: 'The Juilliard School' })).toBe('music');
        expect(getSchoolCategory({ name: 'Curtis Institute of Music' })).toBe('music');
      });
    });

    describe('Culinary schools', () => {
      it('should detect culinary institutes', () => {
        expect(getSchoolCategory({ name: 'Culinary Institute of America' })).toBe('culinary');
      });

      it('should detect cooking schools', () => {
        expect(getSchoolCategory({ name: 'Le Cordon Bleu College of Culinary Arts' })).toBe('culinary');
      });
    });

    describe('Technical schools', () => {
      it('should detect technical colleges', () => {
        expect(getSchoolCategory({ name: 'DeVry Technical Institute' })).toBe('technical');
      });

      it('should detect polytechnic schools', () => {
        expect(getSchoolCategory({ name: 'California Polytechnic State University' })).toBe('technical');
      });

      it('should detect vocational schools', () => {
        expect(getSchoolCategory({ name: 'Lincoln Technical Institute' })).toBe('technical');
      });
    });

    describe('Graduate schools', () => {
      it('should detect graduate schools', () => {
        expect(getSchoolCategory({ name: 'Harvard Graduate School of Education' })).toBe('graduate');
      });

      it('should detect medical schools', () => {
        expect(getSchoolCategory({ name: 'Johns Hopkins School of Medicine' })).toBe('graduate');
      });

      it('should detect law schools', () => {
        expect(getSchoolCategory({ name: 'Yale Law School' })).toBe('graduate');
      });

      it('should detect dental schools', () => {
        expect(getSchoolCategory({ name: 'UCSF School of Dentistry' })).toBe('graduate');
      });
    });

    describe('Health/Allied health schools', () => {
      it('should detect nursing schools', () => {
        expect(getSchoolCategory({ name: 'Johns Hopkins School of Nursing' })).toBe('health_allied');
      });

      it('should detect health sciences schools', () => {
        expect(getSchoolCategory({ name: 'University of Health Sciences' })).toBe('health_allied');
      });

      it('should detect pharmacy schools', () => {
        expect(getSchoolCategory({ name: 'USC School of Pharmacy' })).toBe('health_allied');
      });

      it('should detect therapy programs', () => {
        expect(getSchoolCategory({ name: 'College of Occupational Therapy' })).toBe('health_allied');
        expect(getSchoolCategory({ name: 'Institute of Physical Therapy' })).toBe('health_allied');
      });
    });

    describe('Default category', () => {
      it('should return default for regular universities', () => {
        expect(getSchoolCategory({ name: 'Harvard University' })).toBe('default');
        expect(getSchoolCategory({ name: 'MIT' })).toBe('default');
        expect(getSchoolCategory({ name: 'Stanford University' })).toBe('default');
      });

      it('should return default for schools with no name', () => {
        expect(getSchoolCategory({})).toBe('default');
        expect(getSchoolCategory({ name: '' })).toBe('default');
      });
    });
  });

  describe('isLikelyTestOptional', () => {
    it('should detect high acceptance rate specialized schools (>60%)', () => {
      expect(isLikelyTestOptional({ acceptanceRate: 70, name: 'Holy Apostles Seminary' })).toBe(true);
      expect(isLikelyTestOptional({ ar: 80, name: 'Lincoln Technical Institute' })).toBe(true);
    });

    it('should detect art/design schools as test-optional', () => {
      expect(isLikelyTestOptional({ acceptanceRate: 40, name: 'Parsons School of Design' })).toBe(true);
      expect(isLikelyTestOptional({ acceptanceRate: 30, name: 'Rhode Island School of Design' })).toBe(true);
    });

    it('should detect music schools as test-optional', () => {
      expect(isLikelyTestOptional({ acceptanceRate: 20, name: 'Berklee College of Music' })).toBe(true);
      expect(isLikelyTestOptional({ acceptanceRate: 10, name: 'Juilliard School' })).toBe(true);
    });

    it('should detect culinary schools as test-optional', () => {
      expect(isLikelyTestOptional({ acceptanceRate: 50, name: 'Culinary Institute of America' })).toBe(true);
    });

    it('should NOT detect selective universities as test-optional', () => {
      expect(isLikelyTestOptional({ acceptanceRate: 5, name: 'Harvard University' })).toBe(false);
      expect(isLikelyTestOptional({ acceptanceRate: 20, name: 'Stanford University' })).toBe(false);
    });

    it('should handle missing acceptance rate', () => {
      expect(isLikelyTestOptional({ name: 'Unknown University' })).toBe(false);
    });
  });

  describe('shouldHideFromRecommendations', () => {
    it('should hide graduate-only programs', () => {
      expect(shouldHideFromRecommendations({ name: 'Harvard Medical School' })).toBe(true);
      expect(shouldHideFromRecommendations({ name: 'Yale Law School' })).toBe(true);
      expect(shouldHideFromRecommendations({ name: 'Johns Hopkins School of Medicine' })).toBe(true);
    });

    it('should hide rabbinical colleges', () => {
      expect(shouldHideFromRecommendations({ name: 'Rabbinical College of America' })).toBe(true);
    });

    it('should hide talmudic universities', () => {
      expect(shouldHideFromRecommendations({ name: 'Talmudic University' })).toBe(true);
    });

    it('should NOT hide regular seminaries', () => {
      expect(shouldHideFromRecommendations({ name: 'Holy Apostles College & Seminary' })).toBe(false);
      expect(shouldHideFromRecommendations({ name: 'Fuller Theological Seminary' })).toBe(false);
    });

    it('should NOT hide undergraduate programs', () => {
      expect(shouldHideFromRecommendations({ name: 'Harvard University' })).toBe(false);
      expect(shouldHideFromRecommendations({ name: 'Stanford University' })).toBe(false);
      expect(shouldHideFromRecommendations({ name: 'Berklee College of Music' })).toBe(false);
    });

    it('should handle schools with no name', () => {
      expect(shouldHideFromRecommendations({})).toBe(false);
    });
  });

  describe('Integration scenarios', () => {
    it('should provide complete workflow for Holy Apostles College', () => {
      const school = { name: 'Holy Apostles College & Seminary', acceptanceRate: 100 };

      const category = getSchoolCategory(school);
      expect(category).toBe('seminary');

      const benchmark = NATIONAL_BENCHMARKS[category];
      expect(benchmark).toBeDefined();
      expect(benchmark.gpa25).toBe(2.8);
      expect(benchmark.sat25).toBe(1000);
      expect(benchmark.confidence).toBe(0.35);

      const testOptional = isLikelyTestOptional(school);
      expect(testOptional).toBe(true); // High acceptance rate

      const hidden = shouldHideFromRecommendations(school);
      expect(hidden).toBe(false); // Undergraduate seminary should show
    });

    it('should provide complete workflow for Parsons School of Design', () => {
      const school = { name: 'Parsons School of Design', acceptanceRate: 50 };

      const category = getSchoolCategory(school);
      expect(category).toBe('art_design');

      const benchmark = NATIONAL_BENCHMARKS[category];
      expect(benchmark).toBeDefined();
      expect(benchmark.gpa25).toBe(3.0);
      expect(benchmark.sat25).toBe(1050);

      const testOptional = isLikelyTestOptional(school);
      expect(testOptional).toBe(true); // Art school

      const hidden = shouldHideFromRecommendations(school);
      expect(hidden).toBe(false);
    });

    it('should provide complete workflow for Harvard Medical School', () => {
      const school = { name: 'Harvard Medical School', acceptanceRate: 3 };

      const category = getSchoolCategory(school);
      expect(category).toBe('graduate');

      const benchmark = NATIONAL_BENCHMARKS[category];
      expect(benchmark).toBeDefined();

      const hidden = shouldHideFromRecommendations(school);
      expect(hidden).toBe(true); // Graduate-only program
    });
  });
});
