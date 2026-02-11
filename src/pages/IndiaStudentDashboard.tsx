/**
 * India Student Dashboard
 * 
 * Comprehensive dashboard for Indian international students with:
 * - Visa & I-20 status tracking
 * - Academic credentials management
 * - Application timeline
 * - Financial planning
 * - Test prep sections
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { VisaTrackingService, type VisaStatus, type VisaTimeline } from '../services/india/VisaTrackingService';
import { CredentialEvaluationService, type GradeConversion } from '../services/india/CredentialEvaluationService';
import { FinancialDocumentationService, type InternationalCostBreakdown } from '../services/india/FinancialDocumentationService';
import { IndiaApplicationService } from '../services/india/IndiaApplicationService';
import { IndiaScholarshipService } from '../services/india/IndiaScholarshipService';
import { IndiaTestTimelineService } from '../services/india/IndiaTestTimelineService';
import { useProfile } from '../hooks/useProfile';
import { logError } from '../utils/monitoring';

const IndiaStudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'visa' | 'academic' | 'application' | 'financial' | 'test'>('visa');
  const [visaStatus, setVisaStatus] = useState<VisaStatus | null>(null);
  const [visaTimeline, setVisaTimeline] = useState<VisaTimeline | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        
        if (user?.id) {
          // Load visa status
          const status = await VisaTrackingService.getVisaStatus(user.id);
          setVisaStatus(status);
          
          // Load visa timeline if we have a program start date
          if (status?.school_id) {
            // In a real implementation, get program start date from application
            const programStartDate = new Date();
            programStartDate.setMonth(programStartDate.getMonth() + 6); // 6 months from now
            const timeline = await VisaTrackingService.getVisaTimeline(
              user.id,
              programStartDate.toISOString()
            );
            setVisaTimeline(timeline);
          }
        }
      } catch (error) {
        logError(error as Error, {
          component: 'IndiaStudentDashboard',
          action: 'loadDashboardData',
          userId: user?.id
        });
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-white text-2xl font-bold mb-8">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🇮🇳 India Student Dashboard
          </h1>
          <p className="text-white/70 text-lg">
            Your complete guide to studying in the US
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-white/20">
          {(['visa', 'academic', 'application', 'financial', 'test'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 font-medium transition-all ${
                activeTab === tab
                  ? 'text-white border-b-2 border-purple-400'
                  : 'text-white/60 hover:text-white/80'
              }`}
            >
              {tab === 'visa' && '🛂 Visa & I-20'}
              {tab === 'academic' && '📚 Academic Credentials'}
              {tab === 'application' && '📝 Applications'}
              {tab === 'financial' && '💰 Financial Planning'}
              {tab === 'test' && '📊 Test Prep'}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="glass rounded-2xl p-8">
          {activeTab === 'visa' && (
            <VisaTab visaStatus={visaStatus} visaTimeline={visaTimeline} userId={user?.id} />
          )}
          {activeTab === 'academic' && <AcademicTab />}
          {activeTab === 'application' && <ApplicationTab />}
          {activeTab === 'financial' && <FinancialTab />}
          {activeTab === 'test' && <TestTab />}
        </div>
      </div>
    </div>
  );
};

// Visa & I-20 Tab
const VisaTab: React.FC<{
  visaStatus: VisaStatus | null;
  visaTimeline: VisaTimeline | null;
  userId?: string;
}> = ({ visaStatus, visaTimeline, userId }) => {
  const [selectedSchool, setSelectedSchool] = useState<string>('');

  const handleRequestI20 = async () => {
    if (!userId || !selectedSchool) return;
    
    try {
      await VisaTrackingService.requestI20(userId, selectedSchool, 'School Name');
      // Reload visa status
      const status = await VisaTrackingService.getVisaStatus(userId);
      // Update state (would need to be passed from parent or use state management)
    } catch (error) {
      logError(error as Error, {
        component: 'VisaTab',
        action: 'requestI20'
      });
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Visa & I-20 Status</h2>
      
      {/* Current Status */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-white mb-4">Current Status</h3>
        <div className="bg-white/10 rounded-lg p-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-white/70 text-sm mb-1">I-20 Status</p>
              <p className="text-white font-semibold">
                {visaStatus?.i20_status || 'Not Requested'}
              </p>
            </div>
            <div>
              <p className="text-white/70 text-sm mb-1">Visa Status</p>
              <p className="text-white font-semibold">
                {visaStatus?.visa_status || 'Not Applied'}
              </p>
            </div>
            {visaStatus?.sevis_id && (
              <div>
                <p className="text-white/70 text-sm mb-1">SEVIS ID</p>
                <p className="text-white font-semibold">{visaStatus.sevis_id}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timeline */}
      {visaTimeline && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-white mb-4">Timeline</h3>
          <div className="space-y-4">
            {visaTimeline.nextSteps.map((step, idx) => (
              <div
                key={idx}
                className={`bg-white/10 rounded-lg p-4 ${
                  step.status === 'overdue' ? 'border-l-4 border-red-500' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white font-semibold">{step.step}</p>
                    <p className="text-white/70 text-sm mt-1">{step.description}</p>
                    <p className="text-white/50 text-xs mt-2">
                      {step.daysUntil > 0
                        ? `${step.daysUntil} days until deadline`
                        : 'Overdue'}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      step.status === 'completed'
                        ? 'bg-green-500/20 text-green-300'
                        : step.status === 'overdue'
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-yellow-500/20 text-yellow-300'
                    }`}
                  >
                    {step.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interview Checklist */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4">Visa Interview Checklist</h3>
        <div className="bg-white/10 rounded-lg p-6">
          <ul className="space-y-3">
            {VisaTrackingService.getVisaInterviewChecklist().map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  disabled={!item.required}
                />
                <div>
                  <p className="text-white">
                    {item.item}
                    {item.required && <span className="text-red-400 ml-1">*</span>}
                  </p>
                  <p className="text-white/60 text-sm mt-1">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

// Academic Credentials Tab
const AcademicTab: React.FC = () => {
  const [gradeSystem, setGradeSystem] = useState<'CBSE' | 'ICSE' | 'State Board' | 'IB' | 'IGCSE'>('CBSE');
  const [indianGrade, setIndianGrade] = useState<string>('');
  const [conversion, setConversion] = useState<GradeConversion | null>(null);

  const handleConvert = () => {
    if (!indianGrade) return;
    const result = CredentialEvaluationService.convertGradeToGPA(indianGrade, gradeSystem);
    setConversion(result);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Academic Credentials</h2>
      
      {/* Grade Conversion */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-white mb-4">Grade Conversion Calculator</h3>
        <div className="bg-white/10 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="text-white/70 text-sm mb-2 block">Grade System</label>
              <select
                value={gradeSystem}
                onChange={(e) => setGradeSystem(e.target.value as any)}
                className="w-full px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
                <option value="IB">IB</option>
                <option value="IGCSE">IGCSE</option>
              </select>
            </div>
            <div>
              <label className="text-white/70 text-sm mb-2 block">Your Grade</label>
              <input
                type="text"
                value={indianGrade}
                onChange={(e) => setIndianGrade(e.target.value)}
                placeholder="e.g., 85 or A1"
                className="w-full px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleConvert}
                className="w-full px-6 py-2 bg-purple-500 hover:bg-purple-600 text-white font-medium rounded-lg transition-all"
              >
                Convert
              </button>
            </div>
          </div>
          
          {conversion && (
            <div className="mt-4 p-4 bg-white/10 rounded-lg">
              <p className="text-white/70 text-sm mb-2">US GPA Equivalent</p>
              <p className="text-3xl font-bold text-white">{conversion.usGpa}</p>
              <p className="text-white/70 mt-2">US Grade: {conversion.usGrade}</p>
              <p className="text-white/50 text-sm mt-1">
                Confidence: {conversion.confidence}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Credential Evaluation Services */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4">Credential Evaluation Services</h3>
        <div className="space-y-4">
          {CredentialEvaluationService.getEvaluationServices().map((service, idx) => (
            <div key={idx} className="bg-white/10 rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-white font-semibold text-lg">{service.evaluationService}</h4>
                  <p className="text-white/70 text-sm mt-1">{service.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">${service.cost}</p>
                  <p className="text-white/50 text-xs">{service.processingTime}</p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-white/70 text-sm mb-2">Required Documents:</p>
                <ul className="list-disc list-inside text-white/60 text-sm space-y-1">
                  {service.documentsRequired.map((doc, docIdx) => (
                    <li key={docIdx}>{doc}</li>
                  ))}
                </ul>
              </div>
              <a
                href={service.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium rounded-lg transition-all"
              >
                Visit Website →
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Application Tab
const ApplicationTab: React.FC = () => {
  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Application Requirements</h2>
      
      {/* Common App International Section */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-white mb-4">Common App International Section</h3>
        <div className="bg-white/10 rounded-lg p-6">
          {IndiaApplicationService.getCommonAppInternationalSection().sections.map((section, idx) => (
            <div key={idx} className="mb-6 last:mb-0">
              <h4 className="text-white font-semibold mb-2">{section.section}</h4>
              <p className="text-white/70 text-sm mb-3">{section.description}</p>
              {section.documents.length > 0 && (
                <ul className="list-disc list-inside text-white/60 text-sm space-y-1">
                  {section.documents.map((doc, docIdx) => (
                    <li key={docIdx}>{doc}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4">Tips for International Students</h3>
        <div className="bg-white/10 rounded-lg p-6">
          <ul className="space-y-3">
            {IndiaApplicationService.getCommonAppInternationalSection().tips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="text-purple-400 mt-1">✓</span>
                <p className="text-white/80">{tip}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

// Financial Tab
const FinancialTab: React.FC = () => {
  const [costBreakdown, setCostBreakdown] = useState<InternationalCostBreakdown | null>(null);

  useEffect(() => {
    // Example calculation
    const breakdown = FinancialDocumentationService.calculateInternationalCost(
      50000, // base tuition
      5000,  // base fees
      15000, // room and board
      true,  // is public
      false  // is in-state
    );
    setCostBreakdown(breakdown);
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Financial Planning</h2>
      
      {/* Cost Calculator */}
      {costBreakdown && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-white mb-4">Estimated Cost Breakdown</h3>
          <div className="bg-white/10 rounded-lg p-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-white/70 text-sm mb-1">Tuition</p>
                <p className="text-white font-semibold">${costBreakdown.tuition.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-white/70 text-sm mb-1">Fees</p>
                <p className="text-white font-semibold">${costBreakdown.fees.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-white/70 text-sm mb-1">Room & Board</p>
                <p className="text-white font-semibold">${costBreakdown.roomAndBoard.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-white/70 text-sm mb-1">Health Insurance</p>
                <p className="text-white font-semibold">${costBreakdown.healthInsurance.toLocaleString()}</p>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-white/20">
              <div className="flex justify-between items-center">
                <p className="text-white/70">Total (4 years)</p>
                <p className="text-3xl font-bold text-white">
                  ${costBreakdown.totalFourYears.toLocaleString()}
                </p>
              </div>
              <p className="text-white/50 text-sm mt-2">
                ≈ ₹{costBreakdown.totalInINR.toLocaleString()} (at {costBreakdown.exchangeRate} INR/USD)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Financial Aid Opportunities */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4">India-Specific Scholarships</h3>
        <div className="space-y-4">
          {IndiaScholarshipService.getDefaultIndiaScholarships().slice(0, 3).map((scholarship, idx) => (
            <div key={idx} className="bg-white/10 rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-white font-semibold text-lg">{scholarship.name}</h4>
                  <p className="text-white/70 text-sm mt-1">{scholarship.organization}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">
                    ${scholarship.amount_min.toLocaleString()} - ${scholarship.amount_max.toLocaleString()}
                  </p>
                </div>
              </div>
              <p className="text-white/70 text-sm mb-4">{scholarship.description}</p>
              <a
                href={scholarship.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium rounded-lg transition-all"
              >
                Learn More →
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Test Prep Tab
const TestTab: React.FC = () => {
  const { profile } = useProfile();
  const rawProfile = profile?._raw || {};
  
  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Test Preparation Timeline</h2>
      
      <div className="bg-white/10 rounded-lg p-6">
        <p className="text-white/70 mb-4">
          Your test timeline is automatically synced from your profile. Make sure to update your
          SAT and TOEFL test dates in your profile settings.
        </p>
        
        {rawProfile.sat_test_date && (
          <div className="mb-4 p-4 bg-white/5 rounded-lg">
            <p className="text-white font-semibold mb-1">SAT Test Date</p>
            <p className="text-white/70">
              {new Date(rawProfile.sat_test_date).toLocaleDateString()}
            </p>
          </div>
        )}
        
        {rawProfile.toefl_test_date && (
          <div className="p-4 bg-white/5 rounded-lg">
            <p className="text-white font-semibold mb-1">TOEFL Test Date</p>
            <p className="text-white/70">
              {new Date(rawProfile.toefl_test_date).toLocaleDateString()}
            </p>
          </div>
        )}
        
        {!rawProfile.sat_test_date && !rawProfile.toefl_test_date && (
          <p className="text-white/50 text-sm">
            No test dates set. Update your profile to see your test timeline.
          </p>
        )}
      </div>
    </div>
  );
};

export default IndiaStudentDashboard;
