/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IndiaStudentDashboard from '../IndiaStudentDashboard';

const storageMocks = vi.hoisted(() => ({
  load: vi.fn(),
}));

const visaMocks = vi.hoisted(() => ({
  getVisaStatus: vi.fn(),
  getVisaTimeline: vi.fn(),
  requestI20: vi.fn(),
  updateSEVISId: vi.fn(),
  getVisaInterviewChecklist: vi.fn(),
}));

const credentialMocks = vi.hoisted(() => ({
  convertGradeToGPA: vi.fn(),
  getEvaluationServices: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
    isAuthenticated: true,
    profileCompleted: true,
    loading: false,
    profile: {
      grade: '11th',
      residency_country: 'US',
      state: 'CA'
    }
  }),
}));

vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: storageMocks.load,
  },
}));

vi.mock('../../services/india/VisaTrackingService', () => ({
  VisaTrackingService: {
    getVisaStatus: visaMocks.getVisaStatus,
    getVisaTimeline: visaMocks.getVisaTimeline,
    requestI20: visaMocks.requestI20,
    updateSEVISId: visaMocks.updateSEVISId,
    getVisaInterviewChecklist: visaMocks.getVisaInterviewChecklist,
  },
}));

vi.mock('../../services/india/CredentialEvaluationService', () => ({
  CredentialEvaluationService: {
    convertGradeToGPA: credentialMocks.convertGradeToGPA,
    getEvaluationServices: credentialMocks.getEvaluationServices,
  },
}));

describe('IndiaStudentDashboard Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMocks.load.mockReturnValue({
      grade: '11th',
      residency_country: 'US',
      state: 'CA',
      profile_complete: true,
      sat_test_date: '2026-03-01T00:00:00Z',
      toefl_test_date: '2026-05-01T00:00:00Z',
    });

    visaMocks.getVisaStatus.mockResolvedValue({
      id: 'visa-1',
      user_id: 'user-1',
      sevis_id: 'S123',
      i20_status: 'requested',
      i20_request_date: new Date().toISOString(),
      i20_issue_date: null,
      i20_receive_date: null,
      visa_status: 'applied',
      visa_application_date: null,
      visa_interview_date: null,
      visa_decision_date: null,
      school_id: 'school-1',
      school_name: 'Test University',
      financial_docs_submitted: false,
      financial_docs_date: null,
      notes: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    visaMocks.getVisaTimeline.mockResolvedValue({
      currentStep: 'Waiting for I-20',
      nextSteps: [
        {
          step: 'Request I-20 from School',
          deadline: new Date().toISOString(),
          daysUntil: 10,
          status: 'pending',
          description: 'Contact school to request I-20 form.',
        },
      ],
      criticalDeadlines: [],
    });

    visaMocks.getVisaInterviewChecklist.mockReturnValue([
      { item: 'Valid Passport', required: true, description: 'Passport valid 6 months' },
    ]);

    credentialMocks.convertGradeToGPA.mockReturnValue({
      indianGrade: '85',
      indianSystem: 'CBSE',
      usGpa: 3.7,
      usGrade: 'A',
      confidence: 'high',
    });

    credentialMocks.getEvaluationServices.mockReturnValue([
      {
        evaluationService: 'WES',
        required: true,
        processingTime: '4-6 weeks',
        cost: 205,
        documentsRequired: ['Transcripts'],
        website: 'https://wes.org',
        description: 'Credential evaluation',
      },
    ]);
  });

  it('should render visa tab and checklist', async () => {
    render(<IndiaStudentDashboard />);

    expect(await screen.findByText(/India Student Dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Visa & I-20 Status/i)).toBeInTheDocument();
    expect(screen.getByText(/Visa Interview Checklist/i)).toBeInTheDocument();
    expect(screen.getByText(/Valid Passport/i)).toBeInTheDocument();
  });

  it('should render academic credentials tab', async () => {
    const user = userEvent.setup();
    render(<IndiaStudentDashboard />);

    expect(await screen.findByText(/India Student Dashboard/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Academic Credentials/i }));

    expect(
      screen.getByRole('heading', { name: /Academic Credentials/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Grade Conversion Calculator/i)).toBeInTheDocument();
  });

  it('should render test preparation timeline tab', async () => {
    const user = userEvent.setup();
    render(<IndiaStudentDashboard />);

    expect(await screen.findByText(/India Student Dashboard/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Test Prep/i }));

    expect(screen.getByText(/Test Preparation Timeline/i)).toBeInTheDocument();
    expect(screen.getByText('SAT Test Date')).toBeInTheDocument();
    expect(screen.getByText('TOEFL Test Date')).toBeInTheDocument();
  });
});
