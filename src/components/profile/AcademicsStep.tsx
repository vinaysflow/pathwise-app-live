/**
 * AcademicsStep Component
 *
 * Step 2 of the profile form - collects academic information including:
 * - GPA and GPA type
 * - AP/IB course count
 * - Test scores (SAT/ACT)
 * - Class rank (optional)
 * - School profile preferences
 */

import React from 'react';
import { ProfileStepProps } from '../../types/formData';

const TEST_TYPES = [
  { name: 'SAT', emoji: '📝' },
  { name: 'ACT', emoji: '📝' },
  { name: 'Both', emoji: '📝' }
];

const SCHOOL_TYPE_OPTIONS = [
  { value: 'Private', label: 'Private', emoji: '🏛️' },
  { value: 'Public', label: 'Public', emoji: '🏛️' },
  { value: 'Liberal Arts', label: 'Liberal Arts', emoji: '📚' },
  { value: 'Research University', label: 'Research', emoji: '🔬' }
];

const COMPETITIVENESS_OPTIONS = [
  { value: 'conservative', label: 'Conservative', emoji: '🛡️', desc: 'Higher acceptance rates' },
  { value: 'balanced', label: 'Balanced', emoji: '⚖️', desc: 'Mix of reach/match/safety' },
  { value: 'aggressive', label: 'Aggressive', emoji: '🚀', desc: 'More reach schools' }
];

