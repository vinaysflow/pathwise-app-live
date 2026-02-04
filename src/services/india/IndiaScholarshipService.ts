/**
 * India Scholarship Service
 * 
 * Provides India-specific scholarships for international students:
 * - Fulbright-Nehru
 * - Tata Scholarships
 * - Inlaks Foundation
 * - Aga Khan Foundation
 * - And more
 */

import { logError } from '../../utils/monitoring';
import { supabase } from '../../lib/supabase';

export interface IndiaScholarship {
  id: string;
  name: string;
  organization: string;
  amount_min: number;
  amount_max: number;
  deadline: string | null;
  application_opens: string | null;
  eligibility_criteria: {
    citizenship: string[];
    age_limit?: number;
    academic_requirements: string[];
    financial_need?: boolean;
    other: string[];
  };
  requirements: string[];
  essay_required: boolean;
  estimated_hours: number;
  effort_level: 'low' | 'medium' | 'high';
  categories: string[];
  scholarship_type: 'national' | 'foundation' | 'institutional';
  description: string;
  website_url: string;
  for_international_students: boolean;
  specifically_for_india: boolean;
}

/**
 * India Scholarship Service
 */
export class IndiaScholarshipService {
  /**
   * Get all India-specific scholarships
   */
  static async getIndiaScholarships(): Promise<IndiaScholarship[]> {
    try {
      const { data, error } = await supabase
        .from('scholarships')
        .select('*')
        .eq('specifically_for_india', true)
        .or('for_international_students.eq.true,specifically_for_india.eq.true')
        .order('amount_max', { ascending: false });

      if (error) {
        logError(new Error('Failed to fetch India scholarships'), {
          component: 'IndiaScholarshipService',
          action: 'getIndiaScholarships',
          error: error.message,
        });
        return this.getDefaultIndiaScholarships();
      }

      return (data || []) as IndiaScholarship[];
    } catch (error) {
      logError(error as Error, {
        component: 'IndiaScholarshipService',
        action: 'getIndiaScholarships',
      });
      return this.getDefaultIndiaScholarships();
    }
  }

  /**
   * Get default India scholarships (fallback if database query fails)
   */
  static getDefaultIndiaScholarships(): IndiaScholarship[] {
    return [
      {
        id: 'fulbright-nehru-masters',
        name: 'Fulbright-Nehru Master\'s Fellowships',
        organization: 'USIEF (United States-India Educational Foundation)',
        amount_min: 40000,
        amount_max: 60000,
        deadline: 'June 1',
        application_opens: 'February 1',
        eligibility_criteria: {
          citizenship: ['India'],
          age_limit: 30,
          academic_requirements: [
            'Bachelor\'s degree',
            'Minimum 55% marks',
            '3 years work experience (preferred)',
          ],
          financial_need: false,
          other: ['Strong academic record', 'Leadership potential'],
        },
        requirements: [
          'Online application',
          'Academic transcripts',
          '3 recommendation letters',
          'Statement of purpose',
          'English proficiency test scores',
        ],
        essay_required: true,
        estimated_hours: 20,
        effort_level: 'high',
        categories: ['merit', 'fellowship', 'graduate'],
        scholarship_type: 'national',
        description: 'Fully funded master\'s degree fellowships for Indian students to study in the US. Covers tuition, living expenses, and travel.',
        website_url: 'https://www.usief.org.in',
        for_international_students: true,
        specifically_for_india: true,
      },
      {
        id: 'tata-cornell',
        name: 'Tata Scholarship (Cornell University)',
        organization: 'Tata Education and Development Trust',
        amount_min: 20000,
        amount_max: 30000,
        deadline: null, // Rolling with admission
        application_opens: null,
        eligibility_criteria: {
          citizenship: ['India'],
          academic_requirements: [
            'Admitted to Cornell University',
            'Financial need',
            'Strong academic record',
          ],
          financial_need: true,
          other: [],
        },
        requirements: [
          'Cornell admission',
          'Financial aid application',
          'Supporting documents',
        ],
        essay_required: false,
        estimated_hours: 5,
        effort_level: 'low',
        categories: ['institutional', 'need-based'],
        scholarship_type: 'institutional',
        description: 'Annual scholarship for Indian students at Cornell University. Covers significant portion of tuition.',
        website_url: 'https://www.cornell.edu',
        for_international_students: true,
        specifically_for_india: true,
      },
      {
        id: 'inlaks-foundation',
        name: 'Inlaks Shivdasani Foundation Scholarships',
        organization: 'Inlaks Shivdasani Foundation',
        amount_min: 80000,
        amount_max: 120000,
        deadline: 'March 31',
        application_opens: 'January 1',
        eligibility_criteria: {
          citizenship: ['India'],
          age_limit: 30,
          academic_requirements: [
            'Strong academic record',
            'Bachelor\'s degree',
          ],
          financial_need: false,
          other: ['Outstanding achievement in chosen field'],
        },
        requirements: [
          'Application form',
          'Academic transcripts',
          'Recommendation letters',
          'Statement of purpose',
          'Portfolio/work samples (if applicable)',
        ],
        essay_required: true,
        estimated_hours: 15,
        effort_level: 'high',
        categories: ['merit', 'fellowship'],
        scholarship_type: 'foundation',
        description: 'Prestigious scholarships for Indian students pursuing graduate studies abroad. Covers tuition, living expenses, and travel.',
        website_url: 'https://www.inlaksfoundation.org',
        for_international_students: true,
        specifically_for_india: true,
      },
      {
        id: 'aga-khan-foundation',
        name: 'Aga Khan Foundation International Scholarship',
        organization: 'Aga Khan Foundation',
        amount_min: 30000,
        amount_max: 50000,
        deadline: 'March 31',
        application_opens: 'January 1',
        eligibility_criteria: {
          citizenship: ['India', 'Bangladesh', 'Pakistan', 'Afghanistan', 'Tajikistan', 'Kyrgyzstan', 'Syria', 'Egypt', 'Kenya', 'Tanzania', 'Uganda', 'Madagascar', 'Mozambique'],
          academic_requirements: [
            'Strong academic record',
            'Admission to recognized university',
          ],
          financial_need: true,
          other: ['Merit-based with financial need consideration'],
        },
        requirements: [
          'Application form',
          'Academic transcripts',
          'Admission letter',
          'Financial need documentation',
          'Recommendation letters',
        ],
        essay_required: true,
        estimated_hours: 12,
        effort_level: 'medium',
        categories: ['merit', 'need-based'],
        scholarship_type: 'foundation',
        description: 'Merit and need-based scholarships for outstanding students from select countries including India.',
        website_url: 'https://www.akdn.org',
        for_international_students: true,
        specifically_for_india: true,
      },
      {
        id: 'narotam-sekhsaria',
        name: 'Narotam Sekhsaria Foundation Scholarships',
        organization: 'Narotam Sekhsaria Foundation',
        amount_min: 50000,
        amount_max: 80000,
        deadline: 'March 15',
        application_opens: 'January 1',
        eligibility_criteria: {
          citizenship: ['India'],
          age_limit: 30,
          academic_requirements: [
            'Strong academic record',
            'Bachelor\'s degree',
          ],
          financial_need: false,
          other: ['Leadership potential'],
        },
        requirements: [
          'Application form',
          'Academic transcripts',
          'Recommendation letters',
          'Statement of purpose',
        ],
        essay_required: true,
        estimated_hours: 15,
        effort_level: 'high',
        categories: ['merit', 'leadership'],
        scholarship_type: 'foundation',
        description: 'Merit-based scholarships for Indian students pursuing postgraduate studies. Focus on academic excellence and leadership.',
        website_url: 'https://www.nsfoundation.co.in',
        for_international_students: true,
        specifically_for_india: true,
      },
      {
        id: 'jntata-endowment',
        name: 'JN Tata Endowment Scholarship',
        organization: 'JN Tata Endowment',
        amount_min: 10000,
        amount_max: 25000,
        deadline: 'March 15',
        application_opens: 'January 1',
        eligibility_criteria: {
          citizenship: ['India'],
          age_limit: 45,
          academic_requirements: [
            'Strong academic record',
            'Admission to recognized university',
          ],
          financial_need: false,
          other: [],
        },
        requirements: [
          'Application form',
          'Academic transcripts',
          'Admission letter',
          'Recommendation letters',
        ],
        essay_required: true,
        estimated_hours: 10,
        effort_level: 'medium',
        categories: ['merit'],
        scholarship_type: 'foundation',
        description: 'Loan scholarships for Indian students pursuing higher studies abroad. Low interest rates and flexible repayment.',
        website_url: 'https://www.jntataendowment.org',
        for_international_students: true,
        specifically_for_india: true,
      },
    ];
  }

