/**
 * ScattergramChart Component
 *
 * Displays admission outcomes as a scatter plot comparing SAT scores and GPAs.
 * Shows historical applicant data (accepted/rejected/waitlisted) and user position.
 *
 * Features:
 * - Color-coded outcomes (green=accepted, red=rejected, purple=waitlisted)
 * - User position highlighted as blue star
 * - Minimum data points requirement
 * - Empty state for insufficient data
 * - Dark theme optimized styling
 *
 * @component
 * @example
 * ```tsx
 * <ScattergramChart
 *   school={{ name: 'Harvard' }}
 *   userProfile={{ sat: 1500, gpa: 3.8 }}
 *   outcomes={historicalData}
 * />
 * ```
 */

import React, { useMemo } from 'react';
import { Scatter } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
  ChartOptions
} from 'chart.js';
import type { ScattergramChartProps, Outcome } from './ScattergramChart.types';
import { CHART_COLORS, CHART_RANGES, DEFAULT_MIN_DATA_POINTS } from './ScattergramChart.types';

// Register Chart.js components
ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend, Title);

/**
 * ScattergramChart Component
 */
export const ScattergramChart: React.FC<ScattergramChartProps> = ({
  school,
  userProfile,
  outcomes,
  minDataPoints = DEFAULT_MIN_DATA_POINTS
}) => {
  // Filter outcomes for this school
  const schoolOutcomes = useMemo(() => {
    if (!outcomes || !Array.isArray(outcomes)) return [];
    return outcomes.filter((o) => o.school === school.name);
  }, [outcomes, school.name]);

  // Check if we have enough data points
  const hasEnoughData = schoolOutcomes.length >= minDataPoints;

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!hasEnoughData) return null;

    // Filter outcomes by decision type
    const accepted = schoolOutcomes.filter((o) => o.decision === 'accepted');
    const rejected = schoolOutcomes.filter((o) => o.decision === 'rejected');
    const waitlisted = schoolOutcomes.filter((o) => o.decision === 'waitlisted');

    return {
      datasets: [
        {
          label: 'Accepted',
          data: accepted.map((o) => ({ x: o.sat, y: o.gpa })),
          backgroundColor: CHART_COLORS.accepted.background,
          borderColor: CHART_COLORS.accepted.border,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'Rejected',
          data: rejected.map((o) => ({ x: o.sat, y: o.gpa })),
          backgroundColor: CHART_COLORS.rejected.background,
          borderColor: CHART_COLORS.rejected.border,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'Waitlisted',
          data: waitlisted.map((o) => ({ x: o.sat, y: o.gpa })),
          backgroundColor: CHART_COLORS.waitlisted.background,
          borderColor: CHART_COLORS.waitlisted.border,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'You',
          data: [{ x: userProfile.sat, y: userProfile.gpa }],
          backgroundColor: CHART_COLORS.user.background,
          borderColor: CHART_COLORS.user.border,
          pointRadius: 8,
          pointHoverRadius: 10,
          pointStyle: 'star',
          borderWidth: 3
        }
      ]
    };
  }, [hasEnoughData, schoolOutcomes, userProfile]);

  // Chart options
  const chartOptions: ChartOptions<'scatter'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: `${school.name} Admission Scattergram`,
          color: '#fff',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          labels: {
            color: '#fff',
            usePointStyle: true,
            padding: 20
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: '#fff',
          bodyColor: '#fff',
          borderColor: 'rgba(255, 255, 255, 0.2)',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'SAT Score',
            color: '#fff',
            font: { size: 14, weight: 'bold' }
          },
          min: CHART_RANGES.sat.min,
          max: CHART_RANGES.sat.max,
          grid: { color: 'rgba(255, 255, 255, 0.1)' },
          ticks: { color: '#fff' }
        },
        y: {
          title: {
            display: true,
            text: 'GPA',
            color: '#fff',
            font: { size: 14, weight: 'bold' }
          },
          min: CHART_RANGES.gpa.min,
          max: CHART_RANGES.gpa.max,
          grid: { color: 'rgba(255, 255, 255, 0.1)' },
          ticks: { color: '#fff' }
        }
      },
      interaction: {
        intersect: false,
        mode: 'point'
      }
    }),
    [school.name]
  );

  // Render empty state if insufficient data
  if (!hasEnoughData) {
    return (
      <div className="bg-white/5 rounded-lg p-4 text-center">
        <p className="text-white/60 text-sm">
          📊 Scattergram requires {minDataPoints}+ data points for this school
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-lg p-4">
      <div className="mb-3">
        <h4 className="font-semibold text-white mb-2">📊 Admission Scattergram</h4>
        <p className="text-white/70 text-sm">
          See how your stats compare to past applicants. Green = accepted, Red = rejected, Purple = waitlisted.
        </p>
      </div>
      <div className="relative" style={{ height: '300px' }}>
        {chartData && <Scatter data={chartData} options={chartOptions} />}
      </div>
      <div className="mt-3 text-xs text-white/60">
        <p>
          ⭐ Your position • Based on {schoolOutcomes.length} outcomes
        </p>
      </div>
    </div>
  );
};
