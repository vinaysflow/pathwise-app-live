/**
 * Visa Tracking Service
 * 
 * Manages F-1 visa timeline, I-20 request tracking, SEVIS ID management,
 * and visa interview preparation for Indian international students.
 */

import { supabase } from '../../lib/supabase';
import { logError } from '../../utils/monitoring';

export interface VisaStatus {
  id: string;
  user_id: string;
  sevis_id: string | null;
  i20_status: 'not_requested' | 'requested' | 'issued' | 'received';
  i20_request_date: string | null;
  i20_issue_date: string | null;
  i20_receive_date: string | null;
  visa_status: 'not_applied' | 'applied' | 'interview_scheduled' | 'approved' | 'rejected';
  visa_application_date: string | null;
  visa_interview_date: string | null;
  visa_decision_date: string | null;
  school_id: string | null;
  school_name: string | null;
  financial_docs_submitted: boolean;
  financial_docs_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisaTimeline {
  currentStep: string;
  nextSteps: Array<{
    step: string;
    deadline: string;
    daysUntil: number;
    status: 'pending' | 'in_progress' | 'completed' | 'overdue';
    description: string;
  }>;
  criticalDeadlines: Array<{
    name: string;
    date: string;
    daysUntil: number;
    isOverdue: boolean;
  }>;
}

export interface SEVISInfo {
  sevis_id: string;
  school_code: string;
  program_start_date: string;
  program_end_date: string;
  status: 'active' | 'pending' | 'completed';
}

/**
 * Visa Tracking Service
 */
export class VisaTrackingService {
  /**
   * Get visa status for a user
   */
  static async getVisaStatus(userId: string): Promise<VisaStatus | null> {
    try {
      const { data, error } = await supabase
        .from('visa_tracking')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        logError(new Error('Failed to fetch visa status'), {
          component: 'VisaTrackingService',
          action: 'getVisaStatus',
          userId,
          error: error.message,
        });
        return null;
      }

      return data as VisaStatus | null;
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'getVisaStatus',
        userId,
      });
      return null;
    }
  }

  /**
   * Create or update visa status
   */
  static async upsertVisaStatus(
    userId: string,
    visaData: Partial<VisaStatus>
  ): Promise<VisaStatus | null> {
    try {
      const existing = await this.getVisaStatus(userId);

      const dataToUpsert = {
        ...visaData,
        user_id: userId,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from('visa_tracking')
          .update(dataToUpsert)
          .eq('id', existing.id)
          .select()
          .single();

        if (error) {
          logError(new Error('Failed to update visa status'), {
            component: 'VisaTrackingService',
            action: 'upsertVisaStatus',
            userId,
            error: error.message,
          });
          return null;
        }

        return data as VisaStatus;
      } else {
        // Create new
        const { data, error } = await supabase
          .from('visa_tracking')
          .insert({
            ...dataToUpsert,
            created_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          logError(new Error('Failed to create visa status'), {
            component: 'VisaTrackingService',
            action: 'upsertVisaStatus',
            userId,
            error: error.message,
          });
          return null;
        }

        return data as VisaStatus;
      }
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'upsertVisaStatus',
        userId,
      });
      return null;
    }
  }

  /**
   * Request I-20 from school
   */
  static async requestI20(
    userId: string,
    schoolId: string,
    schoolName: string
  ): Promise<boolean> {
    try {
      const result = await this.upsertVisaStatus(userId, {
        school_id: schoolId,
        school_name: schoolName,
        i20_status: 'requested',
        i20_request_date: new Date().toISOString(),
      });

      return result !== null;
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'requestI20',
        userId,
        schoolId,
      });
      return false;
    }
  }

  /**
   * Update SEVIS ID
   */
  static async updateSEVISId(userId: string, sevisId: string): Promise<boolean> {
    try {
      const result = await this.upsertVisaStatus(userId, {
        sevis_id: sevisId,
      });

      return result !== null;
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'updateSEVISId',
        userId,
      });
      return false;
    }
  }

  /**
   * Get visa timeline with deadlines
   */
  static async getVisaTimeline(userId: string, programStartDate: string): Promise<VisaTimeline | null> {
    try {
      const visaStatus = await this.getVisaStatus(userId);
      if (!visaStatus) {
        return null;
      }

      const programStart = new Date(programStartDate);
      const today = new Date();
      const nextSteps: VisaTimeline['nextSteps'] = [];
      const criticalDeadlines: VisaTimeline['criticalDeadlines'] = [];

      // I-20 Request (should be 4-6 months before program start)
      const i20RequestDeadline = new Date(programStart);
      i20RequestDeadline.setMonth(i20RequestDeadline.getMonth() - 5);
      
      if (!visaStatus.i20_request_date) {
        nextSteps.push({
          step: 'Request I-20 from School',
          deadline: i20RequestDeadline.toISOString(),
          daysUntil: Math.ceil((i20RequestDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          status: today > i20RequestDeadline ? 'overdue' : 'pending',
          description: 'Contact school to request I-20 form. Required for F-1 visa application.',
        });
        criticalDeadlines.push({
          name: 'I-20 Request Deadline',
          date: i20RequestDeadline.toISOString(),
          daysUntil: Math.ceil((i20RequestDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          isOverdue: today > i20RequestDeadline,
        });
      }

      // I-20 Receipt (should be 3-4 months before program start)
      const i20ReceiveDeadline = new Date(programStart);
      i20ReceiveDeadline.setMonth(i20ReceiveDeadline.getMonth() - 3);
      
      if (visaStatus.i20_status !== 'received') {
        nextSteps.push({
          step: 'Receive I-20 from School',
          deadline: i20ReceiveDeadline.toISOString(),
          daysUntil: Math.ceil((i20ReceiveDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          status: visaStatus.i20_status === 'requested' ? 'in_progress' : 'pending',
          description: 'I-20 form should arrive 3-4 months before program start.',
        });
      }

      // Visa Application (should be 2-3 months before program start)
      const visaAppDeadline = new Date(programStart);
      visaAppDeadline.setMonth(visaAppDeadline.getMonth() - 2);
      
      if (visaStatus.visa_status === 'not_applied') {
        nextSteps.push({
          step: 'Apply for F-1 Visa',
          deadline: visaAppDeadline.toISOString(),
          daysUntil: Math.ceil((visaAppDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          status: today > visaAppDeadline ? 'overdue' : 'pending',
          description: 'Complete DS-160 form and pay visa fee. Schedule interview at US consulate.',
        });
        criticalDeadlines.push({
          name: 'Visa Application Deadline',
          date: visaAppDeadline.toISOString(),
          daysUntil: Math.ceil((visaAppDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          isOverdue: today > visaAppDeadline,
        });
      }

      // Visa Interview (should be 1-2 months before program start)
      const visaInterviewDeadline = new Date(programStart);
      visaInterviewDeadline.setMonth(visaInterviewDeadline.getMonth() - 1);
      
      if (visaStatus.visa_status === 'applied' && !visaStatus.visa_interview_date) {
        nextSteps.push({
          step: 'Schedule Visa Interview',
          deadline: visaInterviewDeadline.toISOString(),
          daysUntil: Math.ceil((visaInterviewDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
          status: 'pending',
          description: 'Schedule interview at US consulate. Bring all required documents.',
        });
      }

      // Determine current step
      let currentStep = 'Getting Started';
      if (visaStatus.visa_status === 'approved') {
        currentStep = 'Visa Approved - Ready to Travel';
      } else if (visaStatus.visa_interview_date) {
        currentStep = 'Visa Interview Scheduled';
      } else if (visaStatus.visa_status === 'applied') {
        currentStep = 'Visa Application Submitted';
      } else if (visaStatus.i20_status === 'received') {
        currentStep = 'I-20 Received - Apply for Visa';
      } else if (visaStatus.i20_status === 'requested') {
        currentStep = 'Waiting for I-20';
      } else {
        currentStep = 'Request I-20 from School';
      }

      return {
        currentStep,
        nextSteps,
        criticalDeadlines,
      };
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'getVisaTimeline',
        userId,
      });
      return null;
    }
  }

  /**
   * Get visa interview preparation checklist
   */
  static getVisaInterviewChecklist(): Array<{
    item: string;
    required: boolean;
    description: string;
  }> {
    return [
      {
        item: 'Valid Passport',
        required: true,
        description: 'Passport must be valid for at least 6 months beyond program end date',
      },
      {
        item: 'I-20 Form',
        required: true,
        description: 'Original I-20 form from school (signed by you and school official)',
      },
      {
        item: 'DS-160 Confirmation',
        required: true,
        description: 'Confirmation page from DS-160 visa application form',
      },
      {
        item: 'Visa Application Fee Receipt',
        required: true,
        description: 'Receipt showing payment of $185 SEVIS fee',
      },
      {
        item: 'Financial Documents',
        required: true,
        description: 'Bank statements, affidavit of support, scholarship letters (if applicable)',
      },
      {
        item: 'Academic Documents',
        required: true,
        description: 'Transcripts, diplomas, test scores (SAT, TOEFL, IELTS)',
      },
      {
        item: 'Proof of Ties to India',
        required: true,
        description: 'Documents showing strong ties to India (property, family, job offers)',
      },
      {
        item: 'Passport Photos',
        required: true,
        description: 'Recent passport-sized photos meeting US visa requirements',
      },
      {
        item: 'Interview Appointment Letter',
        required: true,
        description: 'Confirmation of interview appointment',
      },
    ];
  }

  /**
   * Get SEVIS information
   */
  static async getSEVISInfo(userId: string): Promise<SEVISInfo | null> {
    try {
      const visaStatus = await this.getVisaStatus(userId);
      if (!visaStatus || !visaStatus.sevis_id) {
        return null;
      }

      // In a real implementation, this would query SEVIS database
      // For now, return basic info from visa status
      return {
        sevis_id: visaStatus.sevis_id,
        school_code: '', // Would come from school data
        program_start_date: '', // Would come from application
        program_end_date: '', // Would come from application
        status: 'active',
      };
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTrackingService',
        action: 'getSEVISInfo',
        userId,
      });
      return null;
    }
  }
}