  /**
   * Match India scholarships to student profile
   */
  static matchToProfile(
    student: {
      residency_country?: string | null;
      age?: number | null;
      gpa?: number | null;
      financial_need?: boolean;
    },
    scholarships: IndiaScholarship[]
  ): IndiaScholarship[] {
    try {
      return scholarships.filter(scholarship => {
        // Check citizenship
        if (scholarship.eligibility_criteria.citizenship.length > 0) {
          const studentCountry = student.residency_country || 'US';
          if (!scholarship.eligibility_criteria.citizenship.includes(studentCountry)) {
            return false;
          }
        }

        // Check age limit
        if (scholarship.eligibility_criteria.age_limit && student.age) {
          if (student.age > scholarship.eligibility_criteria.age_limit) {
            return false;
          }
        }

        // Check financial need
        if (scholarship.eligibility_criteria.financial_need !== undefined) {
          if (scholarship.eligibility_criteria.financial_need && !student.financial_need) {
            return false;
          }
        }

        // Check GPA (if specified)
        if (scholarship.eligibility_criteria.academic_requirements.some(req => req.includes('GPA'))) {
          // Would need to parse GPA requirement - simplified for now
          if (student.gpa && student.gpa < 3.0) {
            return false; // Conservative check
          }
        }

        return true;
      });
    } catch (error) {
      logError(error as Error, {
        component: 'IndiaScholarshipService',
        action: 'matchToProfile',
      });
      return [];
    }
  }

  /**
   * Get scholarships by deadline urgency
   */
  static getByUrgency(scholarships: IndiaScholarship[]): {
    urgent: IndiaScholarship[];
    upcoming: IndiaScholarship[];
    future: IndiaScholarship[];
  } {
    const today = new Date();
    const urgent: IndiaScholarship[] = [];
    const upcoming: IndiaScholarship[] = [];
    const future: IndiaScholarship[] = [];

    for (const scholarship of scholarships) {
      if (!scholarship.deadline) {
        future.push(scholarship);
        continue;
      }

      const deadline = new Date(scholarship.deadline);
      const daysUntil = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (daysUntil < 0) {
        // Past deadline - skip
        continue;
      } else if (daysUntil <= 30) {
        urgent.push(scholarship);
      } else if (daysUntil <= 90) {
        upcoming.push(scholarship);
      } else {
        future.push(scholarship);
      }
    }

    return { urgent, upcoming, future };
  }
}
