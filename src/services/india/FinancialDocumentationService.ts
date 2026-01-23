/**
 * Financial Documentation Service
 * 
 * Manages financial documentation requirements for Indian international students:
 * - Bank statements
 * - Affidavit of support
 * - Financial aid opportunities
 * - Cost calculator with international fees
 */

import { logError } from '../../utils/monitoring';

export interface FinancialDocument {
  type: 'bank_statement' | 'affidavit' | 'scholarship_letter' | 'sponsor_letter' | 'tax_documents';
  required: boolean;
  description: string;
  format: 'original' | 'certified_copy' | 'notarized';
  validityPeriod: string; // e.g., "6 months"
  amountRequired: number | null; // Minimum amount in USD
}

export interface AffidavitOfSupport {
  sponsorName: string;
  sponsorRelationship: string;
  sponsorIncome: number;
  sponsorAssets: number;
  totalSupportAmount: number;
  notarized: boolean;
  requiredDocuments: string[];
}

export interface InternationalCostBreakdown {
  tuition: number;
  fees: number;
  roomAndBoard: number;
  booksSupplies: number;
  healthInsurance: number;
  personalExpenses: number;
  travel: number;
  totalFirstYear: number;
  totalFourYears: number;
  currency: 'USD';
  exchangeRate: number; // USD to INR
  totalInINR: number;
}

export interface FinancialAidOpportunity {
  name: string;
  type: 'scholarship' | 'grant' | 'loan' | 'work_study';
  amount: number;
  eligibility: string[];
  applicationDeadline: string | null;
  website: string;
  forInternationalStudents: boolean;
}

/**
 * Financial Documentation Service
 */
export class FinancialDocumentationService {
  /**
   * Get required financial documents for visa application
   */
  static getRequiredDocuments(totalCost: number): FinancialDocument[] {
    return [
      {
        type: 'bank_statement',
        required: true,
        description: 'Bank statements showing sufficient funds for at least 1 year of study',
        format: 'certified_copy',
        validityPeriod: '6 months',
        amountRequired: totalCost * 1.2, // 20% buffer
      },
      {
        type: 'affidavit',
        required: true,
        description: 'Affidavit of Support (Form I-134) from sponsor',
        format: 'notarized',
        validityPeriod: '6 months',
        amountRequired: totalCost * 1.2,
      },
      {
        type: 'sponsor_letter',
        required: true,
        description: 'Letter from sponsor explaining relationship and commitment',
        format: 'original',
        validityPeriod: '6 months',
        amountRequired: null,
      },
      {
        type: 'tax_documents',
        required: false,
        description: 'Income tax returns from sponsor (last 2-3 years)',
        format: 'certified_copy',
        validityPeriod: '1 year',
        amountRequired: null,
      },
      {
        type: 'scholarship_letter',
        required: false,
        description: 'Scholarship award letters (if applicable)',
        format: 'original',
        validityPeriod: '1 year',
        amountRequired: null,
      },
    ];
  }

  /**
   * Calculate total cost with international fees
   */
  static calculateInternationalCost(
    baseTuition: number,
    baseFees: number,
    roomAndBoard: number,
    isPublic: boolean,
    isInState: boolean = false
  ): InternationalCostBreakdown {
    try {
      // International students typically pay out-of-state tuition
      const tuition = isPublic && !isInState ? baseTuition * 1.5 : baseTuition; // Rough estimate
      const fees = baseFees * 1.2; // International fees typically 20% higher
      const booksSupplies = 1200; // Estimated annual
      const healthInsurance = 2000; // Required for international students
      const personalExpenses = 3000; // Estimated annual
      const travel = 2000; // Round trip India-US

      const totalFirstYear = tuition + fees + roomAndBoard + booksSupplies + healthInsurance + personalExpenses + travel;
      const totalFourYears = totalFirstYear * 4;

      // Current exchange rate (approximate, should be fetched from API)
      const exchangeRate = 83; // USD to INR (approximate)
      const totalInINR = totalFourYears * exchangeRate;

      return {
        tuition,
        fees,
        roomAndBoard,
        booksSupplies,
        healthInsurance,
        personalExpenses,
        travel,
        totalFirstYear,
        totalFourYears,
        currency: 'USD',
        exchangeRate,
        totalInINR: Math.round(totalInINR),
      };
    } catch (error) {
      logError(error as Error, {
        component: 'FinancialDocumentationService',
        action: 'calculateInternationalCost',
      });
      // Return default breakdown
      return {
        tuition: baseTuition,
        fees: baseFees,
        roomAndBoard,
        booksSupplies: 1200,
        healthInsurance: 2000,
        personalExpenses: 3000,
        travel: 2000,
        totalFirstYear: baseTuition + baseFees + roomAndBoard + 8200,
        totalFourYears: (baseTuition + baseFees + roomAndBoard + 8200) * 4,
        currency: 'USD',
        exchangeRate: 83,
        totalInINR: 0,
      };
    }
  }

