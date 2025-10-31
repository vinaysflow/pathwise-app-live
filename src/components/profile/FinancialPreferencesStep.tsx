/**
 * FinancialPreferencesStep Component
 *
 * Step 3 of the profile form - collects financial and preference information including:
 * - Budget range
 * - Financial profile (income, family size, assets)
 * - Demonstrated interest
 * - Scholarship preferences
 */

import React, { useState } from 'react';
import { ProfileStepProps } from '../../types/formData';

const FAMILY_INCOME_OPTIONS = [
  { value: '0-30k', label: '$0 - $30k' },
  { value: '30k-48k', label: '$30k - $48k' },
  { value: '48k-75k', label: '$48k - $75k' },
  { value: '75k-110k', label: '$75k - $110k' },
  { value: '110k+', label: '$110k+' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' }
];

const SCHOLARSHIP_TYPE_OPTIONS = [
  { value: 'academic', label: 'Academic' },
  { value: 'athletic', label: 'Athletic' },
  { value: 'need-based', label: 'Need-Based' },
  { value: 'merit', label: 'Merit' },
  { value: 'diversity', label: 'Diversity' },
  { value: 'community-service', label: 'Community Service' }
];

const DEMONSTRATED_INTEREST_OPTIONS = [
  { id: 'campusVisit', label: 'Campus Visit', emoji: '🏫', points: 3, description: 'Visited campus in person' },
  { id: 'infoSession', label: 'Info Session', emoji: '📋', points: 2, description: 'Attended information session' },
  { id: 'emailEngagement', label: 'Email Engagement', emoji: '📧', points: 2, description: 'Opened/clicked emails' },
  { id: 'earlySubmission', label: 'Early Submission', emoji: '⚡', points: 3, description: 'Submitted application early' }
];

// Simple EFC calculator (simplified version)
const calculateEFC = (income: number, familySize: number, assets: number, numInCollege: number): number => {
  const incomeContribution = Math.max(0, (income - 20000) * 0.22);
  const assetContribution = Math.max(0, (assets - 10000) * 0.05);
  const totalContribution = (incomeContribution + assetContribution) / numInCollege;
  return Math.round(totalContribution / familySize);
};

export const FinancialPreferencesStep: React.FC<ProfileStepProps> = ({
  formData,
  onInputChange,
  onCheckboxChange
}) => {
  const [step3Tab, setStep3Tab] = useState(0);

  const handleInterestChange = (id: string, checked: boolean) => {
    const newInterest = { ...formData.demonstratedInterest, [id]: checked };
    onInputChange('demonstratedInterest', newInterest);
  };

  const getInterestScore = () => {
    if (!formData.demonstratedInterest) return 0;
    return Object.values(formData.demonstratedInterest).filter(Boolean).reduce(
      (sum, _, i) => sum + [3, 2, 2, 3][i],
      0
    );
  };

  const getEFCInputs = () => {
    const incomeValue =
      formData.familyIncome === '<$30,000' || formData.familyIncome === '0-30k'
        ? 25000
        : formData.familyIncome === '$30,000-$50,000' || formData.familyIncome === '30k-48k'
        ? 40000
        : formData.familyIncome === '$50,000-$75,000' || formData.familyIncome === '48k-75k'
        ? 62500
        : formData.familyIncome === '$75,000-$100,000' || formData.familyIncome === '75k-110k'
        ? 87500
        : formData.familyIncome === '$100,000-$150,000' || formData.familyIncome === '110k+'
        ? 125000
        : 175000;

    const assetsValue =
      formData.familyAssets === '<$10,000'
        ? 5000
        : formData.familyAssets === '$10,000-$50,000'
        ? 30000
        : formData.familyAssets === '$50,000-$100,000'
        ? 75000
        : 125000;

    return {
      income: incomeValue,
      familySize: formData.familySize || 4,
      assets: assetsValue,
      numInCollege: formData.numInCollege || 1
    };
  };

  return (
    <>
      {/* Mobile: Tabbed Navigation */}
      <div className="md:hidden mb-4">
        <div className="flex gap-2 justify-between px-2">
          {[
            { icon: '💰', text: 'Budget', completed: formData.budget && formData.budget !== '' },
            {
              icon: '📧',
              text: 'Interest',
              completed:
                formData.demonstratedInterest && Object.values(formData.demonstratedInterest).some(Boolean)
            },
            { icon: '💳', text: 'Financial', completed: formData.familyIncome && formData.familySize }
          ].map((tab, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => setStep3Tab(idx)}
              className={`px-2 py-2 rounded-lg flex-shrink-0 font-medium transition-all text-xs flex flex-col items-center gap-0.5 flex-1 max-w-[80px] relative ${
                step3Tab === idx
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                  : tab.completed
                  ? 'bg-white/20 text-white'
                  : 'bg-white/10 text-white/60'
              }`}
            >
              <span className="text-xl">{tab.icon}</span>
              <span className="text-[10px] leading-tight">{tab.text}</span>
              {tab.completed && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full flex items-center justify-center">
                  <span className="text-white text-[8px]">✓</span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Section */}
      <div className={`md:block ${step3Tab !== 0 && 'hidden md:block'}`}>
        <div className="md:col-span-2 py-3">
          <label className="block text-white mb-3 font-medium text-lg">💰 Annual Budget (Tuition)</label>
          <div>
            <select
              value={formData.budget}
              onChange={(e) => onInputChange('budget', parseInt(e.target.value))}
              className="w-full p-2 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-400 focus:outline-none text-sm"
            >
              <option value="" className="bg-purple-900">
                Select your budget range
              </option>
              <option value="0" className="bg-purple-900">
                Under $10k
              </option>
              <option value="10000" className="bg-purple-900">
                $10k - $20k
              </option>
              <option value="20000" className="bg-purple-900">
                $20k - $30k
              </option>
              <option value="30000" className="bg-purple-900">
                $30k - $40k
              </option>
              <option value="40000" className="bg-purple-900">
                $40k - $50k
              </option>
              <option value="50000" className="bg-purple-900">
                $50k - $60k
              </option>
              <option value="60000" className="bg-purple-900">
                $60k - $70k
              </option>
              <option value="70000" className="bg-purple-900">
                $70k - $80k
              </option>
              <option value="80000" className="bg-purple-900">
                $80k+
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Financial Profile Section */}
      <div className="md:col-span-2 py-2 md:py-3">
        <div className="bg-white/5 rounded-xl px-3 py-2 md:p-4 border border-white/10">
          <label className="block text-white mb-2 md:mb-3 font-medium text-base md:text-lg break-words">
            💳 Financial Profile (for scholarship matching)
            <span className="text-green-300 text-sm ml-2">Optional but recommended</span>
          </label>

          {/* Family Income */}
          <div className="mb-2 md:mb-4">
            <label className="block text-white mb-2 font-medium text-sm">Family Income</label>
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              {FAMILY_INCOME_OPTIONS.map((income) => (
                <button
                  key={income.value}
                  type="button"
                  onClick={() => onInputChange('familyIncome', income.value)}
                  className={`p-2 md:p-3 rounded-lg border-2 transition-all text-xs md:text-sm ${
                    formData.familyIncome === income.value
                      ? 'border-blue-500 bg-blue-500/20 text-white'
                      : 'border-white/30 bg-white/10 text-white/80 hover:border-white/50'
                  }`}
                >
                  {income.label}
                </button>
              ))}
            </div>
          </div>

          {/* First Generation */}
          <div className="mb-2 md:mb-4">
            <label className="block text-white mb-2 font-medium text-sm">First Generation College Student</label>
            <div className="flex gap-2 md:gap-4">
              <button
                type="button"
                onClick={() => onInputChange('firstGeneration', true)}
                className={`px-4 py-2 md:px-6 md:py-3 rounded-lg border-2 transition-all text-sm ${
                  formData.firstGeneration === true
                    ? 'border-blue-500 bg-blue-500/20 text-white'
                    : 'border-white/30 bg-white/10 text-white/80 hover:border-white/50'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => onInputChange('firstGeneration', false)}
                className={`px-4 py-2 md:px-6 md:py-3 rounded-lg border-2 transition-all text-sm ${
                  formData.firstGeneration === false
                    ? 'border-blue-500 bg-blue-500/20 text-white'
                    : 'border-white/30 bg-white/10 text-white/80 hover:border-white/50'
                }`}
              >
                No
              </button>
            </div>
          </div>

          {/* Scholarship Preferences */}
          <div>
            <label className="block text-white mb-2 font-medium text-sm">Scholarship Types of Interest</label>
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              {SCHOLARSHIP_TYPE_OPTIONS.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => onCheckboxChange('scholarshipPreferences', type.value)}
                  className={`p-2 md:p-3 rounded-lg border-2 transition-all text-xs md:text-sm ${
                    formData.scholarshipPreferences?.includes(type.value as any)
                      ? 'border-blue-500 bg-blue-500/20 text-white'
                      : 'border-white/30 bg-white/10 text-white/80 hover:border-white/50'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Demonstrated Interest Tab */}
      <div className={`md:block ${step3Tab !== 1 && 'hidden md:block'}`}>
        <div className="md:col-span-2">
          <label className="block text-white mb-3 font-medium text-lg">
            📧 Demonstrated Interest
            <span className="text-blue-300 text-sm ml-2">(Boosts admission chances)</span>
          </label>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <div className="space-y-4">
              {DEMONSTRATED_INTEREST_OPTIONS.map((interest) => (
                <div
                  key={interest.id}
                  className="flex items-center space-x-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all"
                >
                  <input
                    type="checkbox"
                    id={interest.id}
                    checked={formData.demonstratedInterest?.[interest.id as keyof typeof formData.demonstratedInterest] || false}
                    onChange={(e) => handleInterestChange(interest.id, e.target.checked)}
                    className="w-5 h-5 text-blue-600 bg-white/10 border-white/20 rounded focus:ring-blue-500"
                  />
                  <label htmlFor={interest.id} className="flex-1 cursor-pointer">
                    <div className="flex items-center space-x-3">
                      <div className="text-xl">{interest.emoji}</div>
                      <div className="flex-1">
                        <div className="text-white font-medium">{interest.label}</div>
                        <div className="text-white/60 text-sm">{interest.description}</div>
                      </div>
                      <div className="text-blue-300 text-sm font-medium">+{interest.points}pts</div>
                    </div>
                  </label>
                </div>
              ))}
            </div>

            {/* Interest Score Progress */}
            <div className="mt-4 p-3 bg-white/5 rounded-lg">
              <div className="flex justify-between text-sm text-white/70 mb-2">
                <span>Interest Score</span>
                <span>{getInterestScore()}/10 points</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(getInterestScore() / 10) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Profile Tab */}
      <div className={`md:block ${step3Tab !== 2 && 'hidden md:block'}`}>
        <div className="md:col-span-2">
          <label className="block text-white mb-3 font-medium text-lg">
            💳 Financial Profile
            <span className="text-green-300 text-sm ml-2">For accurate cost calculations</span>
          </label>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-white mb-2 font-medium">Family Income</label>
                <select
                  value={formData.familyIncome || ''}
                  onChange={(e) => onInputChange('familyIncome', e.target.value)}
                  className="w-full p-3 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-400 focus:outline-none"
                >
                  <option value="" className="bg-purple-900">
                    Select income range
                  </option>
                  <option value="<$30,000" className="bg-purple-900">
                    Under $30,000
                  </option>
                  <option value="$30,000-$50,000" className="bg-purple-900">
                    $30,000 - $50,000
                  </option>
                  <option value="$50,000-$75,000" className="bg-purple-900">
                    $50,000 - $75,000
                  </option>
                  <option value="$75,000-$100,000" className="bg-purple-900">
                    $75,000 - $100,000
                  </option>
                  <option value="$100,000-$150,000" className="bg-purple-900">
                    $100,000 - $150,000
                  </option>
                  <option value="$150,000+" className="bg-purple-900">
                    $150,000+
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white mb-2 font-medium">Family Size</label>
                <select
                  value={formData.familySize || ''}
                  onChange={(e) => onInputChange('familySize', parseInt(e.target.value))}
                  className="w-full p-3 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-400 focus:outline-none"
                >
                  <option value="" className="bg-purple-900">
                    Select family size
                  </option>
                  <option value="2" className="bg-purple-900">
                    2 people
                  </option>
                  <option value="3" className="bg-purple-900">
                    3 people
                  </option>
                  <option value="4" className="bg-purple-900">
                    4 people
                  </option>
                  <option value="5" className="bg-purple-900">
                    5 people
                  </option>
                  <option value="6" className="bg-purple-900">
                    6+ people
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white mb-2 font-medium">Number in College</label>
                <select
                  value={formData.numInCollege || ''}
                  onChange={(e) => onInputChange('numInCollege', parseInt(e.target.value))}
                  className="w-full p-3 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-400 focus:outline-none"
                >
                  <option value="" className="bg-purple-900">
                    Select number
                  </option>
                  <option value="1" className="bg-purple-900">
                    1 student
                  </option>
                  <option value="2" className="bg-purple-900">
                    2 students
                  </option>
                  <option value="3" className="bg-purple-900">
                    3+ students
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white mb-2 font-medium">Assets (Optional)</label>
                <select
                  value={formData.familyAssets || ''}
                  onChange={(e) => onInputChange('familyAssets', e.target.value)}
                  className="w-full p-3 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-400 focus:outline-none"
                >
                  <option value="" className="bg-purple-900">
                    Select asset range
                  </option>
                  <option value="<$10,000" className="bg-purple-900">
                    Under $10,000
                  </option>
                  <option value="$10,000-$50,000" className="bg-purple-900">
                    $10,000 - $50,000
                  </option>
                  <option value="$50,000-$100,000" className="bg-purple-900">
                    $50,000 - $100,000
                  </option>
                  <option value="$100,000+" className="bg-purple-900">
                    $100,000+
                  </option>
                </select>
              </div>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <h4 className="font-semibold text-white mb-2">💡 Why we need this information:</h4>
              <ul className="text-sm text-white/80 space-y-1">
                <li>• Calculate your Expected Family Contribution (EFC)</li>
                <li>• Estimate need-based financial aid</li>
                <li>• Show real net price vs. sticker price</li>
                <li>• Help you find the most affordable options</li>
              </ul>
            </div>

            {/* EFC Calculator Display */}
            {formData.familyIncome && formData.familySize && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">📊 Your Estimated EFC</h4>
                <div className="text-2xl font-bold text-green-400">
                  ${calculateEFC(
                    getEFCInputs().income,
                    getEFCInputs().familySize,
                    getEFCInputs().assets,
                    getEFCInputs().numInCollege
                  ).toLocaleString()}
                </div>
                <p className="text-sm text-white/70 mt-1">
                  This is how much your family is expected to contribute annually
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
