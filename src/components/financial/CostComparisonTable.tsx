/**
 * Cost Comparison Table Component
 *
 * Displays a comprehensive cost comparison table across multiple schools,
 * showing sticker price, EFC, net price, and 4-year total costs.
 *
 * Features:
 * - Automatic sorting by net price (best value first)
 * - Highlights top N schools as "Best Value"
 * - Shows complete financial breakdown
 * - Calculates 4-year costs with annual increase rate
 * - Responsive table layout
 */

import React, { useMemo } from 'react';
import type { CostComparisonTableProps, CostComparisonRow } from './types/Financial.types';
import { calculateNetPrice } from './utils/financialCalculations';

export const CostComparisonTable: React.FC<CostComparisonTableProps> = ({
  schools,
  studentProfile,
  familyProfile,
  highlightTopCount = 3,
  annualIncreaseRate = 0.03
}) => {
  // Calculate financial data for all schools and sort by net price
  const comparisonData: CostComparisonRow[] = useMemo(() => {
    return schools
      .map(school => {
        const financial = calculateNetPrice(school, familyProfile, studentProfile);

        // Calculate 4-year total cost with annual increases
        // Year 1: netPrice
        // Year 2: netPrice * (1 + rate)
        // Year 3: netPrice * (1 + rate)^2
        // Year 4: netPrice * (1 + rate)^3
        const fourYearCost = Math.round(
          financial.netPrice * (1 +
            (1 + annualIncreaseRate) +
            Math.pow(1 + annualIncreaseRate, 2) +
            Math.pow(1 + annualIncreaseRate, 3))
        );

        return {
          school: school.name,
          ...financial,
          fourYearCost
        };
      })
      .sort((a, b) => a.netPrice - b.netPrice); // Sort by net price (best value first)
  }, [schools, studentProfile, familyProfile, annualIncreaseRate]);

  // Format currency values
  const formatCurrency = (amount: number): string => {
    return `$${amount.toLocaleString()}`;
  };

  return (
    <div className="bg-white/5 rounded-lg p-4">
      <h4 className="font-semibold text-white mb-4">💰 Cost Comparison</h4>

      <div className="overflow-x-auto">
        <table className="w-full text-white text-sm">
          <thead>
            <tr className="border-b border-white/20">
              <th className="text-left p-3">School</th>
              <th className="text-right p-3">Sticker Price</th>
              <th className="text-right p-3">Your EFC</th>
              <th className="text-right p-3">Net Price</th>
              <th className="text-right p-3">4-Year Total</th>
            </tr>
          </thead>
          <tbody>
            {comparisonData.map((row, index) => {
              const isBestValue = index < highlightTopCount;

              return (
                <tr
                  key={row.school}
                  className={isBestValue ? 'bg-green-500/10' : ''}
                >
                  <td className="p-3">
                    <div className="font-medium">{row.school}</div>
                    {isBestValue && (
                      <div className="text-xs text-green-400">
                        💰 Best Value
                      </div>
                    )}
                  </td>
                  <td className="text-right p-3">
                    {formatCurrency(row.totalCost)}
                  </td>
                  <td className="text-right p-3">
                    {formatCurrency(row.efc)}
                  </td>
                  <td className="text-right p-3 font-bold text-green-400">
                    {formatCurrency(row.netPrice)}
                  </td>
                  <td className="text-right p-3">
                    {formatCurrency(row.fourYearCost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 text-xs text-white/60">
        <p>
          💡 EFC = Expected Family Contribution • Net Price = What you actually pay
        </p>
      </div>
    </div>
  );
};