  /**
   * Generate affidavit of support template
   */
  static generateAffidavitTemplate(
    sponsorName: string,
    sponsorRelationship: string,
    totalCost: number
  ): AffidavitOfSupport {
    return {
      sponsorName,
      sponsorRelationship,
      sponsorIncome: 0, // To be filled by user
      sponsorAssets: 0, // To be filled by user
      totalSupportAmount: totalCost * 1.2, // 20% buffer
      notarized: false,
      requiredDocuments: [
        'Bank statements (last 6 months)',
        'Income tax returns (last 2-3 years)',
        'Employment letter',
        'Property documents (if applicable)',
        'Investment statements (if applicable)',
      ],
    };
  }

  /**
   * Get financial aid opportunities for Indian students
   */
  static getFinancialAidOpportunities(): FinancialAidOpportunity[] {
    return [
      {
        name: 'Fulbright-Nehru Master\'s Fellowships',
        type: 'scholarship',
        amount: 50000, // Approximate
        eligibility: [
          'Indian citizen',
          'Bachelor\'s degree',
          'Minimum 55% marks',
          'Age limit: 30 years',
        ],
        applicationDeadline: 'June 1', // Approximate
        website: 'https://www.usief.org.in',
        forInternationalStudents: true,
      },
      {
        name: 'Tata Scholarship (Cornell)',
        type: 'scholarship',
        amount: 25000, // Annual
        eligibility: [
          'Indian citizen',
          'Admitted to Cornell',
          'Financial need',
        ],
        applicationDeadline: null,
        website: 'https://www.cornell.edu',
        forInternationalStudents: true,
      },
      {
        name: 'Inlaks Shivdasani Foundation Scholarships',
        type: 'scholarship',
        amount: 100000, // Total
        eligibility: [
          'Indian citizen',
          'Age limit: 30 years',
          'Strong academic record',
        ],
        applicationDeadline: 'March 31',
        website: 'https://www.inlaksfoundation.org',
        forInternationalStudents: true,
      },
      {
        name: 'Aga Khan Foundation International Scholarship',
        type: 'scholarship',
        amount: 50000, // Approximate
        eligibility: [
          'From select countries (including India)',
          'Merit-based',
          'Financial need',
        ],
        applicationDeadline: 'March 31',
        website: 'https://www.akdn.org',
        forInternationalStudents: true,
      },
      {
        name: 'Education Loan (SBI/PNB)',
        type: 'loan',
        amount: 200000, // Maximum
        eligibility: [
          'Indian citizen',
          'Admission to recognized US university',
          'Co-applicant required',
        ],
        applicationDeadline: null,
        website: 'https://www.sbi.co.in',
        forInternationalStudents: true,
      },
    ];
  }

  /**
   * Validate financial documents completeness
   */
  static validateFinancialDocuments(
    documents: Array<{ type: string; submitted: boolean; amount?: number }>,
    requiredAmount: number
  ): {
    isValid: boolean;
    missingDocuments: string[];
    insufficientFunds: boolean;
    warnings: string[];
  } {
    const required = this.getRequiredDocuments(requiredAmount);
    const missingDocuments: string[] = [];
    let totalAmount = 0;
    const warnings: string[] = [];

    for (const reqDoc of required) {
      if (reqDoc.required) {
        const submitted = documents.find(d => d.type === reqDoc.type && d.submitted);
        if (!submitted) {
          missingDocuments.push(reqDoc.type);
        }
        if (submitted && reqDoc.amountRequired && documents.find(d => d.type === reqDoc.type)?.amount) {
          totalAmount += documents.find(d => d.type === reqDoc.type)!.amount || 0;
        }
      }
    }

    const insufficientFunds = totalAmount > 0 && totalAmount < requiredAmount * 1.1; // 10% buffer

    if (insufficientFunds) {
      warnings.push(`Total funds ($${totalAmount.toLocaleString()}) may be insufficient. Recommended: $${(requiredAmount * 1.2).toLocaleString()}`);
    }

    return {
      isValid: missingDocuments.length === 0 && !insufficientFunds,
      missingDocuments,
      insufficientFunds,
      warnings,
    };
  }

  /**
   * Get bank statement requirements
   */
  static getBankStatementRequirements(): {
    validityPeriod: string;
    minimumBalance: number | null;
    format: string;
    requiredInformation: string[];
  } {
    return {
      validityPeriod: '6 months',
      minimumBalance: null, // Depends on school
      format: 'certified_copy',
      requiredInformation: [
        'Account holder name',
        'Account number',
        'Bank name and address',
        'Statement period (last 6 months)',
        'Current balance',
        'Average balance',
        'Bank seal/stamp',
      ],
    };
  }
}