export const AcademicsStep: React.FC<ProfileStepProps> = ({
  formData,
  onInputChange
}) => {
  const getGPAColor = (gpa: number): string => {
    if (gpa < 2.5) return 'text-red-400';
    if (gpa < 3.5) return 'text-yellow-400';
    if (gpa <= 4.0) return 'text-green-400';
    return 'text-purple-400';
  };

  const getGPAGradientColor = (gpa: number): string => {
    if (gpa < 2.5) return '#ef4444';
    if (gpa < 3.5) return '#eab308';
    if (gpa <= 4.0) return '#22c55e';
    return '#a855f7';
  };

  const gpaValue = parseFloat(formData.gpa) || 3.0;
  const satValue = parseInt(formData.satScore) || 1000;
  const actValue = parseInt(formData.actScore) || 18;

  const handleSchoolTypeToggle = (type: string) => {
    const currentTypes = formData.schoolType || [];
    const newTypes = currentTypes.includes(type as any)
      ? currentTypes.filter(t => t !== type)
      : [...currentTypes, type as any];
    onInputChange('schoolType', newTypes);
  };

  return (
    <>
      {/* GPA Slider */}
      <div className="md:col-span-2 py-3">
        <label className="block text-white mb-3 font-medium text-lg">GPA</label>
        <div className="space-y-3">
          <input
            type="range"
            min="2.0"
            max="5.0"
            step="0.1"
            value={gpaValue}
            onChange={(e) => onInputChange('gpa', e.target.value)}
            className="w-full h-2 md:h-3 rounded-lg appearance-none cursor-pointer touch-none"
            inputMode="decimal"
            style={{
              background: `linear-gradient(to right,
                ${getGPAGradientColor(gpaValue)} 0%,
                ${getGPAGradientColor(gpaValue)} ${((gpaValue - 2.0) / 3.0) * 100}%,
                rgba(255,255,255,0.2) ${((gpaValue - 2.0) / 3.0) * 100}%,
                rgba(255,255,255,0.2) 100%)`
            }}
          />
          <div className="flex justify-between text-white/60 text-sm">
            <span>2.0</span>
            <span className={`text-xl sm:text-2xl font-bold ${getGPAColor(gpaValue)}`}>
              {gpaValue.toFixed(1)}
            </span>
            <span>5.0</span>
          </div>
        </div>
      </div>

      {/* GPA Type Selector */}
      <div className="md:col-span-2 py-3">
        <label className="block text-white mb-3 font-medium text-lg">GPA Type</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onInputChange('gpaType', 'unweighted')}
            className={`p-4 rounded-xl transition-all duration-200 text-center ${
              formData.gpaType === 'unweighted'
                ? 'bg-gradient-to-br from-blue-500 to-cyan-500 scale-105 shadow-xl'
                : 'bg-white/10 hover:bg-white/20 hover:scale-105'
            }`}
          >
            <div className="text-2xl mb-2">📊</div>
            <div className="text-white text-sm font-medium">Unweighted</div>
            <div className="text-white/60 text-xs">4.0 scale</div>
          </button>
          <button
            type="button"
            onClick={() => onInputChange('gpaType', 'weighted')}
            className={`p-4 rounded-xl transition-all duration-200 text-center ${
              formData.gpaType === 'weighted'
                ? 'bg-gradient-to-br from-purple-500 to-pink-500 scale-105 shadow-xl'
                : 'bg-white/10 hover:bg-white/20 hover:scale-105'
            }`}
          >
            <div className="text-2xl mb-2">⚖️</div>
            <div className="text-white text-sm font-medium">Weighted</div>
            <div className="text-white/60 text-xs">5.0 scale</div>
          </button>
        </div>
      </div>

      {/* AP/IB Course Count */}
      <div className="md:col-span-2 py-3">
        <label className="block text-white mb-3 font-medium text-lg">
          How many AP/IB classes have you taken?
          <span className="text-blue-300 text-sm ml-2">(Course Rigor Assessment)</span>
        </label>
        <select
          value={formData.apCourseCount || 0}
          onChange={(e) => onInputChange('apCourseCount', parseInt(e.target.value))}
          className="w-full p-3 rounded-lg bg-white/10 text-white border border-blue-400/40 focus:border-blue-400 focus:outline-none transition-colors"
        >
          <option value="0" className="bg-gray-800">Select number of AP/IB courses</option>
          <option value="1" className="bg-gray-800">1-2 courses (Low Rigor)</option>
          <option value="3" className="bg-gray-800">3-4 courses (Low-Medium)</option>
          <option value="5" className="bg-gray-800">5-6 courses (Medium)</option>
          <option value="7" className="bg-gray-800">7-8 courses (Medium-High)</option>
          <option value="9" className="bg-gray-800">9-10 courses (High)</option>
          <option value="11" className="bg-gray-800">11+ courses (Very High)</option>
        </select>
        {formData.apCourseCount > 0 && (
          <div className="mt-2 text-sm text-white/70">
            Course Rigor:{' '}
            {formData.apCourseCount <= 2
              ? 'Low'
              : formData.apCourseCount <= 4
              ? 'Medium'
              : formData.apCourseCount <= 8
              ? 'High'
              : 'Very High'}{' '}
            - This will boost your admission chances!
          </div>
        )}
      </div>

      {/* Test Score Type Selection */}
      <div className="md:col-span-2">
        <label className="block text-white mb-3 font-medium text-lg">Which test did you take?</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {TEST_TYPES.map((test) => (
            <div
              key={test.name}
              onClick={() => onInputChange('testType', test.name)}
              className={`p-6 rounded-xl cursor-pointer transition-all duration-200 text-center active:scale-95 ${
                formData.testType === test.name
                  ? 'bg-gradient-to-br from-purple-500 to-pink-500 scale-105 shadow-xl'
                  : 'bg-white/10 hover:bg-white/20 hover:scale-105'
              }`}
            >
              <div className="text-3xl mb-2">{test.emoji}</div>
              <div className="text-white font-medium">{test.name}</div>
            </div>
          ))}
        </div>
      </div>

      {/* SAT Score Slider (conditional) */}
      {(formData.testType === 'SAT' || formData.testType === 'Both') && (
        <div className="md:col-span-2 py-3">
          <label className="block text-white mb-3 font-medium">SAT Score</label>
          <div className="space-y-3">
            <input
              type="range"
              min="400"
              max="1600"
              step="10"
              value={satValue}
              onChange={(e) => onInputChange('satScore', e.target.value)}
              className="w-full h-2 md:h-3 rounded-lg appearance-none cursor-pointer touch-none bg-gradient-to-r from-purple-500 to-pink-500"
              inputMode="numeric"
            />
            <div className="flex justify-between text-white/60 text-sm">
              <span>400</span>
              <span className="text-xl sm:text-2xl font-bold text-white">{satValue}</span>
              <span>1600</span>
            </div>
          </div>
        </div>
      )}

      {/* ACT Score Slider (conditional) */}
      {(formData.testType === 'ACT' || formData.testType === 'Both') && (
        <div className="md:col-span-2 py-3">
          <label className="block text-white mb-3 font-medium">ACT Score</label>
          <div className="space-y-3">
            <input
              type="range"
              min="1"
              max="36"
              step="1"
              value={actValue}
              onChange={(e) => onInputChange('actScore', e.target.value)}
              className="w-full h-2 md:h-3 rounded-lg appearance-none cursor-pointer touch-none bg-gradient-to-r from-purple-500 to-pink-500"
              inputMode="numeric"
            />
            <div className="flex justify-between text-white/60 text-sm">
              <span>1</span>
              <span className="text-xl sm:text-2xl font-bold text-white">{actValue}</span>
              <span>36</span>
            </div>
          </div>
        </div>
      )}

      {/* Class Rank Section */}
      <div className="md:col-span-2 py-2 md:py-3">
        <div className="bg-white/5 rounded-xl px-3 py-2 md:p-4 border border-white/10">
          <label className="block text-white mb-2 md:mb-3 font-medium text-base md:text-lg break-words">
            📊 Class Rank (Optional)
            <span className="text-green-300 text-sm ml-2">Helps with admission predictions</span>
          </label>
          <div className="space-y-3 md:space-y-4">
            <div className="space-y-2">
              <label className="text-white text-sm font-medium">Class Rank (if available)</label>
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                <input
                  type="number"
                  placeholder="Rank (e.g., 15)"
                  value={formData.classRank}
                  onChange={(e) => onInputChange('classRank', e.target.value)}
                  className="p-2 rounded-lg bg-white/10 text-white border border-white/20 focus:border-blue-400 focus:outline-none text-sm"
                  min="1"
                />
                <input
                  type="number"
                  placeholder="Class Size (e.g., 300)"
                  value={formData.classSize}
                  onChange={(e) => onInputChange('classSize', e.target.value)}
                  className="p-2 rounded-lg bg-white/10 text-white border border-white/20 focus:border-blue-400 focus:outline-none text-sm"
                  min="1"
                />
              </div>
              {formData.classRank && formData.classSize && (
                <div className="text-xs text-blue-300">
                  Top {Math.round((parseInt(formData.classRank) / parseInt(formData.classSize)) * 100)}% of class
                </div>
              )}
            </div>

            <div className="text-xs text-white/60 bg-white/5 p-2 rounded">
              💡 Class rank helps us better predict your admission chances at competitive schools.
            </div>
          </div>
        </div>
      </div>

      {/* School Profile Context Section */}
      <div className="md:col-span-2 py-3">
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <label className="block text-white mb-3 font-medium text-lg">
            🏛️ School Profile Preferences
            <span className="text-green-300 text-sm ml-2">(Fine-tune matching)</span>
          </label>
          <div className="space-y-4">
            {/* School Type Preferences */}
            <div>
              <label className="block text-white text-sm font-medium mb-2">School Type</label>
              <div className="grid grid-cols-2 gap-2">
                {SCHOOL_TYPE_OPTIONS.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => handleSchoolTypeToggle(type.value)}
                    className={`p-3 rounded-lg text-sm font-medium transition-all ${
                      formData.schoolType?.includes(type.value as any)
                        ? 'bg-green-500 text-white'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span>{type.emoji}</span>
                      <span>{type.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Competitiveness Preference */}
            <div>
              <label className="block text-white text-sm font-medium mb-2">Competitiveness Level</label>
              <div className="grid grid-cols-3 gap-2">
                {COMPETITIVENESS_OPTIONS.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => onInputChange('competitiveness', level.value)}
                    className={`p-3 rounded-lg text-sm font-medium transition-all ${
                      formData.competitiveness === level.value
                        ? 'bg-blue-500 text-white'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    <div className="flex items-center space-x-2 mb-1">
                      <span>{level.emoji}</span>
                      <span>{level.label}</span>
                    </div>
                    <div className="text-xs opacity-70">{level.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-white/60 bg-white/5 p-2 rounded">
              💡 These preferences help fine-tune your school recommendations based on your risk tolerance and academic goals.
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
