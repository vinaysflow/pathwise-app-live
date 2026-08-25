import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SchoolService } from '../services/schools';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { StorageHelper } from '../utils/storage';
import { classifySchool } from '../services/classification/classifySchool';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';
import toast from 'react-hot-toast';

/**
 * School Search Page
 *
 * Search and filter colleges, view school details
 * Integrated with Supabase database containing 1,050 schools
 */

const SchoolSearchPage = () => {
  const { user } = useAuth();
  const { checkSchoolLimit } = useFeatureGate();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [schools, setSchools] = useState([]);
  const [filteredSchools, setFilteredSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedState, setSelectedState] = useState('');
  const [savedSchools, setSavedSchools] = useState(new Set());
  const [savingSchool, setSavingSchool] = useState(null);
  const [addedApplications, setAddedApplications] = useState(new Set());
  const [addingApplication, setAddingApplication] = useState(null);
  const [applicationCount, setApplicationCount] = useState(0);
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Fetch all schools and application count on mount
  useEffect(() => {
    fetchSchools();
    // Load current application count for gate enforcement
    if (user?.id) {
      ApplicationsService.getAll(user.id)
        .then(apps => setApplicationCount(apps?.length || 0))
        .catch(() => {});
    }
  }, [user?.id]);

  const fetchSchools = async () => {
    try {
      if (import.meta.env.DEV) console.log('🔍 SchoolSearchPage: Starting to fetch schools...');
      setLoading(true);

      if (import.meta.env.DEV) console.log('🔍 SchoolSearchPage: Calling SchoolService.getAll()...');
      const data = await SchoolService.getAll();

      if (import.meta.env.DEV) console.log('✅ SchoolSearchPage: Received schools data:', data?.length, 'schools');
      setSchools(data);
      setFilteredSchools(data);
      setError(null);
    } catch (err) {
      console.error('❌ SchoolSearchPage: Error fetching schools:', err);
      setError('Failed to load schools. Please try again.');
    } finally {
      if (import.meta.env.DEV) console.log('🏁 SchoolSearchPage: Setting loading to false');
      setLoading(false);
    }
  };

  const handleSaveSchool = async (school, e) => {
    e.stopPropagation();

    if (!user) {
      toast.error('Please sign in to save schools');
      return;
    }

    const schoolId = school.id || school.name;

    try {
      setSavingSchool(schoolId);

      // Get user session token
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        toast.error('Session expired. Please refresh the page.');
        return;
      }

      if (import.meta.env.DEV) console.log('📡 Saving with token...');

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/list_schools`, {
        method: 'POST',
        headers: {
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          user_id: user.id,
          school_id: schoolId
        })
      });

      if (import.meta.env.DEV) console.log('📡 Response:', response.status);

      if (response.ok) {
        setSavedSchools(prev => new Set([...prev, schoolId]));
        toast.success(`${school.name} saved!`);
      } else {
        const error = await response.text();
        console.error('Error:', error);
        toast.error('Failed to save school');
      }
    } catch (err) {
      console.error('Exception:', err);
      toast.error(err.message || 'Something went wrong');
    } finally {
      setSavingSchool(null);
    }
  };

  const handleAddToApplication = async (school, e) => {
    e.stopPropagation();

    const schoolId = school.id || school.name;

    // Check if already added
    if (addedApplications.has(schoolId)) {
      toast('This school is already in your applications', { icon: 'ℹ️' });
      return;
    }

    // Enforce subscription school limit
    const gate = checkSchoolLimit(applicationCount);
    if (!gate.allowed) {
      setShowUpgrade(true);
      return;
    }

    executeAddToApplication(school, schoolId);
  };

  // Actual add logic — authenticated users only
  const executeAddToApplication = async (school, schoolId) => {
    try {
      setAddingApplication(schoolId);

      if (import.meta.env.DEV) console.log('➕ Adding to applications:', school.name);

      // Classify school for portfolio balance tracking
      const profile = StorageHelper.load('profile') || {};
      const studentForClassify = {
        gpa: profile.gpa || profile.gpaRangeData?.max || 3.5,
        satScore: profile.testScoreRangeData?.max || profile.satScore,
      };
      const classification = classifySchool(studentForClassify, school);

      // Save to database
      const applicationData = {
        user_id: user.id,
        school_id: schoolId,
        school_name: school.name,
        status: 'not_started',
        progress_percentage: 0,
        category: classification?.category || 'match',
        admission_probability: classification?.chance || 50,
        classification_at_add: classification?.category || 'match',
        match_score_at_add: classification?.chance || 0,
        algorithm_version: 'v1.0-enhanced',
      };

      await ApplicationsService.create(applicationData);

      // Update state
      setAddedApplications(prev => new Set([...prev, schoolId]));
      setApplicationCount(prev => prev + 1);
      toast.success(`${school.name} added to applications!`);

    } catch (err) {
      console.error('Failed to add application:', err);
      toast.error(err.message || 'Failed to add application');
    } finally {
      setAddingApplication(null);
    }
  };

  // Filter schools when search query or state changes
  useEffect(() => {
    let filtered = schools;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(school =>
        school.name.toLowerCase().includes(query) ||
        (school.location && school.location.toLowerCase().includes(query))
      );
    }

    // Filter by state
    if (selectedState) {
      filtered = filtered.filter(school => school.stateCode === selectedState);
    }

    setFilteredSchools(filtered);
  }, [searchQuery, selectedState, schools]);

  // Get unique states for filter dropdown
  const states = [...new Set(schools.map(s => s.stateCode).filter(Boolean))].sort();

  if (loading) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[60vh]">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading schools...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fade-in">
        <div className="glass rounded-xl p-8 text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <p className="text-white text-lg mb-4">{error}</p>
          <button
            onClick={fetchSchools}
            className="px-6 py-2 bg-white text-purple-600 rounded-lg font-medium hover:bg-white/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="schools"
        currentCount={applicationCount}
        limit={5}
      />

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">School Search</h1>
        <p className="text-white/70">
          Find your perfect college match • {schools.length} schools available
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Filters Sidebar */}
        <div className="col-span-12 lg:col-span-3">
          <div className="glass rounded-xl p-6 sticky top-6">
            <h2 className="text-lg font-semibold text-white mb-4">Filters</h2>

            {/* State Filter */}
            <div className="mb-4">
              <label className="text-white/80 text-sm font-medium mb-2 block">
                State
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm"
              >
                <option value="">All States</option>
                {states.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            {/* Results Count */}
            <div className="mt-6 p-4 bg-white/5 rounded-lg">
              <p className="text-white/70 text-sm">
                Showing <span className="font-bold text-white">{filteredSchools.length}</span> schools
              </p>
            </div>

            {/* Reset Filters */}
            {(searchQuery || selectedState) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedState('');
                }}
                className="w-full mt-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Search & Results */}
        <div className="col-span-12 lg:col-span-9">
          {/* Search Bar */}
          <div className="glass rounded-xl p-4 mb-6">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search schools by name or location..."
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>

          {/* Results */}
          {filteredSchools.length === 0 ? (
            <div className="glass rounded-xl p-8 text-center">
              <div className="text-6xl mb-4">🔍</div>
              <p className="text-white text-lg mb-2">No schools found</p>
              <p className="text-white/60">Try adjusting your filters or search query</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSchools.slice(0, 50).map((school, idx) => (
                <div
                  key={school.name + idx}
                  className="glass rounded-xl p-6 hover:scale-[1.01] transition-transform cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">
                        {school.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-4 text-white/70 text-sm mb-3">
                        {school.location && (
                          <span>📍 {school.location}</span>
                        )}
                        {school.acceptanceRate && (
                          <span>📊 Acceptance: {school.acceptanceRate.toFixed(1)}%</span>
                        )}
                        {school.ranking && (
                          <span>🏆 Ranking: #{school.ranking}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-white/60 text-sm">
                        {school.sat25 && school.sat75 && (
                          <span>SAT: {school.sat25}-{school.sat75}</span>
                        )}
                        {school.act25 && school.act75 && (
                          <span>ACT: {school.act25}-{school.act75}</span>
                        )}
                        {school.tuition && (
                          <span>💰 ${(school.tuition / 1000).toFixed(0)}k/year</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {school.website && (
                        <a
                          href={school.website.startsWith('http') ? school.website : `https://${school.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Visit
                        </a>
                      )}
                      <button
                        onClick={(e) => handleSaveSchool(school, e)}
                        disabled={savingSchool === (school.id || school.name)}
                        className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {savingSchool === (school.id || school.name) ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={(e) => handleAddToApplication(school, e)}
                        disabled={addingApplication === (school.id || school.name) || addedApplications.has(school.id || school.name)}
                        className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-200 rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {addingApplication === (school.id || school.name)
                          ? 'Adding...'
                          : addedApplications.has(school.id || school.name)
                          ? 'Added'
                          : 'Add to App'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {filteredSchools.length > 50 && (
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-white/70">
                    Showing first 50 of {filteredSchools.length} results. Use filters to narrow down.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default SchoolSearchPage;
