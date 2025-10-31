/**
 * PreferredSchoolsStep Component
 *
 * Step 4 of the profile form (BETA feature) - allows users to:
 * - Search for schools
 * - Add schools to their wishlist
 * - Add custom schools
 * - Remove schools from wishlist
 */

import React, { useState, useMemo } from 'react';
import { ProfileStepProps, PreferredSchool } from '../../types/formData';

interface School {
  name: string;
  location?: string;
  acceptanceRate?: string | number;
}

interface PreferredSchoolsStepPropsExtended extends ProfileStepProps {
  schools?: School[];
}

export const PreferredSchoolsStep: React.FC<PreferredSchoolsStepPropsExtended> = ({
  formData,
  onInputChange,
  schools = []
}) => {
  const [schoolSearch, setSchoolSearch] = useState('');

  // Filter schools based on search
  const filteredSchools = useMemo(() => {
    if (!schoolSearch || !schools) return [];

    const searchLower = schoolSearch.toLowerCase().trim();
    return schools.filter(
      (school) =>
        school.name.toLowerCase().includes(searchLower) ||
        school.location?.toLowerCase().includes(searchLower)
    );
  }, [schoolSearch, schools]);

  const addPreferredSchool = (school: School) => {
    const newSchool: PreferredSchool = {
      name: school.name,
      location: school.location,
      acceptanceRate: school.acceptanceRate?.toString(),
      isCustom: false
    };

    // Check if already in list
    const alreadyAdded = formData.preferredSchools.some((s) => s.name === newSchool.name);
    if (alreadyAdded) {
      setSchoolSearch('');
      return;
    }

    const updatedSchools = [...formData.preferredSchools, newSchool];
    onInputChange('preferredSchools', updatedSchools);
    setSchoolSearch('');
  };

  const addCustomSchool = (name: string) => {
    const newSchool: PreferredSchool = {
      name: name.trim(),
      isCustom: true
    };

    // Check if already in list
    const alreadyAdded = formData.preferredSchools.some((s) => s.name === newSchool.name);
    if (alreadyAdded) {
      setSchoolSearch('');
      return;
    }

    const updatedSchools = [...formData.preferredSchools, newSchool];
    onInputChange('preferredSchools', updatedSchools);
    setSchoolSearch('');
  };

  const removePreferredSchool = (idx: number) => {
    const updatedSchools = formData.preferredSchools.filter((_, i) => i !== idx);
    onInputChange('preferredSchools', updatedSchools);
  };

  return (
    <>
      <div className="md:col-span-2">
        <label className="block text-white mb-3 font-medium text-lg">🎯 Schools You're Interested In</label>
        <p className="text-white/60 text-sm mb-4">
          Add schools you'd like to consider (optional - we'll show you how you match up!)
        </p>

        {/* School Search Input */}
        <div className="relative mb-4">
          <input
            type="text"
            inputMode="search"
            placeholder="🔍 Search for a school..."
            value={schoolSearch}
            onChange={(e) => setSchoolSearch(e.target.value)}
            className="w-full p-4 rounded-xl bg-white/10 text-white placeholder-white/60 border border-white/20 focus:border-purple-400 focus:outline-none transition-colors text-lg"
          />

          {/* Type-ahead Dropdown */}
          {schoolSearch && filteredSchools.length > 0 && (
            <div className="absolute z-50 w-full mt-2 bg-gray-900 border border-white/20 rounded-xl shadow-2xl max-h-64 overflow-y-auto overscroll-contain">
              {filteredSchools.slice(0, 8).map((school, idx) => (
                <div
                  key={idx}
                  onClick={() => addPreferredSchool(school)}
                  className="p-4 hover:bg-purple-500/30 cursor-pointer transition-colors border-b border-white/10 last:border-b-0"
                >
                  <div className="text-white font-semibold">{school.name}</div>
                  <div className="text-white/60 text-sm">
                    {school.location}
                    {school.acceptanceRate && ` • Acceptance: ${school.acceptanceRate}%`}
                  </div>
                </div>
              ))}

              {/* Add Custom School Option */}
              <div
                onClick={() => addCustomSchool(schoolSearch)}
                className="p-4 bg-purple-500/20 hover:bg-purple-500/40 cursor-pointer transition-colors border-t-2 border-purple-500/50"
              >
                <div className="text-purple-300 font-semibold">+ Add "{schoolSearch}" as custom school</div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Preferred Schools */}
        {formData.preferredSchools.length > 0 && (
          <div className="space-y-2">
            <div className="text-white/80 text-sm font-medium mb-2">
              Your Wishlist ({formData.preferredSchools.length}):
            </div>
            {formData.preferredSchools.map((school, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl border border-purple-400/30"
              >
                <div>
                  <div className="text-white font-medium">{school.name}</div>
                  {school.isCustom && <span className="text-purple-300 text-xs">Custom School</span>}
                </div>
                <button
                  onClick={() => removePreferredSchool(idx)}
                  className="text-red-400 hover:text-red-300 font-bold text-xl"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
