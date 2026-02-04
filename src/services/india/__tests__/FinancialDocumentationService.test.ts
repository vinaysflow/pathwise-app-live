import { describe, it, expect } from 'vitest';
import { FinancialDocumentationService } from '../FinancialDocumentationService';

describe('FinancialDocumentationService', () => {
  describe('getRequiredDocuments', () => {
    it('should return required documents with amounts', () => {
      const docs = FinancialDocumentationService.getRequiredDocuments(50000);
      const bank = docs.find(doc => doc.type === 'bank_statement');
      expect(bank?.required).toBe(true);
      expect(bank?.amountRequired).toBeGreaterThan(0);
    });
  });

  describe('calculateInternationalCost', () => {
    it('should apply international multipliers for public out-of-state', () => {
      const cost = FinancialDocumentationService.calculateInternationalCost(
        20000,
        2000,
        10000,
        true,
        false
      );
      expect(cost.tuition).toBeCloseTo(30000, 0);
      expect(cost.fees).toBeCloseTo(2400, 0);
      expect(cost.totalInINR).toBeGreaterThan(0);
    });
  });

  describe('validateFinancialDocuments', () => {
    it('should flag missing documents and insufficient funds', () => {
      const result = FinancialDocumentationService.validateFinancialDocuments(
        [
          { type: 'bank_statement', submitted: false },
          { type: 'affidavit', submitted: false },
        ],
        50000
      );
      expect(result.isValid).toBe(false);
      expect(result.missingDocuments.length).toBeGreaterThan(0);
    });

    it('should validate when required documents and funds are sufficient', () => {
      const result = FinancialDocumentationService.validateFinancialDocuments(
        [
          { type: 'bank_statement', submitted: true, amount: 70000 },
          { type: 'affidavit', submitted: true, amount: 70000 },
          { type: 'sponsor_letter', submitted: true },
        ],
        50000
      );
      expect(result.isValid).toBe(true);
      expect(result.insufficientFunds).toBe(false);
    });
  });

  describe('getFinancialAidOpportunities', () => {
    it('should include opportunities for international students', () => {
      const opportunities = FinancialDocumentationService.getFinancialAidOpportunities();
      expect(opportunities.length).toBeGreaterThan(0);
      expect(opportunities.some(item => item.forInternationalStudents)).toBe(true);
    });
  });
});
