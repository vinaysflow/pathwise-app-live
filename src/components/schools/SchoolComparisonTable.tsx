/**
 * School Comparison Table Component
 *
 * Displays a comprehensive side-by-side comparison of multiple schools
 * with academic metrics, costs, outcomes, and other key factors.
 */

import React from 'react';
import type { School } from '../school/types/School.types';

interface SchoolComparisonTableProps {
  schools: School[];
}

/**
 * School Comparison Table Component
 */
export default function SchoolComparisonTable({ schools }: SchoolComparisonTableProps) {
  if (!schools || schools.length === 0) {
    return null;
  }

  /**
   * Format currency values
   */
  const formatCurrency = (amount: number | null | undefined): string => {
    if (!amount || amount === 0) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  /**
   * Format percentage values
   */
  const formatPercent = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return 'N/A';
    return `${(value * 100).toFixed(1)}%`;
  };

  /**
   * Get acceptance rate color coding
   */
  const getAcceptanceRateColor = (rate: number | null | undefined): string => {
    if (!rate) return 'text-gray-400';
    if (rate < 0.15) return 'text-red-400'; // Very selective
    if (rate < 0.30) return 'text-yellow-400'; // Selective
    if (rate < 0.50) return 'text-green-400'; // Moderate
    return 'text-blue-400'; // Accessible
  };

  /**
   * Get cost color coding (lower cost = better)
   */
  const getCostColor = (cost: number | null | undefined): string => {
    if (!cost) return 'text-gray-400';
    if (cost < 20000) return 'text-green-400'; // Low cost
    if (cost < 40000) return 'text-yellow-400'; // Moderate cost
    if (cost < 60000) return 'text-orange-400'; // High cost
    return 'text-red-400'; // Very high cost
  };

  /**
   * Get ranking display
   */
  const getRankingDisplay = (ranking: number | null | undefined): string => {
    if (!ranking) return 'N/A';
    if (ranking <= 10) return `#${ranking} 🏆`;
    if (ranking <= 25) return `#${ranking} 🥈`;
    if (ranking <= 50) return `#${ranking} 🥉`;
    return `#${ranking}`;
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-full">
        {/* Header Row */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="p-4 bg-white/10 border border-white/20 rounded-xl">
            <h3 className="text-lg font-semibold text-white mb-2">School</h3>
            <p className="text-sm text-white/60">Basic information</p>
          </div>

          {schools.map((school, index) => (
            <div key={school.id} className="p-4 bg-white/10 border border-white/20 rounded-xl">
              <h4 className="font-semibold text-white mb-1 text-sm">{school.name}</h4>
              <p className="text-xs text-white/60 mb-2">{school.location}</p>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  school.type === 'Public' ? 'bg-green-500/20 text-green-200' : 'bg-blue-500/20 text-blue-200'
                }`}>
                  {school.type}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-white mb-4">📚 Basic Information</h3>

          {/* Ranking */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Ranking</div>
            </div>
            {schools.map(school => (
              <div key={`ranking-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {getRankingDisplay(school.ranking)}
                </div>
              </div>
            ))}
          </div>

          {/* Enrollment */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Enrollment</div>
            </div>
            {schools.map(school => (
              <div key={`enrollment-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {school.size ? school.size.toLocaleString() : 'N/A'}
                </div>
              </div>
            ))}
          </div>

          {/* Student-Faculty Ratio */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Student-Faculty Ratio</div>
            </div>
            {schools.map(school => (
              <div key={`ratio-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {school.studentFacultyRatio || 'N/A'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Academic Information */}
        <div className="space-y-4 mt-8">
          <h3 className="text-xl font-semibold text-white mb-4">🎓 Academic Information</h3>

          {/* Acceptance Rate */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Acceptance Rate</div>
            </div>
            {schools.map(school => (
              <div key={`acceptance-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className={`text-sm font-medium ${getAcceptanceRateColor(school.acceptanceRate)}`}>
                  {formatPercent(school.acceptanceRate)}
                </div>
              </div>
            ))}
          </div>

          {/* Test Scores */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">SAT Range (25th-75th)</div>
            </div>
            {schools.map(school => (
              <div key={`sat-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {school.sat25 && school.sat75 ? `${school.sat25}-${school.sat75}` : 'N/A'}
                </div>
              </div>
            ))}
          </div>

          {/* GPA Range */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">GPA Range (25th-75th)</div>
            </div>
            {schools.map(school => (
              <div key={`gpa-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {school.gpa25 && school.gpa75 ? `${school.gpa25.toFixed(2)}-${school.gpa75.toFixed(2)}` : 'N/A'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Information */}
        <div className="space-y-4 mt-8">
          <h3 className="text-xl font-semibold text-white mb-4">💰 Financial Information</h3>

          {/* Tuition */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Tuition (In-State)</div>
            </div>
            {schools.map(school => (
              <div key={`tuition-in-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className={`text-sm font-medium ${getCostColor(school.tuitionInState)}`}>
                  {formatCurrency(school.tuitionInState)}
                </div>
              </div>
            ))}
          </div>

          {/* Out-of-State Tuition */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Tuition (Out-of-State)</div>
            </div>
            {schools.map(school => (
              <div key={`tuition-out-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className={`text-sm font-medium ${getCostColor(school.tuitionOutState)}`}>
                  {formatCurrency(school.tuitionOutState)}
                </div>
              </div>
            ))}
          </div>

          {/* Room & Board */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Room & Board</div>
            </div>
            {schools.map(school => (
              <div key={`room-board-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-white">
                  {formatCurrency((school as any).roomAndBoard)}
                </div>
              </div>
            ))}
          </div>

          {/* Total Cost */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Total Cost of Attendance</div>
            </div>
            {schools.map(school => (
              <div key={`total-cost-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className={`text-sm font-medium ${getCostColor(school.totalCostOfAttendance)}`}>
                  {formatCurrency(school.totalCostOfAttendance)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Outcomes */}
        <div className="space-y-4 mt-8">
          <h3 className="text-xl font-semibold text-white mb-4">🎯 Outcomes</h3>

          {/* Graduation Rate */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">4-Year Graduation Rate</div>
            </div>
            {schools.map(school => (
              <div key={`graduation-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-green-400">
                  {formatPercent(school.fourYearGraduationRate)}
                </div>
              </div>
            ))}
          </div>

          {/* Retention Rate */}
          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Retention Rate</div>
            </div>
            {schools.map(school => (
              <div key={`retention-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm font-medium text-blue-400">
                  {formatPercent(school.retentionRate)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strengths */}
        <div className="space-y-4 mt-8">
          <h3 className="text-xl font-semibold text-white mb-4">⭐ Strengths</h3>

          <div className="grid grid-cols-5 gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm font-medium text-white/90">Academic Strengths</div>
            </div>
            {schools.map(school => (
              <div key={`strengths-${school.id}`} className="p-3 bg-white/5 border border-white/10 rounded-lg">
                <div className="text-sm text-white/80">
                  {school.strengths && school.strengths.length > 0
                    ? school.strengths.slice(0, 3).join(', ')
                    : 'Data not available'
                  }
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}