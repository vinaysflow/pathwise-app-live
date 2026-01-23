/**
 * India Application Service
 * 
 * Provides school-specific requirements, Common App international section guidance,
 * recommendation letters, essay prompts, and fee waiver information for Indian students.
 */

import { logError } from '../../utils/monitoring';
import { supabase } from '../../lib/supabase';

export interface SchoolApplicationRequirements {
  schoolId: string;
  schoolName: string;
  commonApp: boolean;
  internationalSection: {
    required: boolean;
    documents: string[];
    notes: string;
  };
  recommendationLetters: {
    required: number;
    from: Array<'teacher' | 'counselor' | 'other'>;
    format: 'electronic' | 'mail' | 'both';
    deadline: string | null;
  };
  essayPrompts: Array<{
    prompt: string;
    wordLimit: number | null;
    required: boolean;
  }>;
  feeWaiver: {
    available: boolean;
    eligibility: string[];
    applicationMethod: string;
    deadline: string | null;
  };
  additionalRequirements: string[];
}

export interface CommonAppInternationalSection {
  sections: Array<{
    section: string;
    required: boolean;
    description: string;
    documents: string[];
  }>;
  tips: string[];
}

/**
 * India Application Service
 */
export class IndiaApplicationService {
  /**
   * Get school-specific application requirements
   */
  static async getSchoolRequirements(schoolId: string): Promise<SchoolApplicationRequirements | null> {
    try {
      // In a real implementation, this would query a database of school requirements
      // For now, return a template based on school type
      const { data: school, error } = await supabase
        .from('schools')
        .select('id, name, type, admissions_rate')
        .eq('id', schoolId)
        .single();

      if (error || !school) {
        logError(new Error('School not found'), {
          component: 'IndiaApplicationService',
          action: 'getSchoolRequirements',
          schoolId,
        });
        return null;
      }

      // Default requirements (would be customized per school in production)
      return {
        schoolId: school.id,
        schoolName: school.name,
        commonApp: true, // Most schools use Common App
        internationalSection: {
          required: true,
          documents: [
            'Financial certification form',
            'Bank statements',
            'Affidavit of support',
            'Passport copy',
            'English proficiency test scores (TOEFL/IELTS)',
          ],
          notes: 'International students must complete the international student section of Common App.',
        },
        recommendationLetters: {
          required: 2,
          from: ['teacher', 'counselor'],
          format: 'electronic',
          deadline: null,
        },
        essayPrompts: [
          {
            prompt: 'Why are you interested in this school?',
            wordLimit: 650,
            required: true,
          },
          {
            prompt: 'Describe a challenge you have overcome.',
            wordLimit: 500,
            required: false,
          },
        ],
        feeWaiver: {
          available: true,
          eligibility: [
            'Financial hardship',
            'Eligible for free/reduced lunch',
            'Family income below threshold',
          ],
          applicationMethod: 'Request through Common App or school website',
          deadline: null,
        },
        additionalRequirements: [
          'Official transcripts (with English translation if needed)',
          'Credential evaluation (WES/ECE) - check school requirements',
          'SAT/ACT scores (if required)',
          'TOEFL/IELTS scores (if English is not first language)',
        ],
      };
    } catch (error) {
      logError(error as Error, {
        component: 'IndiaApplicationService',
        action: 'getSchoolRequirements',
        schoolId,
      });
      return null;
    }
  }

  /**
   * Get Common App international section guidance
   */
  static getCommonAppInternationalSection(): CommonAppInternationalSection {
    return {
      sections: [
        {
          section: 'Financial Information',
          required: true,
          description: 'Provide detailed financial information to demonstrate ability to pay for education',
          documents: [
            'Bank statements (last 6 months)',
            'Affidavit of support',
            'Sponsor income documents',
            'Tax returns (if applicable)',
          ],
        },
        {
          section: 'Passport Information',
          required: true,
          description: 'Upload copy of passport bio page',
          documents: ['Passport copy (bio page)'],
        },
        {
          section: 'Visa Information',
          required: true,
          description: 'Indicate visa type you will need (F-1 for students)',
          documents: [],
        },
        {
          section: 'English Proficiency',
          required: true,
          description: 'Submit TOEFL/IELTS scores if English is not your first language',
          documents: [
            'TOEFL score report',
            'IELTS score report (alternative)',
          ],
        },
        {
          section: 'Academic Credentials',
          required: true,
          description: 'Submit official transcripts and credential evaluation if required',
          documents: [
            'Official transcripts',
            'Credential evaluation (WES/ECE) - if required',
            'English translations',
          ],
        },
      ],
      tips: [
        'Start early - international sections require additional documentation',
        'Ensure all documents are in English or have certified translations',
        'Bank statements should show sufficient funds for at least 1 year',
        'Submit documents well before deadlines to allow for processing time',
        'Keep copies of all submitted documents',
        'Contact school directly if you have questions about specific requirements',
      ],
    };
  }

