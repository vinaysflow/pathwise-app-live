/**
 * Application Progress Card Component
 *
 * Enhanced progress visualization for individual college applications
 * with circular progress indicators, milestone tracking, and next steps.
 */

import React from 'react';
import { format } from 'date-fns';

interface Application {
  id: string;
  school_name?: string;
  status?: string;
  deadline?: string;
  progress_percentage?: number;
  common_app_complete?: boolean;
  supplemental_essays_complete?: boolean;
  recommendations_complete?: boolean;
  test_scores_sent?: boolean;
  transcripts_sent?: boolean;
  fafsa_complete?: boolean;
  fee_paid?: boolean;
  fee_waiver_applied?: boolean;
  admitted?: boolean | null;
  decision_date?: string;
  deposit_paid?: boolean;
  deposit_deadline?: string;
  net_cost?: number | null;
  aid_amount_offered?: number | null;
  schoolData?: any; // School data for cost calculations
}

interface ApplicationProgressCardProps {
  application: Application;
  onToggleRequirement?: (appId: string, field: string, currentValue: boolean) => void;
  onUpdateStatus?: (appId: string, status: string) => void;
  onUpdateDeadline?: (appId: string, deadline: string) => void;
  onRemove?: (appId: string, schoolName: string, category: string) => void;
  updating?: string | null;
}

