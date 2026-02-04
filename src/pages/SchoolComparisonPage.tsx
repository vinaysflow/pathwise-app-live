/**
 * School Comparison Page
 *
 * Allows users to compare up to 3 schools side-by-side
 * with detailed metrics, costs, and academic information.
 */

import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SchoolService } from '../services/schools/SchoolService';
import { CollegeListsService } from '../services/college-lists/CollegeListsService';
import { StorageHelper } from '../utils/storage';
import { logError } from '../utils/monitoring';
import type { School } from '../components/school/types/School.types';
import type { SchoolComparison } from '../types/college-lists/CollegeLists.types';
import SchoolComparisonTable from '../components/schools/SchoolComparisonTable';
import GuestModeBanner from '../components/ui/GuestModeBanner';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';

const MAX_SCHOOLS = 3;

/**
 * School Comparison Page Component
 */
export default function SchoolComparisonPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canAccessFeature } = useFeatureGate();
  const [showUpgrade, setShowUpgrade] = useState(false);

  // State
  const [schools, setSchools] = useState<School[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [comparisonName, setComparisonName] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedComparisons, setSavedComparisons] = useState<SchoolComparison[]>([]);
  const [showSavedComparisons, setShowSavedComparisons] = useState(false);
  const comparisonGate = canAccessFeature('comparison');

  // Get school IDs from URL params or location state
  const urlParams = new URLSearchParams(location.search);
  const schoolIds = urlParams.get('schools')?.split(',') || [];

  // Load initial schools if provided in URL
  useEffect(() => {
    if (schoolIds.length > 0) {
      loadSchoolsByIds(schoolIds);
    }

    // Load saved comparisons for authenticated users
    loadSavedComparisons();
  }, [schoolIds]);

  useEffect(() => {
    if (!comparisonGate.allowed) {
      setShowUpgrade(true);
    }
  }, [comparisonGate.allowed]);

  /**
   * Load schools by their IDs
   */
  const loadSchoolsByIds = async (ids: string[]) => {
    try {
      setLoading(true);
      const loadedSchools: School[] = [];

      for (const id of ids.slice(0, MAX_SCHOOLS)) {
        try {
          // For now, we'll search by name or need to add a getById method
          // This is a temporary implementation
          const school = await SchoolService.search(id); // This won't work well
          if (school.length > 0) {
            loadedSchools.push(school[0]);
          }
        } catch (error) {
          console.warn(`Failed to load school ${id}:`, error);
        }
      }

      setSchools(loadedSchools);
    } catch (error) {
      logError(error as Error, {
        component: 'SchoolComparisonPage',
        action: 'loadSchoolsByIds',
        schoolIds: ids
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load saved comparisons for authenticated users
   */
  const loadSavedComparisons = async () => {
    if (!user?.id) return;

    try {
      const comparisons = await CollegeListsService.getUserComparisons(user.id);
      setSavedComparisons(comparisons);
    } catch (error) {
      logError(error as Error, {
        component: 'SchoolComparisonPage',
        action: 'loadSavedComparisons'
      });
    }
  };

  /**
   * Search for schools
   */
  const searchSchools = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const results = await SchoolService.search(query);
      setSearchResults(results.slice(0, 10)); // Limit results
    } catch (error) {
      logError(error as Error, {
        component: 'SchoolComparisonPage',
        action: 'searchSchools',
        query
      });
    } finally {
      setSearching(false);
    }
  };

  /**
   * Handle search input changes with debouncing
   */
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchSchools(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  /**
   * Add school to comparison
   */
  const addSchool = (school: School) => {
    if (schools.length >= MAX_SCHOOLS) {
      alert(`You can only compare up to ${MAX_SCHOOLS} schools at once.`);
      return;
    }

    if (schools.some(s => s.id === school.id)) {
      alert('This school is already in your comparison.');
      return;
    }

    setSchools(prev => [...prev, school]);
    setSearchQuery('');
    setSearchResults([]);
  };

  /**
   * Remove school from comparison
   */
  const removeSchool = (schoolId: string) => {
    setSchools(prev => prev.filter(s => s.id !== schoolId));
  };

  /**
   * Save comparison
   */
  const saveComparison = async () => {
    if (!user?.id) {
      alert('Please sign in to save comparisons.');
      return;
    }

    if (schools.length < 2) {
      alert('Add at least 2 schools to save a comparison.');
      return;
    }

    if (!comparisonName.trim()) {
      setComparisonName(`Comparison ${new Date().toLocaleDateString()}`);
    }

    setSaving(true);
    try {
      await CollegeListsService.createComparison(
        user.id,
        comparisonName || `Comparison ${new Date().toLocaleDateString()}`,
        schools.map(s => s.id),
        {
          schoolNames: schools.map(s => s.name),
          createdFrom: 'comparison_page'
        }
      );

      alert('Comparison saved successfully!');
      setComparisonName('');
      loadSavedComparisons(); // Refresh saved comparisons
    } catch (error) {
      logError(error as Error, {
        component: 'SchoolComparisonPage',
        action: 'saveComparison'
      });
      alert('Failed to save comparison. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  /**
   * Load saved comparison
   */
  const loadComparison = (comparison: SchoolComparison) => {
    // Navigate to this page with the school IDs
    const schoolIds = comparison.schoolIds.join(',');
    navigate(`/schools/compare?schools=${schoolIds}`);
    setShowSavedComparisons(false);
  };

  /**
   * Clear all schools
   */
  const clearComparison = () => {
    setSchools([]);
    setComparisonName('');
  };

  if (!comparisonGate.allowed) {
    return (
      <div className="fade-in space-y-6">
        <UpgradeModal
          isOpen={showUpgrade}
          onClose={() => setShowUpgrade(false)}
          feature="comparison"
        />
        <div className="glass rounded-xl p-6 text-center">
          <h2 className="text-xl font-semibold text-white mb-2">Comparison is a Premium feature</h2>
          <p className="text-white/70 mb-4">
            Upgrade to compare schools side-by-side with detailed insights.
          </p>
          <button
            type="button"
            onClick={() => setShowUpgrade(true)}
            className="px-5 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
          >
            Upgrade to Premium
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Compare Schools</h1>
            <p className="text-white/70">
              Compare up to {MAX_SCHOOLS} schools side-by-side to find your best fit
            </p>
          </div>

          <div className="flex gap-3">
            {user?.id && (
              <button
                onClick={() => setShowSavedComparisons(!showSavedComparisons)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
              >
                {showSavedComparisons ? 'Hide Saved' : 'Load Saved'}
              </button>
            )}

            <button
              onClick={() => navigate('/results')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
            >
              ← Back to Results
            </button>
          </div>
        </div>

        {/* Guest Banner */}
        <GuestModeBanner />

        {/* Saved Comparisons */}
        {showSavedComparisons && savedComparisons.length > 0 && (
          <div className="mb-8 p-6 bg-white/10 border border-white/20 rounded-xl">
            <h3 className="text-xl font-semibold mb-4">Your Saved Comparisons</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedComparisons.map(comparison => (
                <div
                  key={comparison.id}
                  className="p-4 bg-white/5 border border-white/10 rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                  onClick={() => loadComparison(comparison)}
                >
                  <h4 className="font-medium text-white mb-2">{comparison.comparisonName}</h4>
                  <p className="text-sm text-white/60 mb-2">
                    {comparison.schoolIds.length} schools
                  </p>
                  <p className="text-xs text-white/40">
                    Created {new Date(comparison.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* School Selection */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold">
              Select Schools to Compare ({schools.length}/{MAX_SCHOOLS})
            </h2>

            {schools.length > 0 && (
              <button
                onClick={clearComparison}
                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl text-red-200 transition-colors"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Selected Schools */}
          {schools.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-6">
              {schools.map(school => (
                <div
                  key={school.id}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 border border-blue-500/30 rounded-xl"
                >
                  <span className="text-white font-medium">{school.name}</span>
                  <button
                    onClick={() => removeSchool(school.id)}
                    className="text-blue-200 hover:text-blue-100 ml-2"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Search Input */}
          {schools.length < MAX_SCHOOLS && (
            <div className="relative">
              <input
                type="text"
                placeholder="Search for schools to compare..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="absolute top-full mt-2 w-full bg-gray-900 border border-gray-700 rounded-xl shadow-xl max-h-60 overflow-y-auto z-50">
                  {searchResults.map(school => (
                    <button
                      key={school.id}
                      onClick={() => addSchool(school)}
                      className="w-full text-left px-4 py-3 hover:bg-gray-800 border-b border-gray-700 last:border-b-0 first:rounded-t-xl last:rounded-b-xl"
                    >
                      <div className="font-medium text-white">{school.name}</div>
                      <div className="text-sm text-gray-400">
                        {school.location} • {school.type}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searching && (
                <div className="absolute right-3 top-3 text-white/50">
                  Searching...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Comparison Table */}
        {schools.length > 0 && (
          <div className="space-y-6">
            {/* Save Comparison */}
            {user?.id && schools.length >= 2 && (
              <div className="flex items-center gap-4 p-4 bg-white/10 border border-white/20 rounded-xl">
                <input
                  type="text"
                  placeholder="Name this comparison..."
                  value={comparisonName}
                  onChange={(e) => setComparisonName(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={saveComparison}
                  disabled={saving}
                  className="px-6 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 rounded-xl text-white transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Comparison'}
                </button>
              </div>
            )}

            {/* Comparison Table */}
            <SchoolComparisonTable schools={schools} />
          </div>
        )}

        {/* Empty State */}
        {schools.length === 0 && !loading && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-2xl font-semibold text-white mb-2">Compare Schools Side-by-Side</h3>
            <p className="text-white/70 mb-6 max-w-md mx-auto">
              Add schools to your comparison to see detailed metrics, costs, and academic information all in one place.
            </p>
            <button
              onClick={() => navigate('/results')}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white transition-colors"
            >
              Browse Schools
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="animate-spin text-4xl mb-4">⏳</div>
            <p className="text-white/70">Loading schools...</p>
          </div>
        )}
      </div>
    </div>
  );
}