  /**
   * Get recommendation letter requirements
   */
  static getRecommendationLetterRequirements(schoolId: string): {
    required: number;
    from: Array<'teacher' | 'counselor' | 'other'>;
    format: 'electronic' | 'mail' | 'both';
    tips: string[];
  } {
    return {
      required: 2,
      from: ['teacher', 'counselor'],
      format: 'electronic',
      tips: [
        'Ask teachers who know you well and can speak to your academic abilities',
        'Provide recommenders with your resume and list of achievements',
        'Give recommenders at least 3-4 weeks notice',
        'Follow up politely if deadlines are approaching',
        'Most schools prefer teachers from core subjects (Math, Science, English)',
        'Counselor recommendation is often required and provides school context',
      ],
    };
  }

  /**
   * Get essay prompts for a school
   */
  static async getEssayPrompts(schoolId: string): Promise<Array<{
    prompt: string;
    wordLimit: number | null;
    required: boolean;
    tips: string[];
  }> | null> {
    try {
      // In a real implementation, this would query school-specific prompts
      // For now, return common prompts
      return [
        {
          prompt: 'Why are you interested in this school?',
          wordLimit: 650,
          required: true,
          tips: [
            'Research the school thoroughly - mention specific programs, professors, or opportunities',
            'Connect your goals to what the school offers',
            'Be specific and authentic',
            'Show you understand the school\'s values and culture',
          ],
        },
        {
          prompt: 'Describe a challenge you have overcome.',
          wordLimit: 500,
          required: false,
          tips: [
            'Focus on growth and learning, not just the challenge',
            'Show resilience and problem-solving skills',
            'Be honest and reflective',
            'Connect the experience to your future goals',
          ],
        },
        {
          prompt: 'What do you hope to contribute to our campus community?',
          wordLimit: 400,
          required: false,
          tips: [
            'Think about your unique background and experiences',
            'Consider how you can contribute to diversity and inclusion',
            'Mention specific clubs, activities, or initiatives you\'re interested in',
            'Show enthusiasm for being part of the community',
          ],
        },
      ];
    } catch (error) {
      logError(error as Error, {
        component: 'IndiaApplicationService',
        action: 'getEssayPrompts',
        schoolId,
      });
      return null;
    }
  }

  /**
   * Get fee waiver information
   */
  static getFeeWaiverInfo(schoolId: string): {
    available: boolean;
    eligibility: string[];
    applicationMethod: string;
    tips: string[];
  } {
    return {
      available: true,
      eligibility: [
        'Financial hardship',
        'Eligible for free/reduced lunch program',
        'Family income below school\'s threshold',
        'Receiving government assistance',
        'Orphan or ward of the state',
      ],
      applicationMethod: 'Request through Common App fee waiver section or contact school directly',
      tips: [
        'Apply early - fee waivers can take time to process',
        'Have documentation ready (tax returns, income statements)',
        'Some schools have automatic fee waivers for certain criteria',
        'International students may have different eligibility requirements',
        'Contact school financial aid office if unsure about eligibility',
      ],
    };
  }

  /**
   * Get application checklist for Indian students
   */
  static getApplicationChecklist(schoolId: string): Array<{
    item: string;
    required: boolean;
    deadline: string | null;
    status: 'not_started' | 'in_progress' | 'completed';
  }> {
    return [
      {
        item: 'Complete Common App profile',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Fill out international student section',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Request recommendation letters',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Write and review essays',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Submit official transcripts',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Submit credential evaluation (if required)',
        required: false,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Submit test scores (SAT/ACT, TOEFL/IELTS)',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Submit financial documents',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Pay application fee or request fee waiver',
        required: true,
        deadline: null,
        status: 'not_started',
      },
      {
        item: 'Submit application before deadline',
        required: true,
        deadline: null,
        status: 'not_started',
      },
    ];
  }

  /**
   * Validate application completeness
   */
  static validateApplicationCompleteness(
    checklist: Array<{ item: string; required: boolean; status: string }>
  ): {
    isComplete: boolean;
    missingItems: string[];
    completionPercentage: number;
  } {
    const requiredItems = checklist.filter(item => item.required);
    const completedRequired = requiredItems.filter(item => item.status === 'completed');
    const missingItems = requiredItems
      .filter(item => item.status !== 'completed')
      .map(item => item.item);

    const completionPercentage = requiredItems.length > 0
      ? Math.round((completedRequired.length / requiredItems.length) * 100)
      : 100;

    return {
      isComplete: missingItems.length === 0,
      missingItems,
      completionPercentage,
    };
  }
}