const ApplicationProgressCard: React.FC<ApplicationProgressCardProps> = ({
  application,
  onToggleRequirement,
  onUpdateStatus,
  onUpdateDeadline,
  onRemove,
  updating
}) => {
  const isUpdating = updating === application.id;

  // Calculate progress based on requirements
  const requirements = [
    application.common_app_complete,
    application.supplemental_essays_complete,
    application.recommendations_complete,
    application.test_scores_sent,
    application.transcripts_sent,
    application.fafsa_complete,
    application.fee_paid || application.fee_waiver_applied
  ];

  const completedRequirements = requirements.filter(Boolean).length;
  const totalRequirements = requirements.length;
  const progressPercentage = Math.round((completedRequirements / totalRequirements) * 100);

  // Get status color and icon
  const getStatusInfo = (status?: string) => {
    const statusLower = status?.toLowerCase() || '';
    if (statusLower.includes('submitted')) {
      return { color: 'text-green-400', bgColor: 'bg-green-500/20', icon: '✅', label: 'Submitted' };
    }
    if (statusLower.includes('decision_received') || application.admitted !== null) {
      return { color: 'text-blue-400', bgColor: 'bg-blue-500/20', icon: '📋', label: 'Decision Received' };
    }
    if (statusLower.includes('under_review')) {
      return { color: 'text-yellow-400', bgColor: 'bg-yellow-500/20', icon: '⏳', label: 'Under Review' };
    }
    if (statusLower.includes('ready_to_submit')) {
      return { color: 'text-purple-400', bgColor: 'bg-purple-500/20', icon: '🚀', label: 'Ready to Submit' };
    }
    if (statusLower.includes('in_progress')) {
      return { color: 'text-orange-400', bgColor: 'bg-orange-500/20', icon: '⚡', label: 'In Progress' };
    }
    return { color: 'text-gray-400', bgColor: 'bg-gray-500/20', icon: '📝', label: 'Not Started' };
  };

  const statusInfo = getStatusInfo(application.status);

  // Calculate days until deadline
  const getDeadlineInfo = () => {
    if (!application.deadline) return null;

    const deadline = new Date(application.deadline);
    const today = new Date();
    const daysUntil = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntil < 0) {
      return { text: `${Math.abs(daysUntil)} days overdue`, urgent: true, color: 'text-red-400' };
    } else if (daysUntil === 0) {
      return { text: 'Due today!', urgent: true, color: 'text-red-400' };
    } else if (daysUntil <= 7) {
      return { text: `${daysUntil} days left`, urgent: true, color: 'text-orange-400' };
    } else if (daysUntil <= 30) {
      return { text: `${daysUntil} days left`, urgent: false, color: 'text-yellow-400' };
    } else {
      return { text: `${daysUntil} days left`, urgent: false, color: 'text-green-400' };
    }
  };

  // Calculate cost information
  const getCostInfo = () => {
    if (!application.schoolData) return null;

    const school = application.schoolData;
    const tuition = school.tuition_in_state || school.tuition_out_state || school.tuition;
    const roomBoard = (school as any).roomAndBoard || 0;
    const totalCOA = school.totalCostOfAttendance || (tuition + roomBoard);
    const aidOffered = application.aid_amount_offered || 0;
    const netCost = application.net_cost || (totalCOA - aidOffered);

    return {
      tuition,
      roomBoard,
      totalCOA,
      aidOffered,
      netCost,
      hasAid: aidOffered > 0
    };
  };

  // Get financial fit indicator
  const getFinancialFit = (netCost: number) => {
    // This is a simple heuristic - could be enhanced with user's budget
    if (netCost < 20000) return { label: 'Affordable', color: 'text-green-400' };
    if (netCost < 40000) return { label: 'Manageable', color: 'text-yellow-400' };
    if (netCost < 60000) return { label: 'Stretch', color: 'text-orange-400' };
    return { label: 'Reach', color: 'text-red-400' };
  };

  const costInfo = getCostInfo();
  const financialFit = costInfo ? getFinancialFit(costInfo.netCost) : null;

  const deadlineInfo = getDeadlineInfo();

  // Get next incomplete requirement
  const getNextStep = () => {
    const incompleteRequirements = [
      { key: 'common_app_complete', label: 'Complete Common App' },
      { key: 'supplemental_essays_complete', label: 'Write supplemental essays' },
      { key: 'recommendations_complete', label: 'Secure recommendations' },
      { key: 'test_scores_sent', label: 'Send test scores' },
      { key: 'transcripts_sent', label: 'Send transcripts' },
      { key: 'fafsa_complete', label: 'Complete FAFSA' },
      { key: 'fee_paid', label: 'Pay application fee or apply for waiver' }
    ];

    for (const req of incompleteRequirements) {
      if (!application[req.key as keyof Application]) {
        return req.label;
      }
    }
    return 'Submit application';
  };

  const nextStep = getNextStep();

  // Circular progress component
  const CircularProgress = ({ percentage, size = 80 }: { percentage: number; size?: number }) => {
    const radius = (size - 10) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDasharray = `${circumference} ${circumference}`;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative inline-flex items-center justify-center">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="4"
            fill="transparent"
            className="text-white/10"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="4"
            fill="transparent"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            className="text-blue-500 transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold text-white">{percentage}%</span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 hover:bg-white/10 transition-all">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-white mb-1">
            {application.school_name || 'Unknown School'}
          </h3>

          {/* Status Badge */}
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
            <span>{statusInfo.icon}</span>
            <span>{statusInfo.label}</span>
          </div>

          {/* Deadline Info */}
          {deadlineInfo && (
            <div className={`text-sm mt-2 ${deadlineInfo.color}`}>
              {deadlineInfo.urgent && <span className="mr-1">🚨</span>}
              Deadline: {deadlineInfo.text}
            </div>
          )}
        </div>

        {/* Circular Progress */}
        <div className="ml-4">
          <CircularProgress percentage={progressPercentage} />
        </div>
      </div>

      {/* Progress Stats */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{completedRequirements}</div>
          <div className="text-xs text-white/60">Completed</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{totalRequirements - completedRequirements}</div>
          <div className="text-xs text-white/60">Remaining</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{totalRequirements}</div>
          <div className="text-xs text-white/60">Total</div>
        </div>
      </div>

      {/* Next Step */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-4">
        <div className="flex items-center gap-2 text-blue-200">
          <span className="text-lg">🎯</span>
          <div>
            <div className="text-sm font-medium">Next Step</div>
            <div className="text-xs text-blue-300">{nextStep}</div>
          </div>
        </div>
      </div>

      {/* Cost Information */}
      {costInfo && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-green-200">
              <span className="text-lg">💰</span>
              <span className="text-sm font-medium">Estimated Costs</span>
            </div>
            {financialFit && (
              <span className={`text-xs font-medium ${financialFit.color}`}>
                {financialFit.label}
              </span>
            )}
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-white/70">Total COA:</span>
              <span className="text-white font-medium">
                ${costInfo.totalCOA.toLocaleString()}
              </span>
            </div>
            {costInfo.hasAid && (
              <div className="flex justify-between">
                <span className="text-white/70">Aid Offered:</span>
                <span className="text-green-300 font-medium">
                  -${costInfo.aidOffered.toLocaleString()}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-1 mt-2">
              <span className="text-white/90 font-medium">Net Cost:</span>
              <span className="text-white font-bold">
                ${costInfo.netCost.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Deadline Input */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-white/60">Deadline:</label>
            <input
              type="date"
              value={application.deadline || ''}
              onChange={(e) => onUpdateDeadline?.(application.id, e.target.value)}
              disabled={isUpdating}
              className="px-2 py-1 bg-white/10 border border-white/20 text-white text-xs rounded disabled:opacity-50"
            />
          </div>

          {/* Remove Button */}
          {onRemove && (
            <button
              onClick={() => onRemove(application.id, application.school_name || application.schoolName || 'this school', application.category || '')}
              disabled={isUpdating}
              className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded transition-colors disabled:opacity-50"
              title="Remove application"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>

        {/* Status Dropdown */}
        <select
          value={application.status || 'not_started'}
          onChange={(e) => onUpdateStatus?.(application.id, e.target.value)}
          disabled={isUpdating}
          className={`px-3 py-1 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color} disabled:opacity-50 cursor-pointer border border-white/20`}
        >
          <option value="not_started" className="bg-gray-800">Not Started</option>
          <option value="in_progress" className="bg-gray-800">In Progress</option>
          <option value="ready_to_submit" className="bg-gray-800">Ready to Submit</option>
          <option value="submitted" className="bg-gray-800">Submitted</option>
          <option value="under_review" className="bg-gray-800">Under Review</option>
          <option value="decision_received" className="bg-gray-800">Decision Received</option>
        </select>
      </div>

      {/* Requirements Checklist - Collapsible */}
      <details className="mt-4">
        <summary className="text-white/70 hover:text-white cursor-pointer text-sm flex items-center gap-2">
          <span>📋</span>
          View Requirements Checklist
        </summary>

        <div className="mt-3 space-y-2 pl-4">
          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.common_app_complete || false}
              onChange={() => onToggleRequirement?.(application.id, 'common_app_complete', application.common_app_complete || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Common App Complete
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.supplemental_essays_complete || false}
              onChange={() => onToggleRequirement?.(application.id, 'supplemental_essays_complete', application.supplemental_essays_complete || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Supplemental Essays Complete
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.recommendations_complete || false}
              onChange={() => onToggleRequirement?.(application.id, 'recommendations_complete', application.recommendations_complete || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Recommendations Complete
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.test_scores_sent || false}
              onChange={() => onToggleRequirement?.(application.id, 'test_scores_sent', application.test_scores_sent || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Test Scores Sent
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.transcripts_sent || false}
              onChange={() => onToggleRequirement?.(application.id, 'transcripts_sent', application.transcripts_sent || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Transcripts Sent
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.fafsa_complete || false}
              onChange={() => onToggleRequirement?.(application.id, 'fafsa_complete', application.fafsa_complete || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            FAFSA Complete
          </label>

          <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={application.fee_paid || application.fee_waiver_applied || false}
              onChange={() => onToggleRequirement?.(application.id, 'fee_paid', application.fee_paid || application.fee_waiver_applied || false)}
              disabled={isUpdating}
              className="w-4 h-4 cursor-pointer disabled:opacity-50"
            />
            Application Fee Paid/Waivered
          </label>
        </div>
      </details>
    </div>
  );
};

export default ApplicationProgressCard;