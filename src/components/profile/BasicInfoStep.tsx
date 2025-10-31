/**
 * BasicInfoStep Component
 *
 * Step 1 of the profile form - collects basic information including:
 * - Full name
 * - Home state
 * - Career path selection
 * - Intended major selection
 */

import React from 'react';
import { ProfileStepProps } from '../../types/formData';
import { getMajorsForCareerPath, US_STATES } from '../../utils/majorMapping';

const CAREER_PATHS = [
  { name: 'pre-med', label: 'Pre-Med', emoji: '⚕️' },
  { name: 'pre-law', label: 'Pre-Law', emoji: '⚖️' },
  { name: 'engineering', label: 'Engineering', emoji: '🏗️' },
  { name: 'business', label: 'Business', emoji: '💼' },
  { name: 'liberal-arts', label: 'Liberal Arts', emoji: '📚' },
  { name: 'undecided', label: 'Undecided', emoji: '🤔' }
];

export const BasicInfoStep: React.FC<ProfileStepProps> = ({
  formData,
  onInputChange,
  onCheckboxChange
}) => {
  return (
    <div className="profile-setup-step-1">
      {/* Full Name */}
      <div>
        <label className="block text-white mb-2 font-medium">Full Name</label>
        <input
          type="text"
          inputMode="text"
          value={formData.name}
          onChange={(e) => onInputChange('name', e.target.value)}
          placeholder="Enter your full name"
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-white/60 border border-white/20 focus:border-white/40 focus:outline-none transition-colors"
        />
      </div>

      {/* Home State */}
      <div>
        <label htmlFor="home-state" className="block text-white mb-2 font-medium">Home State</label>
        <select
          id="home-state"
          value={formData.homeState}
          onChange={(e) => onInputChange('homeState', e.target.value)}
          className="w-full p-3 rounded-lg bg-white/10 text-white border border-white/20 focus:border-white/40 focus:outline-none transition-colors"
        >
          <option value="">Select your home state</option>
          {US_STATES.map((state) => (
            <option key={state.code} value={state.code}>
              {state.name}
            </option>
          ))}
        </select>
      </div>

      {/* Career Path Selection */}
      <div className="md:col-span-2">
        <label className="block text-white mb-3 font-medium text-lg">Career Path</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {CAREER_PATHS.map((path) => (
            <div
              key={path.name}
              onClick={() => onInputChange('careerPath', path.name)}
              className={`p-4 rounded-xl cursor-pointer transition-all duration-200 text-center ${
                formData.careerPath === path.name
                  ? 'bg-gradient-to-br from-purple-500 to-pink-500 scale-105 shadow-xl'
                  : 'bg-white/10 hover:bg-white/20 hover:scale-105'
              }`}
            >
              <div className="text-3xl mb-2">{path.emoji}</div>
              <div className="text-white text-sm font-medium">{path.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Intended Major Selection */}
      {formData.careerPath && (
        <div className="md:col-span-2">
          <label className="block text-white mb-3 font-medium text-lg">Intended Major</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {getMajorsForCareerPath(formData.careerPath).map((major) => (
              <div
                key={major}
                onClick={() => onCheckboxChange('actualMajor', major)}
                className={`p-3 rounded-xl cursor-pointer transition-all duration-200 text-center ${
                  formData.actualMajor?.includes(major)
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 scale-105 shadow-xl'
                    : 'bg-white/10 hover:bg-white/20 hover:scale-105'
                }`}
              >
                <div className="text-white text-sm font-medium">{major}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
