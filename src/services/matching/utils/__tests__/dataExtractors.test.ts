/**
 * Data Extractors Tests - Level 1 Building Blocks
 *
 * TDD: These tests were written FIRST, then implementation followed
 */

import {
  getMajorPercentage,
  getNetPriceForIncome,
  getEarningsAfterYears,
  getDiversityPercentage,
  getMajorKey,
} from '../dataExtractors';

describe('getMajorPercentage', () => {
  it('should extract CS percentage from programs JSONB', () => {
    const school = { programs: { computer: 0.30, engineering: 0.25 } };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0.30);
  });

  it('should extract engineering percentage', () => {
    const school = { programs: { computer: 0.30, engineering: 0.25 } };
    expect(getMajorPercentage(school as any, 'engineering')).toBe(0.25);
  });

  it('should return 0 if major not offered', () => {
    const school = { programs: { engineering: 0.25 } };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0);
  });

  it('should handle null programs', () => {
    expect(getMajorPercentage({ programs: null } as any, 'computer')).toBe(0);
  });

  it('should handle undefined programs', () => {
    expect(getMajorPercentage({} as any, 'computer')).toBe(0);
  });

  it('should handle malformed JSONB (string instead of object)', () => {
    const school = { programs: 'invalid' };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0);
  });

  it('should handle malformed JSONB (array instead of object)', () => {
    const school = { programs: ['computer'] };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0);
  });

  it('should handle non-numeric values in programs', () => {
    const school = { programs: { computer: 'thirty percent' } };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0);
  });

  it('should handle zero percentage correctly', () => {
    const school = { programs: { computer: 0 } };
    expect(getMajorPercentage(school as any, 'computer')).toBe(0);
  });

  it('should handle edge case: 100% in one major', () => {
    const school = { programs: { engineering: 1.0 } };
    expect(getMajorPercentage(school as any, 'engineering')).toBe(1.0);
  });
});

describe('getNetPriceForIncome', () => {
  const mockSchool = {
    average_net_price_by_income: {
      '0-30000': 5000,
      '30001-48000': 12000,
      '48001-75000': 18000,
      '75001-110000': 30000,
      '110001-plus': 50000,
    },
    avg_net_price: 25000,
    tuition_out_of_state: 60000,
    tuition_in_state: 40000,
  };

  describe('income bracket matching', () => {
    it('should return correct price for $25K income (low bracket)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 25000)).toBe(5000);
    });

    it('should return correct price for $40K income (middle-low bracket)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 40000)).toBe(12000);
    });

    it('should return correct price for $60K income (middle bracket)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 60000)).toBe(18000);
    });

    it('should return correct price for $90K income (upper-middle bracket)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 90000)).toBe(30000);
    });

    it('should return correct price for $150K income (high bracket)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 150000)).toBe(50000);
    });
  });

  describe('boundary conditions', () => {
    it('should handle exact bracket boundary (30000)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 30000)).toBe(5000);
    });

    it('should handle just over boundary (30001)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 30001)).toBe(12000);
    });

    it('should handle exact boundary (48000)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 48000)).toBe(12000);
    });

    it('should handle just over boundary (48001)', () => {
      expect(getNetPriceForIncome(mockSchool as any, 48001)).toBe(18000);
    });
  });

  describe('fallback chain', () => {
    it('should fallback to avg_net_price if brackets missing', () => {
      const schoolNoBrackets = {
        avg_net_price: 25000,
        tuition_out_of_state: 60000,
      };
      expect(getNetPriceForIncome(schoolNoBrackets as any, 50000)).toBe(25000);
    });

    it('should fallback to tuition_out_of_state if no net price', () => {
      const schoolNoNetPrice = {
        tuition_out_of_state: 60000,
        tuition_in_state: 40000,
      };
      expect(getNetPriceForIncome(schoolNoNetPrice as any, 50000)).toBe(60000);
    });

    it('should fallback to tuition_in_state as last resort', () => {
      const schoolOnlyInState = {
        tuition_in_state: 40000,
      };
      expect(getNetPriceForIncome(schoolOnlyInState as any, 50000)).toBe(40000);
    });

    it('should return 0 if no pricing data at all', () => {
      expect(getNetPriceForIncome({} as any, 50000)).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('should handle null brackets gracefully', () => {
      const school = {
        average_net_price_by_income: null,
        avg_net_price: 25000,
      };
      expect(getNetPriceForIncome(school as any, 50000)).toBe(25000);
    });

    it('should handle malformed brackets (not an object)', () => {
      const school = {
        average_net_price_by_income: 'invalid',
        avg_net_price: 25000,
      };
      expect(getNetPriceForIncome(school as any, 50000)).toBe(25000);
    });

    it('should handle zero income', () => {
      expect(getNetPriceForIncome(mockSchool as any, 0)).toBe(5000);
    });

    it('should handle negative income (treat as 0)', () => {
      expect(getNetPriceForIncome(mockSchool as any, -1000)).toBe(5000);
    });

    it('should handle extremely high income', () => {
      expect(getNetPriceForIncome(mockSchool as any, 1000000)).toBe(50000);
    });
  });
});

