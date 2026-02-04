/**
 * Goal Selection Step
 * 
 * Allows user to select:
 * - Target school (search/autocomplete)
 * - Major(s) (multi-select)
 * - Optional "major-only" path
 */

import React, { useState, useEffect } from 'react';
import { SchoolService } from '../../services/schools/SchoolService';
import { logError } from '../../utils/monitoring';
import type { School } from '../../types/School.types';
import type { GradeMessaging } from '../../utils/gradeMessaging';

interface GoalSelectionStepProps {
  onComplete: (schools: School[], major: string | string[]) => void;
  onBack: () => void;
  country: 'US' | 'India';
  grade: string;
  messaging: GradeMessaging;
}

// Common majors list
const COMMON_MAJORS = [
  'Computer Science',
  'Engineering',
  'Business',
  'Medicine',
  'Pre-Med',
  'Biology',
  'Psychology',
  'Economics',
  'Political Science',
  'English',
  'History',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Art',
  'Music',
  'Education',
  'Nursing',
  'Communications',
  'Journalism',
];

export default function GoalSelectionStep({
  onComplete,
  onBack,
  country,
  grade,
  messaging
}: GoalSelectionStepProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<School[]>([]);
  const [selectedSchools, setSelectedSchools] = useState<School[]>([]);
  const [selectedMajors, setSelectedMajors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noSchoolsYet, setNoSchoolsYet] = useState(false);

  const isSchoolRequired = grade === '11th' || grade === '12th';
  const schoolLabel = grade === '9th'
    ? 'What schools are you curious about? (Optional)'
    : grade === '10th'
      ? 'Any schools catching your eye? (Optional)'
      : 'What are your target schools?';

  // Search schools
  useEffect(() => {
    const searchSchools = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        setShowResults(false);
        return;
      }

      setLoading(true);
      try {
        const results = await SchoolService.search(searchQuery);
        setSearchResults(results.slice(0, 10)); // Limit to 10 results
        setShowResults(true);
      } catch (error) {
        logError(error as Error, {
          component: 'GoalSelectionStep',
          action: 'searchSchools'
        });
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(searchSchools, 300); // Debounce
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleSchoolSelect = (school: School) => {
    if (selectedSchools.length >= 3) {
      setError('You can only select up to 3 schools');
      return;
    }
    if (selectedSchools.some(s => s.id === school.id)) {
      setError('School already selected');
      return;
    }
    setSelectedSchools(prev => [...prev, school]);
    setSearchQuery('');
    setShowResults(false);
    setError(null); // Clear error on success
  };

  const handleSchoolRemove = (schoolId: string) => {
    setSelectedSchools(prev => prev.filter(s => s.id !== schoolId));
  };

  const handleMajorToggle = (major: string) => {
    setSelectedMajors(prev =>
      prev.includes(major)
        ? prev.filter(m => m !== major)
        : [...prev, major]
    );
  };

  const handleSubmit = () => {
    if (isSchoolRequired && selectedSchools.length === 0 && !noSchoolsYet) {
      setError('Please select at least one school');
      return;
    }
    if (selectedSchools.length > 3) {
      setError('You can only select up to 3 schools');
      return;
    }
    if (selectedMajors.length === 0) {
      setError('Please select at least one major');
      return;
    }

    setError(null); // Clear error on success
    onComplete(
      selectedSchools, // Can be empty array if noSchoolsYet is true
      selectedMajors.length === 1 ? selectedMajors[0] : selectedMajors
    );
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-2">Select Your Goal</h2>
      <p className="text-white/70 text-sm">
        {messaging.goalDrivenDesc}
      </p>

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
          <p className="text-red-200 text-sm">{error}</p>
        </div>
      )}

      {/* School Search */}
      <div>
        <label className="block text-white/90 mb-2 font-medium">
          🎓 {schoolLabel} {selectedSchools.length > 0 && `(${selectedSchools.length}/3)`}
        </label>
        {country === 'India' && (
          <p className="text-white/60 text-xs mb-3">
            We'll check if your school accepts Indian credentials and factor in TOEFL requirements.
          </p>
        )}
        {selectedSchools.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {selectedSchools.map((school) => (
              <div
                key={school.id}
                className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 border border-blue-500/30 rounded-lg"
              >
                <span className="text-blue-200 text-sm">{school.name}</span>
                <button
                  onClick={() => handleSchoolRemove(school.id!)}
                  className="text-blue-200 hover:text-red-300 transition-colors"
                  aria-label="Remove school"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        {selectedSchools.length >= 3 && (
          <div className="mb-2 p-2 bg-yellow-500/20 border border-yellow-500/30 rounded-lg text-yellow-200 text-sm">
            Maximum reached (3/3). Remove a school to add another.
          </div>
        )}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
            placeholder={selectedSchools.length >= 3 ? "Maximum 3 schools selected" : "Search for a school..."}
            disabled={selectedSchools.length >= 3 || noSchoolsYet}
            data-testid="goal-school-search"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          
          {showResults && searchResults.length > 0 && selectedSchools.length < 3 && (
            <div className="absolute z-10 w-full mt-2 bg-gray-800 border border-white/20 rounded-xl max-h-60 overflow-y-auto">
              {searchResults
                .filter(school => !selectedSchools.some(s => s.id === school.id))
                .map((school) => (
                <button
                  key={school.id}
                  onClick={() => handleSchoolSelect(school)}
                  data-testid="goal-school-result"
                  className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors border-b border-white/10 last:border-b-0"
                >
                  <div className="font-medium text-white">{school.name}</div>
                  {school.city && school.stateCode && (
                    <div className="text-sm text-white/60">
                      {school.city}, {school.stateCode}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        {selectedSchools.length === 0 && isSchoolRequired && (
          <p className="mt-2 text-white/60 text-xs">
            You can select up to 3 schools. All will share the same major and priority.
          </p>
        )}
        
        {/* "No schools yet" option for optional mode */}
        <div className="mt-4 p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={noSchoolsYet}
              onChange={(e) => {
                setNoSchoolsYet(e.target.checked);
                if (e.target.checked) {
                  setSelectedSchools([]);
                  setSearchQuery('');
                  setShowResults(false);
                }
              }}
              data-testid="goal-major-only"
              className="w-5 h-5"
            />
            <span className="text-blue-200">
              I know my major but not my school yet
            </span>
          </label>
        </div>
      </div>

      {/* Major Selection */}
      <div>
        <label className="block text-white/90 mb-2 font-medium">
          📚 Major(s) of Interest
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-2 border border-white/20 rounded-xl">
          {COMMON_MAJORS.map((major) => (
            <button
              key={major}
              onClick={() => handleMajorToggle(major)}
              data-testid={`goal-major-${major.replace(/\\s+/g, '-').toLowerCase()}`}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedMajors.includes(major)
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white/70 hover:bg-white/20'
              }`}
            >
              {major}
            </button>
          ))}
        </div>
        {selectedMajors.length > 0 && (
          <div className="mt-2 text-sm text-white/70">
            Selected: {selectedMajors.join(', ')}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-4">
        <button
          onClick={onBack}
          data-testid="goal-input-back"
          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleSubmit}
          disabled={(isSchoolRequired && selectedSchools.length === 0 && !noSchoolsYet) || selectedMajors.length === 0}
          data-testid="goal-input-continue"
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-white/20 disabled:cursor-not-allowed rounded-xl text-white font-medium transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