describe('getEarningsAfterYears', () => {
  const mockSchool = {
    median_earnings_6_yrs: 80000,
    median_earnings_8_yrs: 95000,
    median_earnings_10_yrs: 110000,
  };

  it('should return 6-year earnings when requested', () => {
    expect(getEarningsAfterYears(mockSchool as any, 6)).toBe(80000);
  });

  it('should return 8-year earnings when requested', () => {
    expect(getEarningsAfterYears(mockSchool as any, 8)).toBe(95000);
  });

  it('should return 10-year earnings when requested', () => {
    expect(getEarningsAfterYears(mockSchool as any, 10)).toBe(110000);
  });

  describe('fallback behavior', () => {
    it('should fallback to 10-year if 6-year unavailable', () => {
      const schoolPartial = { median_earnings_10_yrs: 110000 };
      expect(getEarningsAfterYears(schoolPartial as any, 6)).toBe(110000);
    });

    it('should fallback to 8-year if 6-year unavailable and 10-year missing', () => {
      const schoolPartial = { median_earnings_8_yrs: 95000 };
      expect(getEarningsAfterYears(schoolPartial as any, 6)).toBe(95000);
    });

    it('should fallback to 6-year if 10-year unavailable', () => {
      const schoolPartial = { median_earnings_6_yrs: 80000 };
      expect(getEarningsAfterYears(schoolPartial as any, 10)).toBe(80000);
    });
  });

  describe('edge cases', () => {
    it('should return 0 if no earnings data', () => {
      expect(getEarningsAfterYears({} as any, 10)).toBe(0);
    });

    it('should handle null earnings', () => {
      const school = {
        median_earnings_6_yrs: null,
        median_earnings_10_yrs: 110000,
      };
      expect(getEarningsAfterYears(school as any, 6)).toBe(110000);
    });

    it('should handle undefined earnings', () => {
      const school = {
        median_earnings_6_yrs: undefined,
        median_earnings_10_yrs: 110000,
      };
      expect(getEarningsAfterYears(school as any, 6)).toBe(110000);
    });

    it('should handle zero earnings (valid data point)', () => {
      const school = { median_earnings_10_yrs: 0 };
      expect(getEarningsAfterYears(school as any, 10)).toBe(0);
    });
  });
});

describe('getDiversityPercentage', () => {
  const mockSchool = {
    demographics: {
      race_ethnicity: {
        hispanic: 0.25,
        black: 0.15,
        asian: 0.30,
        white: 0.25,
        aian: 0.02,
        nhpi: 0.01,
        two_or_more: 0.02,
      },
    },
  };

  it('should extract hispanic percentage', () => {
    expect(getDiversityPercentage(mockSchool as any, 'hispanic')).toBe(0.25);
  });

  it('should extract black percentage', () => {
    expect(getDiversityPercentage(mockSchool as any, 'black')).toBe(0.15);
  });

  it('should extract asian percentage', () => {
    expect(getDiversityPercentage(mockSchool as any, 'asian')).toBe(0.30);
  });

  it('should return 0 for missing ethnicity', () => {
    expect(getDiversityPercentage(mockSchool as any, 'unknown')).toBe(0);
  });

  it('should handle missing demographics object', () => {
    expect(getDiversityPercentage({} as any, 'hispanic')).toBe(0);
  });

  it('should handle null demographics', () => {
    const school = { demographics: null };
    expect(getDiversityPercentage(school as any, 'hispanic')).toBe(0);
  });

  it('should handle missing race_ethnicity', () => {
    const school = { demographics: {} };
    expect(getDiversityPercentage(school as any, 'hispanic')).toBe(0);
  });

  it('should handle malformed demographics (not an object)', () => {
    const school = { demographics: 'invalid' };
    expect(getDiversityPercentage(school as any, 'hispanic')).toBe(0);
  });

  it('should handle zero percentage (valid data)', () => {
    const school = {
      demographics: { race_ethnicity: { hispanic: 0 } },
    };
    expect(getDiversityPercentage(school as any, 'hispanic')).toBe(0);
  });
});

describe('getMajorKey', () => {
  it('should map Computer Science to computer', () => {
    expect(getMajorKey('Computer Science')).toBe('computer');
  });

  it('should map Engineering to engineering', () => {
    expect(getMajorKey('Engineering')).toBe('engineering');
  });

  it('should map Business to business_marketing', () => {
    expect(getMajorKey('Business')).toBe('business_marketing');
  });

  it('should map Biology to biological', () => {
    expect(getMajorKey('Biology')).toBe('biological');
  });

  it('should map Mathematics to mathematics', () => {
    expect(getMajorKey('Mathematics')).toBe('mathematics');
  });

  it('should map Psychology to psychology', () => {
    expect(getMajorKey('Psychology')).toBe('psychology');
  });

  it('should handle unmapped majors by converting to lowercase', () => {
    expect(getMajorKey('UnknownMajor')).toBe('unknownmajor');
  });

  it('should handle unmapped majors with spaces', () => {
    expect(getMajorKey('Some New Major')).toBe('some_new_major');
  });

  it('should map multiple variations of same major', () => {
    expect(getMajorKey('Business')).toBe('business_marketing');
    expect(getMajorKey('Business Administration')).toBe('business_marketing');
  });
});
